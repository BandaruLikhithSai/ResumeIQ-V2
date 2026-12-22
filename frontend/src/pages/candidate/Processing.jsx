import { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CheckCircle, Loader2, XCircle } from 'lucide-react'
import { analysisApi } from '../../api'
import { errorMessage } from '../../utils/helpers'

const STAGES = [
  'Validating documents',
  'Running text analysis',
  'Extracting skills',
  'Building candidate profile',
  'Analyzing job requirements',
  'Computing TF-IDF similarity',
  'Running semantic matching',
  'Traversing knowledge graph',
  'Calculating experience fit',
  'Generating explanation',
  'Preparing skill-gap report',
  'Finalizing results',
]

export default function ProcessingPage() {
  const { resumeId, jobId } = useParams()
  const navigate = useNavigate()

  const [currentStage, setCurrentStage] = useState(0)
  const [done, setDone] = useState(false)
  const [error, setError] = useState(null)
  const request = useRef(null)

  useEffect(() => {
    let live = true
    let redirect
    const timer = setInterval(() => setCurrentStage(s => Math.min(s + 1, STAGES.length - 2)), 700)

    // One POST per visit, even when React re-runs the effect (StrictMode).
    const key = `${resumeId}-${jobId}`
    if (request.current?.key !== key) {
      request.current = { key, promise: analysisApi.run({ resume_id: Number(resumeId), job_id: Number(jobId) }) }
    }

    request.current.promise
      .then(({ data }) => {
        if (!live) return
        clearInterval(timer)
        setCurrentStage(STAGES.length - 1)
        setDone(true)
        // replace: going Back must not run the analysis again
        redirect = setTimeout(() => navigate(`/analysis/${data.analysis.id}`, { replace: true }), 800)
      })
      .catch((err) => {
        if (!live) return
        clearInterval(timer)
        setError(errorMessage(err, 'Analysis failed. Please try again.'))
      })

    return () => {
      live = false
      clearInterval(timer)
      clearTimeout(redirect)
    }
  }, [resumeId, jobId, navigate])

  return (
    <div className="max-w-md mx-auto card p-6 sm:p-8">
      <div className="text-center mb-6">
        {error ? <XCircle size={40} className="mx-auto mb-3 text-red-500" />
          : done ? <CheckCircle size={40} className="mx-auto mb-3 text-green-600" />
            : <Loader2 size={40} className="mx-auto mb-3 text-[var(--accent)] animate-spin" />}
        <h1 className="text-xl font-bold">
          {error ? 'Analysis failed' : done ? 'Analysis complete' : 'Analyzing your profile…'}
        </h1>
        {!error && !done && <p className="text-[var(--text-secondary)] text-sm mt-2">This usually takes 5–15 seconds</p>}
        {error && <p role="alert" className="text-red-600 dark:text-red-400 text-sm mt-2">{error}</p>}
      </div>

      {error ? (
        <div className="text-center">
          <button type="button" onClick={() => navigate('/candidate/upload')} className="btn-primary">Try again</button>
        </div>
      ) : (
        <ul className="space-y-1">
          {STAGES.map((stage, i) => {
            const isActive = i === currentStage && !done
            const isDone = i < currentStage || done
            return (
              <li key={stage} className={`flex items-center gap-3 px-3 py-1.5 rounded-lg ${isActive ? 'bg-[var(--accent-subtle)]' : ''}`}>
                <span className="w-5 h-5 shrink-0 flex items-center justify-center">
                  {isDone ? <CheckCircle size={17} className="text-green-600" />
                    : isActive ? <Loader2 size={17} className="text-[var(--accent)] animate-spin" />
                      : <span className="w-4 h-4 rounded-full border-2 border-[var(--border)]" />}
                </span>
                <span className={`text-sm ${isActive ? 'text-[var(--accent)] font-medium' : isDone ? 'text-[var(--text-secondary)]' : 'text-[var(--text-muted)]'}`}>
                  {stage}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
