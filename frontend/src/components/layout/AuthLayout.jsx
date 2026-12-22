import { Outlet } from 'react-router-dom'
import { Brand, ThemeToggle } from '../ui/common'

export default function AuthLayout() {
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="px-4 sm:px-6 h-16 flex items-center justify-between">
        <Brand />
        <ThemeToggle />
      </header>
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <Outlet />
      </div>
      <footer className="p-6 text-center text-xs text-[var(--text-muted)]">ResumeIQ · Academic Project</footer>
    </div>
  )
}
