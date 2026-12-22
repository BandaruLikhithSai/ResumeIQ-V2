import { Link } from 'react-router-dom'
import { Users, BarChart3, TrendingUp, AlertCircle, ArrowRight, Upload } from 'lucide-react'
import { recruiterApi } from '../../api'
import useAuthStore from '../../store/authStore'
import ScoreRing from '../../components/ui/ScoreRing'
import { EmptyState, ErrorState, Loading, PageHeader, StatCard } from '../../components/ui/common'
import useFetch from '../../utils/useFetch'
import useScreenings from '../../utils/useScreenings'
import { scoreColor, formatDate } from '../../utils/helpers'

export default function RecruiterDashboard() {
  const { user } = useAuthStore()
  const { screenings, active, choose, ...list } = useScreenings()
  const detail = useFetch(
    () => active ? recruiterApi.candidates({ screening_id: active.id }).then(r => r.data) : Promise.resolve(null),
    [active?.id]
  )

  if (list.loading || detail.loading) return <Loading />
  if (list.error || detail.error) {
    return <ErrorState message={list.error || detail.error} onRetry={() => { list.reload(); detail.reload() }} />
  }

  const summary = detail.data?.summary || {}
  const top = (detail.data?.candidates || []).slice(0, 5)

  return (
    <div className="space-y-6">
      <PageHeader title="Recruiter Dashboard" subtitle={`Welcome back, ${user?.full_name?.split(' ')[0]}`}>
        <Link to="/recruiter/upload" className="btn-primary"><Upload size={16} /> Upload Resumes</Link>
      </PageHeader>

      {active && (
        <div className="card p-4 flex flex-wrap items-center gap-3">
          <label htmlFor="dashboard-screening" className="text-sm font-medium text-[var(--text-secondary)]">Screening</label>
          <select id="dashboard-screening" className="input sm:max-w-md" value={active.id} onChange={e => choose(e.target.value)}>
            {screenings.map(s => <option key={s.id} value={s.id}>{s.name} — {s.job_title}</option>)}
          </select>
          <span className="text-xs text-[var(--text-muted)]">{active.count} candidates · {formatDate(active.created_at)}</span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total candidates" value={summary.total || 0} icon={Users} tone="blue" />
        <StatCard label="Shortlisted (≥70%)" value={summary.shortlisted || 0} icon={TrendingUp} tone="green" />
        <StatCard label="Needs review (40–69%)" value={summary.needs_review || 0} icon={AlertCircle} tone="amber" />
        <StatCard label="Average score" value={`${summary.average_score || 0}%`} icon={BarChart3} tone="purple" />
      </div>

      <div className="card overflow-hidden">
        <div className="card-header">
          <h2 className="section-title">Top candidates</h2>
          {active && (
            <Link to={`/recruiter/candidates?screening_id=${active.id}`} className="text-sm text-[var(--accent)] hover:underline flex items-center gap-1">
              View all <ArrowRight size={14} />
            </Link>
          )}
        </div>
        {top.length === 0 ? (
          <EmptyState icon={Users} title="No candidates yet">Upload resumes against a job description to rank them.</EmptyState>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {top.map(c => (
              <li key={c.analysis_id}>
                <Link to={`/recruiter/candidates/${c.analysis_id}`} className="flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-4 hover:bg-[var(--surface-secondary)]">
                  <span className="w-7 text-sm font-semibold text-[var(--text-muted)]">#{c.rank}</span>
                  <ScoreRing score={c.overall_score} color={scoreColor(c.overall_score)} size={52} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-sm truncate">{c.candidate_name}</span>
                    <span className="block text-xs text-[var(--text-muted)] mt-0.5">
                      {c.fully_matched}/{c.total_requirements} matched · {c.experience_years} yrs experience
                    </span>
                  </span>
                  <span className="hidden sm:block text-xs text-[var(--text-secondary)]">{c.match_label}</span>
                  <ArrowRight size={16} className="text-[var(--text-muted)] shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
