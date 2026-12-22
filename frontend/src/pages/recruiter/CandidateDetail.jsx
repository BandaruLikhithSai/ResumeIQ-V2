import { useParams, Link } from 'react-router-dom'
import { GitBranch, TrendingUp, Target } from 'lucide-react'
import { analysisApi, resumeApi, jobApi, recruiterApi } from '../../api'
import ScoreRing from '../../components/ui/ScoreRing'
import { ErrorState, InsightList, Loading, Meter, PageHeader, ScoreBreakdown, StatusPill } from '../../components/ui/common'
import useFetch from '../../utils/useFetch'
import { scoreColor, capitalize } from '../../utils/helpers'

export default function CandidateDetail() {
  const { analysisId } = useParams()
  const { data, error, loading, reload } = useFetch(async () => {
    const { data: analysis } = await analysisApi.get(analysisId)
    const [r, j, s] = await Promise.all([
      resumeApi.get(analysis.resume_id),
      jobApi.get(analysis.job_id),
      analysis.screening_id ? recruiterApi.screening(analysis.screening_id) : null,
    ])
    return { analysis, resume: r.data, job: j.data, screening: s?.data.screening }
  }, [analysisId])

  if (loading) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const { analysis, resume, job, screening } = data
  const { skill_matches = [], component_scores = {}, strengths = [], weaknesses = [] } = analysis
  const back = analysis.screening_id ? `/recruiter/candidates?screening_id=${analysis.screening_id}` : '/recruiter/candidates'

  return (
    <div className="space-y-6">
      <PageHeader
        title={resume?.candidate_name || 'Candidate'}
        subtitle={[screening?.job_title || job?.title, resume?.email].filter(Boolean).join(' · ')}
        back={back}
      >
        <Link to={`/analysis/${analysisId}/skills`} className="btn-secondary"><Target size={14} /> Skills</Link>
        <Link to={`/analysis/${analysisId}/whatif`} className="btn-secondary"><TrendingUp size={14} /> What-If</Link>
        <Link to={`/graph/${analysisId}`} className="btn-secondary"><GitBranch size={14} /> Graph</Link>
      </PageHeader>

      <div className="card p-5 sm:p-6 flex flex-col md:flex-row items-center gap-8">
        <ScoreRing score={analysis.overall_score} color={scoreColor(analysis.overall_score)} size={160} label={analysis.match_label} />
        <div className="flex-1 w-full min-w-0">
          <ScoreBreakdown scores={component_scores} />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="card-header"><h2 className="section-title">Requirement coverage</h2></div>
        <div className="table-wrap">
          <table className="table min-w-[640px]">
            <thead>
              <tr><th>Requirement</th><th>Priority</th><th>Status</th><th>Matched via</th><th className="w-40">Score</th></tr>
            </thead>
            <tbody>
              {skill_matches.map(sm => (
                <tr key={sm.job_skill}>
                  <td className="font-medium">{capitalize(sm.job_skill)}</td>
                  <td><span className="badge tone-gray">{capitalize(sm.job_skill_priority || 'required')}</span></td>
                  <td><StatusPill status={sm.match_status} /></td>
                  <td className="text-xs text-[var(--text-muted)] max-w-xs break-words">
                    {sm.transfer_path || sm.matched_candidate_skill || '—'}
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="flex-1"><Meter value={(sm.match_score || 0) * 100} /></div>
                      <span className="w-10 text-right tabular-nums">{Math.round((sm.match_score || 0) * 100)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-5 sm:p-6 grid md:grid-cols-2 gap-6">
        <InsightList title="Strengths" items={strengths} positive />
        <InsightList title="Gaps" items={weaknesses} />
      </div>
    </div>
  )
}
