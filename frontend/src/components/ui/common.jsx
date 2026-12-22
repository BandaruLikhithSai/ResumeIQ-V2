import { Link } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Brain, Check, Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { MATCH_STATUS, scoreColor } from '../../utils/helpers'

export function Brand({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <span className="w-8 h-8 rounded-lg bg-[var(--accent-solid)] text-white flex items-center justify-center">
        <Brain size={18} />
      </span>
      ResumeIQ
    </Link>
  )
}

export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme()
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode'
  return (
    <button type="button" onClick={toggleTheme} aria-label={label} title={label} className="btn-ghost btn-icon">
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
}

export function PageHeader({ title, subtitle, back, children }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-2 min-w-0">
        {back && (
          <Link to={back} aria-label="Back" className="btn-ghost btn-icon btn-sm">
            <ArrowLeft size={16} />
          </Link>
        )}
        <div className="min-w-0">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="text-sm text-[var(--text-secondary)] mt-1 break-words">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function StatCard({ label, value, icon: Icon, tone = 'gray' }) {
  return (
    <div className="card p-4 flex items-center gap-3 min-w-0">
      {Icon && (
        <span className={`w-10 h-10 shrink-0 rounded-lg border flex items-center justify-center tone-${tone}`}>
          <Icon size={18} />
        </span>
      )}
      <div className="min-w-0">
        <div className="text-2xl font-bold leading-tight tabular-nums">{value}</div>
        <div className="text-xs text-[var(--text-muted)]">{label}</div>
      </div>
    </div>
  )
}

const BAR_COLORS = {
  green: 'bg-green-500', blue: 'bg-blue-500', yellow: 'bg-amber-500', orange: 'bg-orange-500', red: 'bg-red-500',
}

export function Meter({ value = 0 }) {
  const width = Math.max(0, Math.min(100, value || 0))
  return (
    <div className="h-2 rounded-full bg-[var(--surface-secondary)] overflow-hidden">
      <div className={`h-full rounded-full ${BAR_COLORS[scoreColor(width)]}`} style={{ width: `${width}%` }} />
    </div>
  )
}

const COMPONENTS = [
  ['tfidf', 'TF-IDF Similarity'],
  ['semantic', 'Semantic Match'],
  ['knowledge_graph', 'Knowledge Graph'],
  ['experience', 'Experience Relevance'],
]

export function ScoreBreakdown({ scores = {}, weights }) {
  return (
    <div className="space-y-3">
      {COMPONENTS.map(([key, label]) => (
        <div key={key}>
          <div className="flex items-baseline justify-between gap-2 text-sm mb-1">
            <span className="font-medium text-[var(--text-secondary)]">{label}</span>
            <span className="shrink-0">
              {weights && (
                <span className="text-xs text-[var(--text-muted)] mr-2">weight {Math.round((weights[key] || 0) * 100)}%</span>
              )}
              <span className="font-semibold tabular-nums">{Math.round(scores[key] || 0)}%</span>
            </span>
          </div>
          <Meter value={scores[key]} />
        </div>
      ))}
    </div>
  )
}

export function StatusPill({ status }) {
  const config = MATCH_STATUS[status]
  if (!config) return <span className="badge tone-gray">{status}</span>
  const Icon = config.icon
  return (
    <span className={`badge tone-${config.tone}`}>
      <Icon size={12} /> {config.label}
    </span>
  )
}

export function InsightList({ title, items = [], positive }) {
  if (!items.length) return null
  return (
    <div>
      <h3 className={`text-sm font-semibold mb-3 ${positive ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
        {title}
      </h3>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-[var(--text-secondary)]">
            <span aria-hidden className={`shrink-0 ${positive ? 'text-green-600' : 'text-red-500'}`}>{positive ? '✓' : '✕'}</span>
            <span className="min-w-0 break-words">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="py-12 px-6 text-center">
      {Icon && <Icon size={32} className="mx-auto mb-3 text-[var(--text-muted)]" />}
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-sm text-[var(--text-muted)]">{children}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="card">
      <EmptyState icon={AlertCircle} title={message || 'Something went wrong'}>
        {onRetry && <button type="button" onClick={onRetry} className="btn-secondary mt-2">Try again</button>}
      </EmptyState>
    </div>
  )
}

export function Loading({ rows = 3 }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading">
      <div className="h-8 w-56 skeleton" />
      {Array.from({ length: rows }, (_, i) => <div key={i} className="h-28 skeleton" />)}
    </div>
  )
}

export function Stepper({ steps, current }) {
  return (
    <ol className="flex items-center gap-2">
      {steps.map((label, i) => (
        <li key={label} className={`flex items-center gap-2 ${i < steps.length - 1 ? 'flex-1' : ''}`} aria-current={i === current ? 'step' : undefined}>
          <span className={`w-7 h-7 shrink-0 rounded-full border-2 flex items-center justify-center text-xs font-bold ${
            i < current ? 'bg-[var(--accent-solid)] border-[var(--accent-solid)] text-white'
              : i === current ? 'border-[var(--accent)] text-[var(--accent)]'
                : 'border-[var(--border)] text-[var(--text-muted)]'
          }`}>
            {i < current ? <Check size={14} /> : i + 1}
          </span>
          <span className={`text-xs font-medium hidden sm:block whitespace-nowrap ${i <= current ? '' : 'text-[var(--text-muted)]'}`}>{label}</span>
          {i < steps.length - 1 && <span className={`flex-1 h-px ${i < current ? 'bg-[var(--accent-solid)]' : 'bg-[var(--border)]'}`} />}
        </li>
      ))}
    </ol>
  )
}
