import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { useTasks } from '../hooks/useTasks'
import { format, subDays } from 'date-fns'

export default function Analytics() {
  const { tasks, stats } = useTasks()

  const weekly = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const day = subDays(new Date(), 6 - i)
      const label = format(day, 'EEE')
      const start = new Date(day); start.setHours(0,0,0,0)
      const end = new Date(day); end.setHours(23,59,59,999)

      const dayTasks = tasks.filter(t => {
        if (!t.createdAt?.seconds) return false
        const d = new Date(t.createdAt.seconds * 1000)
        return d >= start && d <= end
      })

      return {
        day: label,
        done: dayTasks.filter(t => t.status === 'done').length,
        missed: dayTasks.filter(t => t.status === 'missed').length,
      }
    })
  }, [tasks])

  const byCategory = useMemo(() => {
    const counts = {}
    tasks.forEach(t => {
      const c = t.category || 'general'
      counts[c] = (counts[c] || 0) + 1
    })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [tasks])

  const pieData = [
    { name: 'Done', value: stats.done, color: '#6366f1' },
    { name: 'Pending', value: stats.pending, color: '#fbbf24' },
    { name: 'Missed', value: stats.missed, color: '#f87171' },
  ].filter(d => d.value > 0)

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Analytics</h1>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card text-center">
          <div className="text-3xl font-bold text-indigo-600">{stats.completionRate}%</div>
          <div className="text-xs text-gray-400 mt-1">Completion rate</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-green-600">{stats.done}</div>
          <div className="text-xs text-gray-400 mt-1">Completed</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-red-400">{stats.missed}</div>
          <div className="text-xs text-gray-400 mt-1">Missed</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5 mb-5">
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Weekly activity</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weekly} barSize={10}>
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }} />
              <Bar dataKey="done" fill="#6366f1" radius={[4,4,0,0]} name="Done" />
              <Bar dataKey="missed" fill="#f87171" radius={[4,4,0,0]} name="Missed" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Status split</h2>
          {pieData.length > 0
            ? <>
                <ResponsiveContainer width="100%" height={150}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={68} paddingAngle={3} dataKey="value">
                      {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-4 mt-1">
                  {pieData.map(d => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs text-gray-500">
                      <div className="w-2 h-2 rounded-full" style={{ background: d.color }} />
                      {d.name}
                    </div>
                  ))}
                </div>
              </>
            : <div className="h-40 flex items-center justify-center text-gray-300 text-sm">No data yet</div>
          }
        </div>
      </div>

      {byCategory.length > 0 && (
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">By category</h2>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={byCategory} layout="vertical" barSize={14}>
              <XAxis type="number" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} width={65} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="value" fill="#8b5cf6" radius={[0,4,4,0]} name="Tasks" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
