import { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { fetchHabits, createHabit, checkinHabit, deleteHabit } from '../services/api'

export default function Habits() {
  const { user } = useAuth()
  const [habits, setHabits] = useState([])
  const [newTitle, setNewTitle] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) load()
  }, [user])

  async function load() {
    const data = await fetchHabits()
    setHabits(data)
  }

  async function add(e) {
    e.preventDefault()
    if (!newTitle.trim()) return
    setSaving(true)
    try {
      await createHabit(newTitle.trim())
      setNewTitle('')
      await load()
    } finally {
      setSaving(false)
    }
  }

  async function checkin(h) {
    const today = new Date().toISOString().split('T')[0]
    if (h.lastChecked === today) return
    await checkinHabit(h.id, h.streak || 0)
    await load()
  }

  async function remove(id) {
    await deleteHabit(id)
    setHabits(p => p.filter(h => h.id !== id))
  }

  function streakIcon(n) {
    if (n >= 30) return '🏆'
    if (n >= 14) return '🔥'
    if (n >= 7) return '⚡'
    if (n >= 3) return '✨'
    return '🌱'
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Habits</h1>
      <p className="text-sm text-gray-400 mb-6">Check in daily to keep your streak alive.</p>

      <form onSubmit={add} className="card flex gap-3 mb-6">
        <input
          value={newTitle}
          onChange={e => setNewTitle(e.target.value)}
          placeholder="New habit (e.g. read 20 pages, 30 min deep work...)"
          className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <button type="submit" disabled={saving} className="btn-primary">Add</button>
      </form>

      {habits.length === 0
        ? <div className="card text-center py-12 text-gray-400">
            <p className="text-3xl mb-2">🌱</p>
            <p className="text-sm">No habits yet. Start with one small one.</p>
          </div>
        : <div className="grid grid-cols-2 gap-4">
            {habits.map(h => {
              const today = new Date().toISOString().split('T')[0]
              const done = h.lastChecked === today
              return (
                <div key={h.id} className={`card flex items-center gap-4 ${done ? 'border-green-200 bg-green-50' : ''}`}>
                  <button
                    onClick={() => checkin(h)}
                    disabled={done}
                    className={`w-10 h-10 rounded-full text-sm font-bold flex-shrink-0 transition-all ${
                      done ? 'bg-green-200 text-green-700 cursor-default' : 'bg-indigo-100 text-indigo-600 hover:bg-indigo-600 hover:text-white'
                    }`}
                  >
                    {done ? '✓' : '○'}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800">{h.title}</p>
                    <p className="text-xs text-gray-400">{streakIcon(h.streak || 0)} {h.streak || 0} day streak</p>
                  </div>
                  <button onClick={() => remove(h.id)} className="text-gray-300 hover:text-red-400 text-xs">✕</button>
                </div>
              )
            })}
          </div>
      }
    </div>
  )
}
