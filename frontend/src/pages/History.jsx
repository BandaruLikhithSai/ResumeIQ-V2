import { analysisApi } from '../api'
import useFetch from '../utils/useFetch'
import AnalysisList from '../components/AnalysisList'
import { ErrorState, Loading, PageHeader } from '../components/ui/common'

export default function HistoryPage() {
  const { data, error, loading, reload } = useFetch(() => analysisApi.list().then(r => r.data))

  if (loading) return <Loading rows={4} />
  if (error) return <ErrorState message={error} onRetry={reload} />

  return (
    <div className="space-y-6">
      <PageHeader title="Analysis History" subtitle={`${data.length} saved ${data.length === 1 ? 'analysis' : 'analyses'}`} />
      <div className="card overflow-hidden">
        <AnalysisList analyses={data} />
      </div>
    </div>
  )
}
