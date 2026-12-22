import { useEffect, useState } from 'react'

const COLORS = {
  green: 'text-green-600 dark:text-green-400',
  blue: 'text-blue-600 dark:text-blue-400',
  yellow: 'text-amber-600 dark:text-amber-400',
  orange: 'text-orange-600 dark:text-orange-400',
  red: 'text-red-600 dark:text-red-400',
}

export default function ScoreRing({ score = 0, color = 'blue', size = 120, label = '' }) {
  const [shown, setShown] = useState(0)
  const value = Math.max(0, Math.min(100, Number(score) || 0))

  useEffect(() => {
    const timer = setTimeout(() => setShown(value), 50)
    return () => clearTimeout(timer)
  }, [value])

  // Stroke and text scale with the ring so the number always fits inside it.
  const stroke = Math.max(4, Math.round(size * 0.07))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const small = size < 72

  return (
    <div className={`inline-flex flex-col items-center gap-2 shrink-0 ${COLORS[color] || COLORS.blue}`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth={stroke} />
          <circle
            cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={stroke}
            strokeLinecap="round" strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - shown / 100)}
            style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
          />
        </svg>
        <span
          className="absolute inset-0 flex items-center justify-center font-bold tabular-nums"
          style={{ fontSize: Math.round(size * (small ? 0.3 : 0.21)) }}
          aria-label={`${Math.round(value)} percent`}
        >
          {Math.round(value)}{!small && '%'}
        </span>
      </div>
      {label && <span className="text-xs font-semibold text-center" style={{ maxWidth: size + 24 }}>{label}</span>}
    </div>
  )
}
