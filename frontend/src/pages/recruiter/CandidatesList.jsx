import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ArrowUpDown, ArrowUp, ArrowDown, GitCompare, Trash2, Users } from 'lucide-react'
import toast from 'react-hot-toast'
import { recruiterApi } from '../../api'
import ScoreRing from '../../components/ui/ScoreRing'
import { EmptyState, ErrorState, Loading, Meter, PageHeader, StatCard } from '../../components/ui/common'
import useFetch from '../../utils/useFetch'
import useScreenings from '../../utils/useScreenings'
import { scoreColor, formatDate, errorMessage } from '../../utils/helpers'

// Same bands as the backend summary cards.
function decision(score) {
  if (score >= 70) return ['Shortlisted', 'green']
  if (score >= 40) return ['Review', 'amber']
  return ['Not suitable', 'red']
}

export default function CandidatesList() {
  const { screenings, active, choose, ...list } = useScreenings()
  const detail = useFetch(
    () => active ? recruiterApi.screening(active.id).then(r => r.data) : Promise.resolve(null),
    [active?.id]
  )
  const [search, setSearch] = useState('')
  const [minScore, setMinScore] = useState(0)
  const [sort, setSort] = useState({ key: 'overall_score', dir: 'desc' })
  const [selection, setSelection] = useState({ screening: null, ids: [] })
  const [deleting, setDeleting] = useState(false)

  if (list.loading || detail.loading) return <Loading rows={4} />
  if (list.error || detail.error) {
    return <ErrorState message={list.error || detail.error} onRetry={() => { list.reload(); detail.reload() }} />
  }

  // A selection only ever applies to the screening it was made in.
  const selected = selection.screening === active?.id ? selection.ids : []
  const setSelected = (next) => setSelection({
    screening: active?.id,
    ids: typeof next === 'function' ? next(selected) : next,
  })

  const data = detail.data
  const summary = data?.summary || {}
  const candidates = (data?.candidates || [])
    .filter(c => c.candidate_name.toLowerCase().includes(search.toLowerCase()) && c.overall_score >= minScore)
    .sort((a, b) => (a[sort.key] - b[sort.key]) * (sort.dir === 'asc' ? 1 : -1))
  const allSelected = candidates.length > 0 && candidates.every(c => selected.includes(c.analysis_id))
  const canCompare = selected.length >= 2 && selected.length <= 4

  const refresh = () => { list.reload(); detail.reload() }
  const toggleSelect = (id) => setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const deleteCandidate = async (candidate) => {
    const confirmed = window.confirm(
      `Remove ${candidate.candidate_name} from Candidates Tested? This permanently deletes the analysis and its results. The resume stays in your resumes so you can test it again.`
    )
    if (!confirmed) return

    setDeleting(true)
    try {
      await recruiterApi.deleteCandidate(candidate.analysis_id, active.id)
      setSelected(prev => prev.filter(id => id !== candidate.analysis_id))
      toast.success('Candidate deleted')
      refresh()
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to delete candidate'))
    } finally {
      setDeleting(false)
    }
  }

  const deleteSelected = async () => {
    if (selected.length === 0) return
    const confirmed = window.confirm(
      `Remove ${selected.length} selected candidate${selected.length === 1 ? '' : 's'} from Candidates Tested? This permanently deletes their analyses and results. The resumes stay in your resumes so you can test them again.`
    )
    if (!confirmed) return

    setDeleting(true)
    try {
      const { data: result } = await recruiterApi.deleteCandidates(selected, active.id)
      toast.success(`${result.deleted_count} candidate${result.deleted_count === 1 ? '' : 's'} deleted`)
      setSelected([])
      refresh()
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to delete candidates'))
    } finally {
      setDeleting(false)
    }
  }

  const deleteScreening = async (screening) => {
    if (!window.confirm(`Delete "${screening.name}" and all of its candidate results? This cannot be undone.`)) return
    setDeleting(true)
    try {
      await recruiterApi.deleteScreening(screening.id)
      toast.success('Screening deleted')
      setSelected([])
      list.reload()
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to delete screening'))
    } finally {
      setDeleting(false)
    }
  }

  const sortHeader = (key, label) => {
    const on = sort.key === key
    const Icon = !on ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown
    return (
      <th aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
        <button type="button" className="inline-flex items-center gap-1 uppercase"
          onClick={() => setSort({ key, dir: on && sort.dir === 'desc' ? 'asc' : 'desc' })}>
          {label} <Icon size={12} />
        </button>
      </th>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Candidates" subtitle="Ranked results for each saved screening">
        <Link to="/recruiter/upload" className="btn-primary">New screening</Link>
      </PageHeader>

      <section className="card overflow-hidden">
        <div className="card-header"><h2 className="section-title">Saved screenings</h2></div>
        {screenings.length === 0 ? (
          <EmptyState icon={Users} title="No saved screenings yet">Rank resumes from Upload Resumes to create one.</EmptyState>
        ) : (
          <div className="table-wrap max-h-72 overflow-y-auto">
            <table className="table min-w-[640px]">
              <thead>
                <tr><th>Run name</th><th>Job title</th><th className="!text-right">Candidates</th><th className="!text-right">Average</th><th>Date</th><th className="!text-right">Actions</th></tr>
              </thead>
              <tbody>
                {screenings.map(s => (
                  <tr key={s.id} aria-selected={s.id === active?.id}>
                    <td className="font-medium max-w-56 break-words">{s.name}</td>
                    <td className="text-[var(--text-secondary)] max-w-56 break-words">{s.job_title}</td>
                    <td className="num">{s.count}</td>
                    <td className="num">{s.average}%</td>
                    <td className="text-[var(--text-muted)] whitespace-nowrap">{formatDate(s.created_at)}</td>
                    <td className="text-right whitespace-nowrap">
                      <button type="button" onClick={() => choose(s.id)} disabled={s.id === active?.id} className="btn-secondary btn-sm">
                        {s.id === active?.id ? 'Open now' : 'Open'}
                      </button>
                      <button type="button" onClick={() => deleteScreening(s)} disabled={deleting}
                        aria-label={`Delete ${s.name}`} title="Delete screening and its results" className="btn-danger btn-icon btn-sm ml-1">
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {data && (
        <>
          <div>
            <h2 className="text-lg font-semibold break-words">{data.screening.name}</h2>
            <p className="text-sm text-[var(--text-secondary)] break-words">Job: {data.screening.job_title}</p>
            <details className="text-sm mt-1">
              <summary className="cursor-pointer text-[var(--accent)]">View job description</summary>
              <p className="panel p-4 mt-2 whitespace-pre-wrap break-words text-[var(--text-secondary)]">{data.screening.job_text}</p>
            </details>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard label="Total" value={summary.total || 0} />
            <StatCard label="Shortlisted (≥70%)" value={summary.shortlisted || 0} />
            <StatCard label="Needs review (40–69%)" value={summary.needs_review || 0} />
            <StatCard label="Average score" value={`${summary.average_score || 0}%`} />
          </div>

          <section className="card overflow-hidden">
            <div className="card-header">
              <div className="flex flex-wrap gap-2 flex-1">
                <div className="relative w-full sm:w-64">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input className="input !pl-9" placeholder="Search candidate…" aria-label="Search candidate"
                    value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <select className="input !w-auto" aria-label="Minimum score" value={minScore} onChange={e => setMinScore(Number(e.target.value))}>
                  <option value={0}>All scores</option>
                  <option value={50}>≥ 50% (Moderate)</option>
                  <option value={70}>≥ 70% (Shortlisted)</option>
                  <option value={85}>≥ 85% (Excellent)</option>
                </select>
              </div>
              {selected.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-[var(--text-secondary)]">{selected.length} selected</span>
                  {canCompare ? (
                    <Link to={`/recruiter/compare?ids=${selected.join(',')}&screening_id=${active.id}`} className="btn-primary btn-sm">
                      <GitCompare size={14} /> Compare
                    </Link>
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">Select 2–4 to compare</span>
                  )}
                  <button type="button" onClick={deleteSelected} disabled={deleting} className="btn-danger btn-sm">
                    <Trash2 size={14} /> {deleting ? 'Deleting…' : 'Delete'}
                  </button>
                  <button type="button" onClick={() => setSelected([])} className="btn-ghost btn-sm">Clear</button>
                </div>
              )}
            </div>
            <div className="table-wrap">
              <table className="table min-w-[860px]">
                <thead>
                  <tr>
                    <th className="w-10">
                      <input type="checkbox" aria-label="Select all candidates" checked={allSelected}
                        onChange={() => setSelected(allSelected ? [] : candidates.map(c => c.analysis_id))} />
                    </th>
                    <th>Rank</th>
                    <th>Candidate</th>
                    {sortHeader('overall_score', 'Score')}
                    {sortHeader('skill_coverage', 'Coverage')}
                    {sortHeader('experience_years', 'Experience')}
                    <th>Gaps</th>
                    <th>Decision</th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.length === 0 && (
                    <tr><td colSpan={9} className="!py-12 text-center text-[var(--text-muted)]">No candidates match</td></tr>
                  )}
                  {candidates.map(c => {
                    const [label, tone] = decision(c.overall_score)
                    return (
                      <tr key={c.analysis_id} aria-selected={selected.includes(c.analysis_id)}>
                        <td>
                          <input type="checkbox" aria-label={`Select ${c.candidate_name}`}
                            checked={selected.includes(c.analysis_id)} onChange={() => toggleSelect(c.analysis_id)} />
                        </td>
                        <td className="font-medium text-[var(--text-muted)]">#{c.rank}</td>
                        <td>
                          <Link to={`/recruiter/candidates/${c.analysis_id}`} className="font-semibold hover:text-[var(--accent)] hover:underline">
                            {c.candidate_name}
                          </Link>
                          <div className="text-xs text-[var(--text-muted)]">{c.email || '—'}</div>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <ScoreRing score={c.overall_score} color={scoreColor(c.overall_score)} size={46} />
                            <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">{c.match_label}</span>
                          </div>
                        </td>
                        <td className="min-w-32">
                          <div className="text-xs mb-1 tabular-nums">{c.skill_coverage}% · {c.fully_matched}/{c.total_requirements} matched</div>
                          <Meter value={c.skill_coverage} />
                        </td>
                        <td className="whitespace-nowrap">{c.experience_years} yrs</td>
                        <td><span className={`badge tone-${c.missing > 0 ? 'red' : 'green'}`}>{c.missing} missing</span></td>
                        <td><span className={`badge tone-${tone}`}>{label}</span></td>
                        <td className="text-right whitespace-nowrap">
                          <Link to={`/recruiter/candidates/${c.analysis_id}`} className="btn-secondary btn-sm">View</Link>
                          <button type="button" onClick={() => deleteCandidate(c)} disabled={deleting}
                            aria-label={`Delete ${c.candidate_name}`} title="Delete candidate" className="btn-danger btn-icon btn-sm ml-1">
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
