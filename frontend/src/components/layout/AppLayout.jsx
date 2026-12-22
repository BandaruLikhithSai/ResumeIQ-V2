import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Sidebar from './Sidebar'
import { Loading } from '../ui/common'

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => setMenuOpen(false), [pathname])

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      <Navbar onMenu={() => setMenuOpen(open => !open)} menuOpen={menuOpen} />
      <div className="relative flex flex-1 min-h-0">
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
        {/* key resets scroll position between pages */}
        <main key={pathname} className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto">
            <Suspense fallback={<Loading />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  )
}
