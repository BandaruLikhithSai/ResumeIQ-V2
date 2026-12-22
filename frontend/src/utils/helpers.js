import { CheckCircle, MinusCircle, ArrowUpRight, XCircle } from 'lucide-react'

// Single source of truth for how a requirement match is shown.
export const MATCH_STATUS = {
  fully_matched:     { label: 'Matched',      tone: 'green',  icon: CheckCircle,  bar: 'bg-green-500' },
  partially_matched: { label: 'Partial',      tone: 'blue',   icon: MinusCircle,  bar: 'bg-blue-500' },
  transferable:      { label: 'Transferable', tone: 'purple', icon: ArrowUpRight, bar: 'bg-purple-500' },
  missing:           { label: 'Missing',      tone: 'red',    icon: XCircle,      bar: 'bg-red-400' },
}

export function scoreColor(score) {
  if (score >= 85) return 'green'
  if (score >= 70) return 'blue'
  if (score >= 50) return 'yellow'
  if (score >= 30) return 'orange'
  return 'red'
}

export function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function capitalize(str) {
  if (!str) return ''
  return str.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.error || fallback
}
