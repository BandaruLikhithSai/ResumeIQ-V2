import { Link } from 'react-router-dom'
import { BarChart3, ArrowRight } from 'lucide-react'
import ScoreRing from './ui/ScoreRing'
import { EmptyState } from './ui/common'
import { scoreColor, formatDate } from '../utils/helpers'

/** Rows of past analyses, shared by the candidate dashboard and History. */
export default function AnalysisList({ analyses }) {
  if (!analyses.length) {
    return <EmptyState icon={BarChart3} title="No analyses yet">Run an analysis to see your match score here.</EmptyState>
  }
  return (
    <ul className="divide-y divide-[var(--border)]">
      {analyses.map(a => (
        <li key={a.id}>
          <Link to={`/analysis/${a.id}`} className="flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-4 hover:bg-[var(--surface-secondary)]">
            <ScoreRing score={a.overall_score} color={scoreColor(a.overall_score)} size={52} />
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm truncate">{a.job_title || `Analysis #${a.id}`}</div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                {a.candidate_name ? `${a.candidate_name} · ` : ''}
                {a.counts?.fully_matched || 0} matched · {a.counts?.missing || 0} missing · {formatDate(a.created_at)}
              </div>
            </div>
            <span className="hidden sm:block text-xs text-[var(--text-secondary)] shrink-0">{a.match_label}</span>
            <ArrowRight size={16} className="text-[var(--text-muted)] shrink-0" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
