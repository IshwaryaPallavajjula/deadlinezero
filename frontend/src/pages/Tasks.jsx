import { useState } from 'react'
import { useTasks } from '../hooks/useTasks'
import { addToCalendar } from '../services/calendar'
import TaskCard from '../components/TaskCard'
import AddTaskModal from '../components/AddTaskModal'

export default function Tasks() {
  const { tasks, loading, aiWorking, addTask, completeTask, deleteTask, missTask, prioritize } = useTasks()
  const [showAdd, setShowAdd] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [calMsg, setCalMsg] = useState('')

  const filtered = tasks.filter(t => {
    const s = statusFilter === 'all' || t.status === statusFilter
    const p = priorityFilter === 'all' || t.priority === priorityFilter
    return s && p
  })

  async function handleCalendar(task) {
    try {
      await addToCalendar(task)
      setCalMsg('Added to Google Calendar ✓')
    } catch {
      setCalMsg('Connect Google Calendar first.')
    }
    setTimeout(() => setCalMsg(''), 3000)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
        <div className="flex gap-2">
          <button
            onClick={prioritize}
            disabled={aiWorking}
            className="btn-ghost border border-gray-200 text-indigo-600 text-sm"
          >
            {aiWorking ? '🤖 Ranking...' : '🤖 AI Prioritize'}
          </button>
          <button onClick={() => setShowAdd(true)} className="btn-primary">+ Add task</button>
        </div>
      </div>

      {calMsg && (
        <div className="mb-4 bg-green-50 text-green-700 text-sm px-4 py-2.5 rounded-xl">{calMsg}</div>
      )}

      <div className="flex gap-3 mb-5 flex-wrap">
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1 text-xs">
          {['all','pending','done','missed'].map(f => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-3 py-1.5 rounded-lg font-medium capitalize transition-colors ${statusFilter === f ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500'}`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1 text-xs">
          {['all','critical','high','medium','low'].map(p => (
            <button
              key={p}
              onClick={() => setPriorityFilter(p)}
              className={`px-3 py-1.5 rounded-lg font-medium capitalize transition-colors ${priorityFilter === p ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500'}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {loading
        ? <p className="text-sm text-gray-400">Loading...</p>
        : filtered.length === 0
          ? <div className="card text-center py-12 text-gray-400"><p className="text-3xl mb-2">📭</p><p className="text-sm">No tasks here.</p></div>
          : <div className="space-y-3">
              {filtered.map(t => (
                <TaskCard
                  key={t.id}
                  task={t}
                  onComplete={completeTask}
                  onDelete={deleteTask}
                  onMiss={missTask}
                  onCalendar={handleCalendar}
                />
              ))}
            </div>
      }

      {showAdd && <AddTaskModal onAdd={addTask} onClose={() => setShowAdd(false)} />}
    </div>
  )
}
