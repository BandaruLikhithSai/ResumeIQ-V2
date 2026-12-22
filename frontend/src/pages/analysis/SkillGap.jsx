import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { BookOpen, Clock, TrendingUp, CheckCircle } from 'lucide-react'
import { analysisApi } from '../../api'
import { EmptyState, ErrorState, Loading, PageHeader, StatusPill } from '../../components/ui/common'
import useFetch from '../../utils/useFetch'
import { capitalize } from '../../utils/helpers'

const PRIORITY = {
  high: { label: 'High priority', tone: 'red' },
  medium: { label: 'Medium priority', tone: 'amber' },
  low: { label: 'Low priority', tone: 'gray' },
}

const GAP_STATUS = { missing: 'missing', partial: 'partially_matched', transferable: 'transferable' }

export default function SkillGapPage() {
  const { id } = useParams()
  const [filter, setFilter] = useState('all')
  const { data: analysis, error, loading, reload } = useFetch(() => analysisApi.get(id).then(r => r.data), [id])

  if (loading) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const gaps = analysis.skill_gaps || []
  const filtered = filter === 'all' ? gaps : gaps.filter(g => g.priority === filter)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader title="Skill Gap Analysis" subtitle="Prioritised gaps with learning recommendations" back={`/analysis/${id}`}>
        <Link to={`/analysis/${id}/whatif`} className="btn-primary"><TrendingUp size={15} /> Simulate improvement</Link>
      </PageHeader>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[['all', 'Total gaps'], ['high', 'High priority'], ['medium', 'Medium'], ['low', 'Low']].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            aria-pressed={filter === key}
            className={`card p-4 text-left ${filter === key ? '!border-[var(--accent)] ring-1 ring-[var(--accent)]' : ''}`}
          >
            <div className="text-2xl font-bold tabular-nums">
              {key === 'all' ? gaps.length : gaps.filter(g => g.priority === key).length}
            </div>
            <div className="text-xs text-[var(--text-muted)]">{label}</div>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card"><EmptyState icon={CheckCircle} title="No gaps in this category" /></div>
      ) : (
        <div className="space-y-4">
          {filtered.map(gap => {
            const priority = PRIORITY[gap.priority] || PRIORITY.low
            return (
              <article key={gap.skill} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h2 className="font-semibold text-base">{capitalize(gap.skill)}</h2>
                  <div className="flex flex-wrap gap-2">
                    <span className={`badge tone-${priority.tone}`}>{priority.label}</span>
                    <StatusPill status={GAP_STATUS[gap.gap_type] || 'missing'} />
                  </div>
                </div>
                <p className="text-sm text-[var(--text-secondary)] mb-4">{gap.reason}</p>
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div className="flex items-start gap-2">
                    <BookOpen size={15} className="text-[var(--accent)] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-muted)] mb-1">Learning direction</div>
                      <div className="text-[var(--text-secondary)]">{gap.learning_direction}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock size={15} className="text-[var(--accent)] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-muted)] mb-1">Estimated time</div>
                      <div className="text-[var(--text-secondary)]">~{gap.estimated_learning_weeks} weeks of focused study</div>
                    </div>
                  </div>
                </div>
                {gap.related_resources?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-[var(--border)]">
                    <div className="text-xs font-semibold text-[var(--text-muted)] mb-2">Suggested resources</div>
                    <div className="flex flex-wrap gap-2">
                      {gap.related_resources.map((r, i) => (
                        <span key={i} className="badge tone-gray !whitespace-normal">{r.title}</span>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      <p className="text-xs text-[var(--text-muted)] text-center">
        Learning directions are general guidance. Actual time to proficiency varies by background and effort.
      </p>
    </div>
  )
}
