import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FileText, ChevronRight, Loader2, CheckCircle, AlertCircle, Info } from 'lucide-react'
import toast from 'react-hot-toast'
import { resumeApi, jobApi, analysisApi, recruiterApi } from '../../api'
import FileDrop, { FileRow } from '../../components/FileDrop'
import { PageHeader, Stepper } from '../../components/ui/common'
import { errorMessage } from '../../utils/helpers'

export default function RecruiterUpload() {
  const navigate = useNavigate()

  const [step, setStep] = useState(0) // 0=job, 1=resumes, 2=processing
  const [jobText, setJobText] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [runName, setRunName] = useState('')
  const [jobData, setJobData] = useState(null)
  const [jobLoading, setJobLoading] = useState(false)

  const [files, setFiles] = useState([])
  const [results, setResults] = useState([])
  const [processing, setProcessing] = useState(false)
  const [screeningId, setScreeningId] = useState(null)

  const addFiles = (accepted) => {
    setFiles(prev => [
      ...prev,
      ...accepted.map(f => ({ file: f, status: 'pending', resumeId: null, analysisId: null, error: null })),
    ])
  }

  const submitJob = async () => {
    if (!jobText.trim()) { toast.error('Enter a job description'); return }
    setJobLoading(true)
    try {
      const { data } = await jobApi.create({ text: jobText, title: jobTitle || undefined })
      setJobData(data.job)
      toast.success('Job description processed')
      setStep(1)
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to process job description'))
    } finally {
      setJobLoading(false)
    }
  }

  const processAll = async () => {
    if (files.length === 0) { toast.error('Add at least one resume'); return }
    setProcessing(true)
    let screening
    try {
      const { data } = await recruiterApi.createScreening({
        job_id: jobData.id,
        run_name: runName.trim() || undefined,
      })
      screening = data.screening
      setScreeningId(screening.id)
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to create screening'))
      setProcessing(false)
      return
    }
    setStep(2)
    const resultRows = []

    for (let i = 0; i < files.length; i++) {
      setFiles(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'uploading' } : f))
      try {
        const fd = new FormData()
        fd.append('file', files[i].file)
        const { data: rData } = await resumeApi.upload(fd)
        const resumeId = rData.resume.id

        setFiles(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'analyzing', resumeId } : f))

        const { data: aData } = await analysisApi.run({
          resume_id: resumeId,
          job_id: jobData.id,
          screening_id: screening.id,
        })
        const analysis = aData.analysis

        resultRows.push({
          name: rData.resume.candidate_name || files[i].file.name,
          score: analysis.overall_score,
          label: analysis.match_label,
          analysisId: analysis.id,
        })

        setFiles(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'done', resumeId, analysisId: analysis.id } : f))
      } catch (err) {
        setFiles(prev => prev.map((f, idx) => idx === i
          ? { ...f, status: 'error', error: errorMessage(err, 'Failed') }
          : f
        ))
      }
    }

    setResults(resultRows.sort((a, b) => b.score - a.score))
    setProcessing(false)
  }

  const STATUS_ICON = {
    pending:   <div className="w-4 h-4 rounded-full border-2 border-[var(--border)]" />,
    uploading: <Loader2 size={16} className="animate-spin text-blue-500 dark:text-blue-400" />,
    analyzing: <Loader2 size={16} className="animate-spin text-[var(--accent)]" />,
    done:      <CheckCircle size={16} className="text-green-500 dark:text-green-400" />,
    error:     <AlertCircle size={16} className="text-red-500 dark:text-red-400" />,
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader title="Upload Resumes" subtitle="Rank several candidates against one job description" />
      <Stepper steps={['Job Description', 'Upload Resumes', 'Process & Rank']} current={step} />

      {/* Step 0: Job description */}
      {step === 0 && (
        <div className="card p-6 space-y-4">
          <h2 className="section-title">Enter Job Description</h2>
          <div>
            <label className="label">Job Title (optional)</label>
            <input
              className="input"
              placeholder="e.g. Senior Backend Developer"
              value={jobTitle}
              onChange={e => setJobTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Job Description *</label>
            <textarea
              className="input resize-none"
              rows={10}
              placeholder="Paste the full job description…"
              value={jobText}
              onChange={e => setJobText(e.target.value)}
            />
          </div>
          <button onClick={submitJob} disabled={jobLoading} className="btn-primary w-full">
            {jobLoading
              ? <Loader2 size={16} className="animate-spin" />
              : <>Continue <ChevronRight size={16} /></>}
          </button>
        </div>
      )}

      {/* Step 1: Resumes */}
      {step === 1 && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="section-title">Upload candidate resumes</h2>
            <span className="text-xs text-[var(--text-muted)]">{files.length} file(s) added</span>
          </div>

          <div className="tone-blue border rounded-lg p-3 text-sm flex items-start gap-2">
            <Info size={14} className="mt-0.5 shrink-0" />
            <span className="min-w-0 break-words">Job: <strong>{jobData?.title}</strong> · {jobData?.skills?.length || 0} requirements extracted</span>
          </div>

          <div>
            <label className="label">Screening name (optional)</label>
            <input
              className="input"
              placeholder={jobData?.title || 'Defaults to the job title'}
              value={runName}
              onChange={e => setRunName(e.target.value)}
            />
          </div>

          <FileDrop multiple title="Drop resumes here" onFiles={addFiles} />

          {files.length > 0 && (
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {files.map((f, i) => (
                <FileRow key={i} file={f.file} onRemove={() => setFiles(prev => prev.filter((_, idx) => idx !== i))} />
              ))}
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={() => setStep(0)} className="btn-secondary flex-1">Back</button>
            <button
              onClick={processAll}
              disabled={files.length === 0 || processing}
              className="btn-primary flex-1"
            >
              Process {files.length} Resume{files.length !== 1 ? 's' : ''} <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Processing results */}
      {step === 2 && (
        <div className="card p-6 space-y-4">
          <h2 className="section-title">Processing Results</h2>

          <div className="space-y-2">
            {files.map((f, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)]">
                {STATUS_ICON[f.status]}
                <span className="text-sm flex-1 min-w-0 truncate">{f.file.name}</span>
                <span className={`text-xs font-medium ${
                  f.status === 'done'  ? 'text-green-600 dark:text-green-400'
                  : f.status === 'error' ? 'text-red-600 dark:text-red-400'
                  : 'text-[var(--text-muted)]'
                }`}>
                  {f.status === 'error' ? f.error : f.status}
                </span>
                {f.analysisId && (
                  <Link
                    to={`/analysis/${f.analysisId}`}
                    className="text-[var(--accent)] text-xs underline hover:no-underline"
                  >
                    View
                  </Link>
                )}
              </div>
            ))}
          </div>

          {!processing && screeningId && (
            <div>
              {results.length > 0 && <>
                <h3 className="font-semibold text-[var(--text-primary)] mb-3">Ranked Results</h3>
                <div className="space-y-2">
                  {results.map((r, i) => (
                    <div key={r.analysisId} className="flex items-center gap-3 p-3 bg-[var(--surface-secondary)] rounded-lg border border-[var(--border)]">
                      <span className="w-6 text-sm font-bold text-[var(--text-muted)]">#{i + 1}</span>
                      <span className="flex-1 min-w-0 truncate font-medium text-sm">{r.name}</span>
                      <span className="font-bold text-[var(--text-primary)]">{r.score}%</span>
                      <span className="hidden sm:block text-xs text-[var(--text-muted)]">{r.label}</span>
                      <Link to={`/analysis/${r.analysisId}`} className="btn-secondary btn-sm">View</Link>
                    </div>
                  ))}
                </div>
              </>}
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => navigate(`/recruiter/candidates?screening_id=${screeningId}`)}
                  className="btn-primary flex-1"
                >
                  View Screening
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
