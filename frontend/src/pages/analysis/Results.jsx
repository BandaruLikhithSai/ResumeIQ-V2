import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, GitBranch, Target, TrendingUp, Info } from 'lucide-react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { analysisApi, resumeApi, jobApi } from '../../api'
import ScoreRing from '../../components/ui/ScoreRing'
import SkillBadge from '../../components/ui/SkillBadge'
import { ErrorState, InsightList, Loading, PageHeader, ScoreBreakdown, StatCard } from '../../components/ui/common'
import useFetch from '../../utils/useFetch'
import { MATCH_STATUS, scoreColor, capitalize } from '../../utils/helpers'

export default function AnalysisResults() {
  const { id } = useParams()
  const [expandedSkill, setExpandedSkill] = useState(null)
  const { data, error, loading, reload } = useFetch(async () => {
    const { data: analysis } = await analysisApi.get(id)
    const [r, j] = await Promise.all([resumeApi.get(analysis.resume_id), jobApi.get(analysis.job_id)])
    return { analysis, resume: r.data, job: j.data }
  }, [id])

  if (loading) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const { analysis, resume, job } = data
  const { skill_matches = [], component_scores = {}, counts = {}, strengths = [], weaknesses = [] } = analysis

  const radarData = [
    { subject: 'Skills',     value: component_scores.knowledge_graph || 0 },
    { subject: 'Semantic',   value: component_scores.semantic || 0 },
    { subject: 'TF-IDF',     value: component_scores.tfidf || 0 },
    { subject: 'Experience', value: component_scores.experience || 0 },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Match Results" subtitle={`${resume?.candidate_name || 'Candidate'} → ${job?.title || 'Position'}`}>
        <Link to={`/analysis/${id}/skills`} className="btn-secondary"><Target size={15} /> Skill Gap</Link>
        <Link to={`/analysis/${id}/whatif`} className="btn-secondary"><TrendingUp size={15} /> What-If</Link>
        <Link to={`/graph/${id}`} className="btn-secondary"><GitBranch size={15} /> Skill Graph</Link>
      </PageHeader>

      <div className="card p-5 sm:p-6 flex flex-col md:flex-row items-center gap-8">
        <ScoreRing score={analysis.overall_score} color={scoreColor(analysis.overall_score)} size={160} label={analysis.match_label} />
        <div className="flex-1 w-full min-w-0">
          <h2 className="section-title mb-4">Score breakdown</h2>
          <ScoreBreakdown scores={component_scores} weights={analysis.weights} />
        </div>
        <div className="w-64 h-52 shrink-0 hidden xl:block">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData} outerRadius="58%">
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar dataKey="value" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.18} />
              <Tooltip
                formatter={v => `${Math.round(v)}%`}
                contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5 sm:p-6">
        <h2 className="section-title mb-4">Requirement coverage</h2>
        <div className="flex h-3 rounded-full overflow-hidden gap-0.5 mb-3 bg-[var(--surface-secondary)]">
          {Object.entries(MATCH_STATUS).map(([status, { bar }]) => (
            counts[status] > 0 && <div key={status} className={bar} style={{ flex: counts[status] }} />
          ))}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--text-secondary)]">
          {Object.entries(MATCH_STATUS).map(([status, { label, bar }]) => (
            <span key={status} className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${bar}`} />
              {counts[status] || 0} {label}
            </span>
          ))}
          <span className="text-[var(--text-muted)]">of {counts.total} requirements</span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4 items-start">
        {Object.entries(MATCH_STATUS).map(([status, { label }]) => (
          <SkillGroup
            key={status}
            title={label}
            status={status}
            skills={skill_matches.filter(s => s.match_status === status)}
            expandedSkill={expandedSkill}
            setExpandedSkill={setExpandedSkill}
          />
        ))}
      </div>

      <div className="card p-5 sm:p-6 space-y-5">
        <h2 className="section-title">Why this score?</h2>
        {analysis.summary && (
          <p className="panel p-4 text-sm text-[var(--text-secondary)] leading-relaxed">{analysis.summary}</p>
        )}
        <div className="grid md:grid-cols-2 gap-6">
          <InsightList title="What's working in your favour" items={strengths} positive />
          <InsightList title="Areas reducing your score" items={weaknesses} />
        </div>
      </div>

      {analysis.experience_match && (
        <div className="space-y-3">
          <h2 className="section-title">Experience &amp; education</h2>
          <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
            <StatCard label="Required experience" value={`${analysis.experience_match.required_years || 0}+ yrs`} />
            <StatCard label="Detected experience" value={`${analysis.experience_match.candidate_years || 0} yrs`} />
            <StatCard
              label={analysis.education_match?.matched ? 'Education requirement met' : 'Education requirement not met'}
              value={analysis.education_match?.matched
                ? capitalize(analysis.education_match?.candidate_edu)
                : capitalize(analysis.education_match?.required_edu)}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function SkillGroup({ title, status, skills, expandedSkill, setExpandedSkill }) {
  if (skills.length === 0) return null
  return (
    <section className="card overflow-hidden">
      <div className="card-header !py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className={`badge tone-${MATCH_STATUS[status].tone}`}>{skills.length}</span>
      </div>
      <ul className="divide-y divide-[var(--border)]">
        {skills.map(sm => {
          const open = expandedSkill === sm.job_skill
          return (
            <li key={sm.job_skill}>
              <button
                type="button"
                onClick={() => setExpandedSkill(open ? null : sm.job_skill)}
                aria-expanded={open}
                className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-[var(--surface-secondary)]"
              >
                <span className="flex items-center gap-2 flex-wrap min-w-0">
                  <SkillBadge skill={sm.job_skill} status={status} />
                  {sm.transfer_path && sm.transfer_path !== sm.job_skill && (
                    <span className="text-xs text-[var(--text-muted)] break-words">via {sm.transfer_path}</span>
                  )}
                </span>
                <span className="flex items-center gap-2 shrink-0 text-xs text-[var(--text-muted)] tabular-nums">
                  {Math.round((sm.match_score || 0) * 100)}%
                  {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </span>
              </button>
              {open && sm.evidence?.length > 0 && (
                <div className="px-4 pb-3 space-y-1">
                  {sm.evidence.map((ev, i) => (
                    <p key={i} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                      <Info size={12} className="mt-0.5 shrink-0" />
                      <span className="min-w-0 break-words">{ev.text}</span>
                    </p>
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
