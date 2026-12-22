import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Upload, GitBranch, History, Settings, Users, GitCompare,
} from 'lucide-react'
import clsx from 'clsx'
import useAuthStore from '../../store/authStore'

const SHARED_LINKS = [
  { to: '/graph', icon: GitBranch, label: 'Skill Graph' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

const LINKS = {
  candidate: [
    { to: '/candidate', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/candidate/upload', icon: Upload, label: 'New Analysis' },
    { to: '/candidate/history', icon: History, label: 'History' },
    ...SHARED_LINKS,
  ],
  recruiter: [
    { to: '/recruiter', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/recruiter/upload', icon: Upload, label: 'Upload Resumes' },
    { to: '/recruiter/candidates', icon: Users, label: 'Candidates' },
    { to: '/recruiter/compare', icon: GitCompare, label: 'Compare' },
    { to: '/recruiter/history', icon: History, label: 'History' },
    ...SHARED_LINKS,
  ],
}

export default function Sidebar({ open, onClose }) {
  const { user } = useAuthStore()
  const links = LINKS[user?.role] || LINKS.candidate

  return (
    <>
      {open && <div className="absolute inset-0 z-20 bg-slate-900/40 lg:hidden" onClick={onClose} />}
      <aside className={clsx(
        'w-60 shrink-0 bg-[var(--card)] border-r border-[var(--border)] flex-col z-30',
        'max-lg:absolute max-lg:inset-y-0 max-lg:left-0 lg:flex',
        open ? 'flex' : 'hidden'
      )}>
        <nav aria-label="Main" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {links.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 px-3 h-10 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-[var(--border)] text-xs text-[var(--text-muted)] text-center">ResumeIQ v1.0</div>
      </aside>
    </>
  )
}
