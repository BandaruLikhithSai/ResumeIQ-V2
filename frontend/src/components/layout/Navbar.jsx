import { Link, useNavigate } from 'react-router-dom'
import { LogOut, User, ChevronDown, Menu, X } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import useAuthStore from '../../store/authStore'
import { Brand, ThemeToggle } from '../ui/common'

export default function Navbar({ onMenu, menuOpen }) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => {
      if (e.key === 'Escape' || (e.type === 'mousedown' && !ref.current?.contains(e.target))) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <header className="h-16 shrink-0 bg-[var(--card)] border-b border-[var(--border)] flex items-center gap-2 px-3 sm:px-5 z-40">
      <button type="button" onClick={onMenu} aria-label="Menu" aria-expanded={menuOpen} className="btn-ghost btn-icon lg:hidden">
        {menuOpen ? <X size={18} /> : <Menu size={18} />}
      </button>
      <Brand to={user?.role === 'recruiter' ? '/recruiter' : '/candidate'} />
      <div className="flex-1" />
      <ThemeToggle />

      {user && (
        <div className="relative" ref={ref}>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Account menu" className="btn-ghost px-2">
            <span className="w-8 h-8 rounded-full bg-[var(--accent-subtle)] text-[var(--accent)] flex items-center justify-center text-xs font-bold">
              {user.full_name?.charAt(0).toUpperCase()}
            </span>
            <span className="hidden sm:block max-w-40 truncate text-[var(--text-primary)]">{user.full_name}</span>
            <ChevronDown size={14} />
          </button>

          {open && (
            <div className="card absolute right-0 top-12 w-56 py-1 z-50 !shadow-[var(--shadow-md)]">
              <p className="px-4 py-2 text-xs text-[var(--text-muted)] capitalize border-b border-[var(--border)]">{user.role} account</p>
              <Link to="/settings" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-[var(--surface-secondary)]">
                <User size={14} /> Profile &amp; Settings
              </Link>
              <button type="button" onClick={handleLogout} className="flex items-center gap-2 w-full px-4 py-2 text-sm text-left text-red-600 dark:text-red-400 hover:bg-[var(--surface-secondary)]">
                <LogOut size={14} /> Sign out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
