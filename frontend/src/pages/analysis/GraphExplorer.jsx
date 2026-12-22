import { useEffect, useState, useRef, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { Search, ZoomIn, ZoomOut, RefreshCw, X } from 'lucide-react'
import { graphApi, analysisApi } from '../../api'
import { useTheme } from '../../context/ThemeContext'
import { ErrorState, PageHeader } from '../../components/ui/common'
import useFetch from '../../utils/useFetch'

// The layout is computed in this fixed space, then scaled to fit the canvas.
const WORLD = { w: 900, h: 600 }

const RELATIONS = [
  ['prerequisite_of', 'Prerequisite of', '#d97706'],
  ['related_to', 'Related to', '#6366f1'],
  ['supports', 'Supports', '#059669'],
  ['transferable_to', 'Transferable to', '#7c3aed'],
  ['part_of', 'Part of', '#2563eb'],
]
const REL_COLORS = Object.fromEntries(RELATIONS.map(([key, , color]) => [key, color]))

function runForceLayout(gd, positions) {
  const nodes = gd.nodes || []
  const edges = gd.edges || []
  const iterations = 80

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = positions[nodes[i].id]
        const b = positions[nodes[j].id]
        if (!a || !b) continue
        const dx = b.x - a.x, dy = b.y - a.y
        const dist = Math.sqrt(dx*dx + dy*dy) || 1
        const force = 2000 / (dist * dist)
        const fx = (dx / dist) * force, fy = (dy / dist) * force
        a.vx -= fx; a.vy -= fy
        b.vx += fx; b.vy += fy
      }
    }
    for (const e of edges) {
      const a = positions[e.source], b = positions[e.target]
      if (!a || !b) continue
      const dx = b.x - a.x, dy = b.y - a.y
      const dist = Math.sqrt(dx*dx + dy*dy) || 1
      const force = (dist - 120) * 0.03
      a.vx += (dx / dist) * force; a.vy += (dy / dist) * force
      b.vx -= (dx / dist) * force; b.vy -= (dy / dist) * force
    }
    for (const n of nodes) {
      const p = positions[n.id]
      if (!p) continue
      p.vx *= 0.85; p.vy *= 0.85
      p.x = Math.max(60, Math.min(840, p.x + p.vx))
      p.y = Math.max(60, Math.min(540, p.y + p.vy))
    }
  }
}

function layoutGraph(graph) {
  const positions = {}
  graph.nodes.forEach((n, i) => {
    // Deterministic spiral start, so the same graph always looks the same.
    const angle = i * 2.39996
    const radius = 22 * Math.sqrt(i)
    positions[n.id] = { x: WORLD.w / 2 + radius * Math.cos(angle), y: WORLD.h / 2 + radius * Math.sin(angle), vx: 0, vy: 0 }
  })
  runForceLayout(graph, positions)
  return positions
}

export default function GraphExplorer() {
  const { analysisId } = useParams()
  const { isDark } = useTheme()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedNode, setSelectedNode] = useState(null)
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 })
  const [size, setSize] = useState({ w: 0, h: 0 })
  const canvasRef = useRef(null)
  const positions = useRef({})
  const drag = useRef(null)

  const { data, error, loading, reload } = useFetch(async () => {
    const res = await (analysisId ? analysisApi.graph(analysisId) : graphApi.full())
    positions.current = layoutGraph(res.data)
    return res.data
  }, [analysisId || 'all'])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const observer = new ResizeObserver(([entry]) => {
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height })
    })
    observer.observe(canvas)
    // Attached by hand: React's wheel listener is passive and cannot stop page scroll.
    const onWheel = (e) => {
      e.preventDefault()
      setView(v => ({ ...v, zoom: Math.max(0.3, Math.min(4, v.zoom - e.deltaY * 0.001)) }))
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      observer.disconnect()
      canvas.removeEventListener('wheel', onWheel)
    }
  }, [error])

  // world → screen
  const transform = useCallback(() => {
    const scale = Math.min(size.w / WORLD.w, size.h / WORLD.h) * view.zoom
    return { scale, x: size.w / 2 + view.x - (WORLD.w / 2) * scale, y: size.h / 2 + view.y - (WORLD.h / 2) * scale }
  }, [size, view])

  const drawGraph = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !data || !size.w) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = size.w * dpr
    canvas.height = size.h * dpr
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
    const t = transform()
    ctx.translate(t.x, t.y)
    ctx.scale(t.scale, t.scale)

    const { nodes, edges } = data
    const at = positions.current
    const search = searchTerm.trim().toLowerCase()

    // Draw edges
    for (const e of edges) {
      const a = at[e.source], b = at[e.target]
      if (!a || !b) continue
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.strokeStyle = REL_COLORS[e.relation] || (isDark ? '#3d4f6e' : '#cbd5e1')
      ctx.lineWidth = 1.2
      ctx.globalAlpha = isDark ? 0.4 : 0.5
      ctx.stroke()
      ctx.globalAlpha = 1

      // Arrow
      const angle = Math.atan2(b.y - a.y, b.x - a.x)
      const ax = b.x - Math.cos(angle) * 18
      const ay = b.y - Math.sin(angle) * 18
      ctx.beginPath()
      ctx.moveTo(ax, ay)
      ctx.lineTo(ax - 8 * Math.cos(angle - 0.4), ay - 8 * Math.sin(angle - 0.4))
      ctx.lineTo(ax - 8 * Math.cos(angle + 0.4), ay - 8 * Math.sin(angle + 0.4))
      ctx.closePath()
      ctx.fillStyle = REL_COLORS[e.relation] || (isDark ? '#3d4f6e' : '#cbd5e1')
      ctx.globalAlpha = isDark ? 0.4 : 0.5
      ctx.fill()
      ctx.globalAlpha = 1
    }

    // Draw nodes
    for (const n of nodes) {
      const p = at[n.id]
      if (!p) continue
      const isHighlighted = n.highlight
      const isSelected = selectedNode?.id === n.id
      const isSearched = search && n.id.toLowerCase().includes(search)
      const r = isHighlighted || isSelected ? 20 : 14

      // Node fill
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2)

      if (isSelected) {
        ctx.fillStyle = isDark ? '#6366f1' : '#4f46e5'
      } else if (isHighlighted) {
        ctx.fillStyle = isDark ? '#059669' : '#10b981'
      } else if (isSearched) {
        ctx.fillStyle = isDark ? '#b45309' : '#f59e0b'
      } else {
        ctx.fillStyle = isDark ? '#252f45' : '#e0e7ff'
      }
      ctx.fill()

      // Node stroke
      ctx.strokeStyle = isSelected
        ? (isDark ? '#818cf8' : '#3730a3')
        : isHighlighted
          ? (isDark ? '#34d399' : '#059669')
          : (isDark ? '#3d4f6e' : '#c7d2fe')
      ctx.lineWidth = 2
      ctx.stroke()

      // Label
      const labelColor = (isSelected || isHighlighted)
        ? '#ffffff'
        : (isDark ? '#cbd5e1' : '#374151')

      ctx.fillStyle = labelColor
      ctx.font = `${isHighlighted || isSelected ? 600 : 400} ${r < 18 ? 9 : 10}px Inter,sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const label = n.label || n.id
      ctx.fillText(label.length > 12 ? label.slice(0, 12) + '…' : label, p.x, p.y)
    }

  }, [data, size, transform, selectedNode, searchTerm, isDark])

  useEffect(() => {
    drawGraph()
  }, [drawGraph])

  const nodeAt = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    const t = transform()
    const x = (e.clientX - rect.left - t.x) / t.scale
    const y = (e.clientY - rect.top - t.y) / t.scale
    return data?.nodes.find(n => {
      const p = positions.current[n.id]
      return p && Math.hypot(x - p.x, y - p.y) < (n.highlight ? 20 : 14) + 4
    })
  }

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const node = nodeAt(e)
    if (node) setSelectedNode(node)
    drag.current = { node: node?.id, x: e.clientX, y: e.clientY }
  }

  const onPointerMove = (e) => {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x
    const dy = e.clientY - drag.current.y
    drag.current.x = e.clientX
    drag.current.y = e.clientY
    if (drag.current.node) {
      const p = positions.current[drag.current.node]
      const { scale } = transform()
      p.x += dx / scale
      p.y += dy / scale
      drawGraph()
    } else {
      setView(v => ({ ...v, x: v.x + dx, y: v.y + dy }))
    }
  }

  const stopDrag = () => { drag.current = null }
  const zoomBy = (step) => setView(v => ({ ...v, zoom: Math.max(0.3, Math.min(4, v.zoom + step)) }))

  return (
    <div className="space-y-4">
      <PageHeader
        title="Skill Knowledge Graph"
        subtitle={data ? `${data.nodes.length} skills · ${data.edges.length} relationships` : 'Interactive skill relationship explorer'}
        back={analysisId ? `/analysis/${analysisId}` : undefined}
      >
        <button type="button" onClick={() => zoomBy(0.2)} aria-label="Zoom in" className="btn-secondary btn-icon"><ZoomIn size={16} /></button>
        <button type="button" onClick={() => zoomBy(-0.2)} aria-label="Zoom out" className="btn-secondary btn-icon"><ZoomOut size={16} /></button>
        <button type="button" onClick={() => setView({ zoom: 1, x: 0, y: 0 })} aria-label="Reset view" className="btn-secondary btn-icon"><RefreshCw size={16} /></button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-64">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input className="input !pl-9" placeholder="Search skill…" aria-label="Search skill" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
        {selectedNode && (
          <span className="badge tone-blue !text-sm py-1">
            {selectedNode.label || selectedNode.id}
            <button type="button" onClick={() => setSelectedNode(null)} aria-label="Clear selection"><X size={13} /></button>
          </span>
        )}
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="card overflow-hidden relative h-[420px] md:h-[560px]">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 text-[var(--text-muted)]">
              <RefreshCw size={20} className="animate-spin" /> Loading graph…
            </div>
          )}
          <canvas
            ref={canvasRef}
            className="block w-full h-full cursor-grab active:cursor-grabbing touch-none"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={stopDrag}
            onPointerCancel={stopDrag}
          />
        </div>
      )}

      <div className="card p-4">
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)]">
          {RELATIONS.map(([key, label, color]) => (
            <span key={key} className="flex items-center gap-1.5">
              <span className="w-5 h-1 rounded-full" style={{ background: color }} /> {label}
            </span>
          ))}
        </div>
        <p className="text-xs text-[var(--text-muted)] mt-3">
          {analysisId && 'Green nodes are candidate or job skills. '}
          Drag to move, scroll or use the buttons to zoom, click a node to inspect it.
        </p>
      </div>
    </div>
  )
}
