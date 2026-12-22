import { useSearchParams } from 'react-router-dom'
import { recruiterApi } from '../api'
import useFetch from './useFetch'

/** The recruiter's saved screenings, with the open one kept in ?screening_id=. */
export default function useScreenings() {
  const { data, error, loading, reload } = useFetch(() => recruiterApi.screenings().then(r => r.data))
  const [params, setParams] = useSearchParams()
  const screenings = data || []
  const requested = params.get('screening_id')
  const active = screenings.find(s => String(s.id) === requested) || screenings[0] || null

  const choose = (id) => setParams({ screening_id: String(id) }, { replace: true })

  return { screenings, active, choose, loading, error, reload }
}
