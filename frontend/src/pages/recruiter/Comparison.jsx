import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GitCompare, Users } from 'lucide-react'
import { recruiterApi } from '../../api'
import ScoreRing from '../../components/ui/ScoreRing'
import { EmptyState, ErrorState, Loading, PageHeader, ScoreBreakdown, StatusPill } from '../../components/ui/common'
import useFetch from '../../utils/useFetch'
import useScreenings from '../../utils/useScreenings'
import { scoreColor, capitalize } from '../../utils/helpers'

const COLUMNS = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-2 xl:grid-cols-4' }

export default function ComparisonPage() {
  const [params, setParams] = useSearchParams()
  const ids = (params.get('ids') || '').split(',').map(Number).filter(Boolean)
  const comparing = ids.length >= 2
  const { screenings, active, choose, ...list } = useScreenings()

  const result = useFetch(
    () => !active ? Promise.resolve(null)
      : comparing ? recruiterApi.compare(ids, active.id).then(r => r.data)
        : recruiterApi.screening(active.id).then(r => r.data),
    [active?.id, ids.join(',')]
  )
  const startOver = () => setParams({ screening_id: String(active.id) })

  let body
  if (list.loading || (active && result.loading)) body = <Loading />
  else if (list.error) body = <ErrorState message={list.error} onRetry={list.reload} />
  else if (!active) body = <div className="card"><EmptyState icon={Users} title="No screenings yet">Rank some resumes first, then compare them here.</EmptyState></div>
  else if (result.error) body = <ErrorState message={result.error} onRetry={comparing ? startOver : result.reload} />
  else if (comparing) body = <Results data={result.data} onReset={startOver} />
  else body = <Picker key={active.id} candidates={result.data.candidates} onCompare={chosen => setParams({ screening_id: String(active.id), ids: chosen.join(',') })} />

  return (
    <div className="space-y-6">
      <PageHeader title="Candidate Comparison" subtitle="Compare 2–4 candidates from the same screening">
        {active && (
          <select aria-label="Screening" className="input sm:!w-80" value={active.id} onChange={e => choose(e.target.value)}>
            {screenings.map(s => <option key={s.id} value={s.id}>{s.name} — {s.job_title}</option>)}
          </select>
        )}
      </PageHeader>
      {body}
    </div>
  )
}

function Picker({ candidates, onCompare }) {
  const [chosen, setChosen] = useState([])
  if (candidates.length < 2) {
    return <div className="card"><EmptyState icon={Users} title="This screening needs at least 2 candidates to compare" /></div>
  }
  return (
    <div className="card overflow-hidden">
      <div className="card-header">
        <h2 className="section-title">Choose candidates ({chosen.length}/4)</h2>
        <button type="button" onClick={() => onCompare(chosen)} disabled={chosen.length < 2} className="btn-primary">
          <GitCompare size={15} /> Compare
        </button>
      </div>
      <ul className="divide-y divide-[var(--border)]">
        {candidates.map(c => {
          const on = chosen.includes(c.analysis_id)
          return (
            <li key={c.analysis_id}>
              <label className={`flex items-center gap-3 px-5 py-3 cursor-pointer hover:bg-[var(--surface-secondary)] ${!on && chosen.length === 4 ? 'opacity-50' : ''}`}>
                <input type="checkbox" checked={on} disabled={!on && chosen.length === 4}
                  onChange={() => setChosen(on ? chosen.filter(id => id !== c.analysis_id) : [...chosen, c.analysis_id])} />
                <span className="flex-1 min-w-0 truncate text-sm font-medium">{c.candidate_name}</span>
                <span className="text-sm font-semibold tabular-nums">{c.overall_score}%</span>
              </label>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Results({ data, onReset }) {
  const candidates = [...data.candidates].sort((a, b) => b.overall_score - a.overall_score)
  return (
    <>
      <div className={`grid gap-4 ${COLUMNS[candidates.length]}`}>
        {candidates.map((c, i) => (
          <div key={c.analysis_id} className="card p-5 min-w-0 text-center">
            <div className="text-xs font-semibold text-[var(--text-muted)]">#{i + 1}</div>
            <div className="font-semibold mb-3 break-words">{c.candidate_name}</div>
            <ScoreRing score={c.overall_score} color={scoreColor(c.overall_score)} size={110} label={c.match_label} />
            <div className="mt-4 text-left"><ScoreBreakdown scores={c.component_scores} /></div>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="card-header"><h2 className="section-title break-words">Requirement matrix — {data.job_title}</h2></div>
        <div className="table-wrap">
          <table className="table" style={{ minWidth: 200 + candidates.length * 150 }}>
            <thead>
              <tr>
                <th>Requirement</th>
                {candidates.map(c => <th key={c.analysis_id} className="!text-center !whitespace-normal">{c.candidate_name}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.requirement_matrix.map(row => (
                <tr key={row.requirement}>
                  <td className="font-medium">{capitalize(row.requirement)}</td>
                  {candidates.map(c => (
                    <td key={c.analysis_id} className="text-center"><StatusPill status={row[String(c.analysis_id)]} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <button type="button" onClick={onReset} className="btn-secondary">Compare different candidates</button>
    </>
  )
}
