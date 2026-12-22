import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Plus, Play, CheckCircle, ArrowRight, Info, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { analysisApi } from '../../api'
import ScoreRing from '../../components/ui/ScoreRing'
import { ErrorState, Loading, PageHeader, StatusPill } from '../../components/ui/common'
import useFetch from '../../utils/useFetch'
import { scoreColor, capitalize, errorMessage } from '../../utils/helpers'

export default function WhatIfPage() {
  const { id } = useParams()
  const { data: analysis, error, loading, reload } = useFetch(() => analysisApi.get(id).then(r => r.data), [id])
  const [selected, setSelected] = useState([])
  const [simulating, setSimulating] = useState(false)
  const [simResult, setSimResult] = useState(null)

  if (loading) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const skillsWith = (...statuses) => (analysis.skill_matches || [])
    .filter(sm => statuses.includes(sm.match_status))
    .map(sm => sm.job_skill)

  const groups = [
    ['Missing or partial', skillsWith('missing', 'partially_matched')],
    ['Transferable, to learn directly', skillsWith('transferable')],
  ].filter(([, skills]) => skills.length)

  const toggle = (skill) => {
    setSelected(prev => prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill])
    setSimResult(null)
  }

  const runSimulation = async () => {
    setSimulating(true)
    try {
      const { data } = await analysisApi.simulate(id, { added_skills: selected })
      setSimResult(data)
    } catch (err) {
      toast.error(errorMessage(err, 'Simulation failed'))
    } finally {
      setSimulating(false)
    }
  }

  const original = analysis.overall_score || 0
  const simulated = simResult?.simulated_score ?? original
  const delta = simResult?.score_delta ?? null

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader title="What-If Simulator" subtitle="Select skills to add and see your projected match" back={`/analysis/${id}`} />

      <div className="tone-amber border rounded-lg p-3 text-sm flex items-start gap-2">
        <Info size={15} className="mt-0.5 shrink-0" />
        Simulated scores are estimates using the same matching algorithm, not guarantees of real-world outcomes.
      </div>

      <div className="card p-5 sm:p-6">
        <h2 className="section-title mb-6">Score comparison</h2>
        <div className="flex items-center justify-center gap-3 sm:gap-12">
          <div className="text-center">
            <div className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide mb-2">Current</div>
            <ScoreRing score={original} color={scoreColor(original)} size={104} />
          </div>
          <div className="text-center" aria-live="polite">
            <div className={`text-xl sm:text-2xl font-bold tabular-nums ${delta > 0 ? 'text-green-600 dark:text-green-400' : 'text-[var(--text-muted)]'}`}>
              {delta === null ? '—' : `${delta > 0 ? '+' : ''}${delta.toFixed(1)}`}
            </div>
            <div className="text-xs text-[var(--text-muted)]">points</div>
            <ArrowRight size={20} className="mx-auto mt-1 text-[var(--text-muted)]" />
          </div>
          <div className="text-center">
            <div className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide mb-2">Simulated</div>
            <ScoreRing score={simulated} color={scoreColor(simulated)} size={104} />
          </div>
        </div>
      </div>

      <div className="card p-5 sm:p-6 space-y-5">
        <h2 className="section-title">Select skills to add</h2>
        {groups.length === 0 && <p className="text-sm text-[var(--text-muted)]">Every requirement is already matched.</p>}
        {groups.map(([title, skills]) => (
          <div key={title}>
            <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide mb-2">{title}</p>
            <div className="flex flex-wrap gap-2">
              {skills.map(skill => {
                const on = selected.includes(skill)
                return (
                  <button key={skill} type="button" onClick={() => toggle(skill)} aria-pressed={on}
                    className={on ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}>
                    {on ? <CheckCircle size={13} /> : <Plus size={13} />}
                    {capitalize(skill)}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
        <button type="button" onClick={runSimulation} disabled={simulating || selected.length === 0} className="btn-primary w-full">
          {simulating
            ? <><Loader2 size={16} className="animate-spin" /> Simulating…</>
            : <><Play size={16} /> Simulate with {selected.length} skill{selected.length === 1 ? '' : 's'}</>}
        </button>
      </div>

      {simResult?.changes?.length > 0 && (
        <div className="card overflow-hidden">
          <div className="card-header"><h2 className="section-title">Requirement changes</h2></div>
          <ul className="divide-y divide-[var(--border)]">
            {simResult.changes.map(change => (
              <li key={change.skill} className="px-5 py-3 flex flex-wrap items-center gap-3 text-sm">
                <span className="font-medium flex-1 min-w-32">{capitalize(change.skill)}</span>
                <span className="flex items-center gap-2">
                  <StatusPill status={change.from_status} />
                  <ArrowRight size={14} className="text-[var(--text-muted)]" />
                  <StatusPill status={change.to_status} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
