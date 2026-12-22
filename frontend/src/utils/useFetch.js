import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from './helpers'

/**
 * Runs `request` whenever `deps` change. Results for old deps are never returned,
 * and reload() keeps the current data on screen while it refetches.
 */
export default function useFetch(request, deps = []) {
  const key = JSON.stringify(deps)
  const [state, setState] = useState({ key: null, data: null, error: null })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let live = true
    request()
      .then(data => live && setState({ key, data, error: null }))
      .catch(err => live && setState({ key, data: null, error: errorMessage(err) }))
    return () => { live = false }
  }, [key, tick])

  const reload = useCallback(() => setTick(t => t + 1), [])
  const current = state.key === key
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: !current,
    reload,
  }
}
