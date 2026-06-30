import { useState, useEffect, useCallback } from 'react'
import { fetchTasks, createTask, patchTask, removeTask, doneTask, missedTask, aiPrioritize } from '../services/api'
import { useAuth } from './useAuth'

const TASKS_CHANGED_EVENT = 'deadlinezero:tasks-changed'

export function useTasks() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(false)
  const [aiWorking, setAiWorking] = useState(false)

  const load = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const data = await fetchTasks()
      setTasks(data)
    } catch(e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    function handleTasksChanged() {
      load()
    }

    window.addEventListener(TASKS_CHANGED_EVENT, handleTasksChanged)
    return () => window.removeEventListener(TASKS_CHANGED_EVENT, handleTasksChanged)
  }, [load])

  function notifyTasksChanged() {
    window.dispatchEvent(new Event(TASKS_CHANGED_EVENT))
  }

  async function addTask(task) {
    const id = await createTask(task)
    setTasks(p => [{ id, ...task, status: 'pending', priority: 'medium', score: 50, reason: '' }, ...p])
    notifyTasksChanged()
  }

  async function editTask(id, updates) {
    await patchTask(id, updates)
    setTasks(p => p.map(t => t.id === id ? { ...t, ...updates } : t))
    notifyTasksChanged()
  }

  async function deleteTask(id) {
    await removeTask(id)
    setTasks(p => p.filter(t => t.id !== id))
    notifyTasksChanged()
  }

  async function completeTask(id) {
    await doneTask(id)
    setTasks(p => p.map(t => t.id === id ? { ...t, status: 'done' } : t))
    notifyTasksChanged()
  }

  async function missTask(id) {
    await missedTask(id)
    setTasks(p => p.map(t => t.id === id ? { ...t, status: 'missed' } : t))
    notifyTasksChanged()
  }

  async function prioritize() {
    const pending = tasks.filter(t => t.status === 'pending')
    if (!pending.length) return
    setAiWorking(true)
    try {
      const ranked = await aiPrioritize(pending)
      for (const t of ranked) {
        await patchTask(t.id, { priority: t.priority, score: t.score, reason: t.reason })
      }
      await load()
      notifyTasksChanged()
    } finally {
      setAiWorking(false)
    }
  }

  const stats = {
    total: tasks.length,
    done: tasks.filter(t => t.status === 'done').length,
    missed: tasks.filter(t => t.status === 'missed').length,
    pending: tasks.filter(t => t.status === 'pending').length,
    completionRate: tasks.length
      ? Math.round(tasks.filter(t => t.status === 'done').length / tasks.length * 100)
      : 0
  }

  return { tasks, loading, aiWorking, stats, addTask, editTask, deleteTask, completeTask, missTask, prioritize, reload: load }
}
