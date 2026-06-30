import { Outlet, NavLink } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const links = [
  { to: '/', label: 'Dashboard', icon: '🏠' },
  { to: '/tasks', label: 'Tasks', icon: '✅' },
  { to: '/habits', label: 'Habits', icon: '🔥' },
  { to: '/analytics', label: 'Analytics', icon: '📊' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const initials = (user?.displayName || user?.email || 'U')
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 bg-white border-r border-gray-100 flex flex-col py-6 px-4 fixed h-full z-10">
        <div className="flex items-center gap-2 mb-8 px-2">
          <span className="text-lg">⚡</span>
          <span className="font-bold text-gray-900 text-sm">DeadlineZero</span>
        </div>

        <nav className="flex-1 space-y-1">
          {links.map(l => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                  isActive ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-500 hover:bg-gray-50'
                }`
              }
            >
              <span>{l.icon}</span>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-gray-100 pt-4">
          <div className="flex items-center gap-2 px-2 mb-3">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="w-7 h-7 rounded-full object-cover" />
            ) : (
              <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-semibold flex items-center justify-center">
                {initials}
              </div>
            )}
            <span className="text-xs text-gray-600 truncate">{user?.displayName?.split(' ')[0] || user?.email}</span>
          </div>
          <button onClick={logout} className="text-xs text-gray-400 hover:text-gray-600 px-2">
            Sign out
          </button>
        </div>
      </aside>

      <main className="ml-56 flex-1 p-8 min-h-screen">
        <Outlet />
      </main>
    </div>
  )
}
