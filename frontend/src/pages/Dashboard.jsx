import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useTasks } from '../hooks/useTasks'
import { getMorningBrief, getDailyTip, chatWithAI, replanDay } from '../services/api'
import { getFreeSlots } from '../services/calendar'
import ReplanModal from '../components/ReplanModal'

export default function Dashboard() {
  const { user } = useAuth()
  const { tasks, stats, missTask } = useTasks()
  const [brief, setBrief] = useState('')
  const [briefLoading, setBriefLoading] = useState(false)
  const [tip, setTip] = useState('')
  const [msgs, setMsgs] = useState([])
  const [input, setInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [replan, setReplan] = useState(null)
  const [replanTask, setReplanTask] = useState(null)
  const bottomRef = useRef(null)

  const name = user?.displayName?.split(' ')[0] || 'there'
  const hr = new Date().getHours()
  const greeting = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'

  useEffect(() => {
    if (tasks.length && !brief) {
      loadBrief()
      getDailyTip(stats.completionRate, stats.missed).then(setTip).catch(() => {})
    }
  }, [tasks.length])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs])

  async function loadBrief() {
    setBriefLoading(true)
    try {
      const b = await getMorningBrief(tasks, name)
      setBrief(b)
    } finally {
      setBriefLoading(false)
    }
  }

  async function sendMsg(e) {
    e.preventDefault()
    if (!input.trim() || chatLoading) return
    const txt = input.trim()
    setInput('')
    setMsgs(p => [...p, { from: 'me', txt }])
    setChatLoading(true)
    try {
      const reply = await chatWithAI(txt, tasks)
      setMsgs(p => [...p, { from: 'ai', txt: reply }])
    } finally {
      setChatLoading(false)
    }
  }

  // this triggers the agentic replan flow
  async function handleMissed(task) {
    setReplanTask(task)
    await missTask(task.id)
    const slots = await getFreeSlots().catch(() => [])
    const fallback = ['3:00 PM - 4:30 PM', '6:00 PM - 8:00 PM']
    const plan = await replanDay(tasks, task, slots.length ? slots : fallback)
    setReplan(plan)
  }

  const critical = tasks.filter(t => t.priority === 'critical' && t.status === 'pending')
  const pending = tasks.filter(t => t.status === 'pending').slice(0, 5)

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">{greeting}, {name} 👋</h1>
      <p className="text-sm text-gray-400 mb-6">
        {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
      </p>

      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total', val: stats.total, color: 'text-gray-900' },
          { label: 'Done', val: stats.done, color: 'text-green-600' },
          { label: 'Pending', val: stats.pending, color: 'text-indigo-600' },
          { label: 'Rate', val: `${stats.completionRate}%`, color: stats.completionRate >= 70 ? 'text-green-600' : 'text-orange-400' },
        ].map(s => (
          <div key={s.label} className="card text-center">
            <div className={`text-2xl font-bold ${s.color}`}>{s.val}</div>
            <div className="text-xs text-gray-400 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 space-y-5">
          <div className="card">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-semibold text-gray-800">☀️ Morning brief</h2>
              <button onClick={loadBrief} className="btn-ghost text-xs">Refresh</button>
            </div>
            {briefLoading
              ? <p className="text-sm text-gray-400 animate-pulse">Gemini is writing your brief...</p>
              : <p className="text-sm text-gray-600 leading-relaxed">{brief || 'Hit refresh to generate your brief.'}</p>
            }
            {tip && (
              <div className="mt-3 bg-indigo-50 rounded-xl px-4 py-3">
                <p className="text-xs text-indigo-500 font-medium mb-0.5">💡 AI tip</p>
                <p className="text-sm text-indigo-700">{tip}</p>
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="font-semibold text-gray-800 mb-3">🤖 Ask your AI</h2>
            <div className="max-h-44 overflow-y-auto space-y-2 mb-3">
              {!msgs.length && (
                <p className="text-sm text-gray-400">Try: "What should I focus on first?" or "I have 1 hour, help me plan"</p>
              )}
              {msgs.map((m, i) => (
                <div key={i} className={`text-sm px-3 py-2 rounded-xl ${
                  m.from === 'me' ? 'bg-indigo-50 text-indigo-800 ml-10' : 'bg-gray-50 text-gray-700 mr-10'
                }`}>
                  {m.txt}
                </div>
              ))}
              {chatLoading && <div className="text-sm text-gray-400 animate-pulse bg-gray-50 px-3 py-2 rounded-xl mr-10">Thinking...</div>}
              <div ref={bottomRef} />
            </div>
            <form onSubmit={sendMsg} className="flex gap-2">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Ask anything about your tasks..."
                className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <button type="submit" className="btn-primary px-4">↑</button>
            </form>
          </div>
        </div>

        <div className="space-y-4">
          {critical.length > 0 && (
            <div className="card">
              <h2 className="font-semibold text-red-600 mb-3 text-sm">🚨 Critical now</h2>
              {critical.slice(0,3).map(t => (
                <div key={t.id} className="bg-red-50 rounded-xl px-3 py-2 mb-2">
                  <p className="text-sm font-medium text-red-800">{t.title}</p>
                  {t.deadline && <p className="text-xs text-red-400 mt-0.5">Due {t.deadline}</p>}
                </div>
              ))}
            </div>
          )}

          <div className="card">
            <h2 className="font-semibold text-gray-800 mb-3 text-sm">📋 Pending</h2>
            {!pending.length && <p className="text-sm text-gray-400">Nothing pending. Add tasks!</p>}
            {pending.map(t => (
              <div key={t.id} className="flex justify-between items-start gap-2 mb-2">
                <div className="min-w-0">
                  <p className="text-sm text-gray-700 truncate">{t.title}</p>
                  {t.deadline && <p className="text-xs text-gray-400">{t.deadline}</p>}
                </div>
                <button
                  onClick={() => handleMissed(t)}
                  className="text-xs text-red-400 hover:text-red-600 shrink-0"
                >
                  Missed?
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {replan && (
        <ReplanModal
          data={replan}
          missedTask={replanTask}
          onClose={() => { setReplan(null); setReplanTask(null) }}
        />
      )}
    </div>
  )
}
