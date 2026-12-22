import { Link } from 'react-router-dom'
import { Plus, FileText, BarChart3, Clock, ArrowRight, TrendingUp } from 'lucide-react'
import { analysisApi, resumeApi } from '../../api'
import useAuthStore from '../../store/authStore'
import useFetch from '../../utils/useFetch'
import AnalysisList from '../../components/AnalysisList'
import { ErrorState, Loading, PageHeader, StatCard } from '../../components/ui/common'

const MONTH = 30 * 24 * 60 * 60 * 1000

export default function CandidateDashboard() {
  const { user } = useAuthStore()
  const { data, error, loading, reload } = useFetch(async () => {
    const [a, r] = await Promise.all([analysisApi.list(), resumeApi.list()])
    return { analyses: a.data, resumes: r.data }
  })

  if (loading) return <Loading />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const { analyses, resumes } = data
  const best = analyses.length ? `${Math.max(...analyses.map(a => a.overall_score || 0))}%` : '—'
  const recent = analyses.filter(a => new Date(a.created_at) > Date.now() - MONTH).length

  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome back, ${user?.full_name?.split(' ')[0]}`} subtitle="Your resume matching overview">
        <Link to="/candidate/upload" className="btn-primary"><Plus size={16} /> New Analysis</Link>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total analyses" value={analyses.length} icon={BarChart3} tone="blue" />
        <StatCard label="Resumes uploaded" value={resumes.length} icon={FileText} tone="purple" />
        <StatCard label="Best match score" value={best} icon={TrendingUp} tone="green" />
        <StatCard label="Last 30 days" value={recent} icon={Clock} tone="amber" />
      </div>

      <div className="card overflow-hidden">
        <div className="card-header">
          <h2 className="section-title">Recent analyses</h2>
          <Link to="/candidate/history" className="text-sm text-[var(--accent)] hover:underline flex items-center gap-1">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        <AnalysisList analyses={analyses.slice(0, 5)} />
      </div>
    </div>
  )
}
