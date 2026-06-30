import axios from 'axios'
import { auth } from './firebase'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// get the current user's firebase token and attach to every request
async function getHeaders() {
  const token = await auth.currentUser?.getIdToken?.()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// ── Tasks ─────────────────────────────────────────────────

export async function fetchTasks() {
  const h = await getHeaders()
  const res = await axios.get(`${BASE}/api/tasks`, { headers: h })
  return res.data.tasks
}

export async function createTask(task) {
  const h = await getHeaders()
  const res = await axios.post(`${BASE}/api/tasks`, task, { headers: h })
  return res.data.id
}

export async function patchTask(id, updates) {
  const h = await getHeaders()
  await axios.patch(`${BASE}/api/tasks/${id}`, updates, { headers: h })
}

export async function removeTask(id) {
  const h = await getHeaders()
  await axios.delete(`${BASE}/api/tasks/${id}`, { headers: h })
}

export async function doneTask(id) {
  const h = await getHeaders()
  await axios.patch(`${BASE}/api/tasks/${id}/done`, {}, { headers: h })
}

export async function missedTask(id) {
  const h = await getHeaders()
  await axios.patch(`${BASE}/api/tasks/${id}/missed`, {}, { headers: h })
}

// ── Habits ────────────────────────────────────────────────

export async function fetchHabits() {
  const h = await getHeaders()
  const res = await axios.get(`${BASE}/api/habits`, { headers: h })
  return res.data.habits
}

export async function createHabit(title) {
  const h = await getHeaders()
  const res = await axios.post(`${BASE}/api/habits`, { title }, { headers: h })
  return res.data.id
}

export async function checkinHabit(id, streak) {
  const h = await getHeaders()
  await axios.post(`${BASE}/api/habits/${id}/checkin`, { streak }, { headers: h })
}

export async function deleteHabit(id) {
  const h = await getHeaders()
  await axios.delete(`${BASE}/api/habits/${id}`, { headers: h })
}

// ── Gemini AI ─────────────────────────────────────────────

export async function aiPrioritize(tasks) {
  const h = await getHeaders()
  const res = await axios.post(`${BASE}/api/gemini/prioritize`, { tasks }, { headers: h })
  return res.data.tasks
}

export async function getMorningBrief(tasks, name) {
  const h = await getHeaders()
  const res = await axios.post(`${BASE}/api/gemini/brief`, { tasks, name }, { headers: h })
  return res.data.brief
}

export async function getDailyTip(rate, missed) {
  const h = await getHeaders()
  const res = await axios.post(`${BASE}/api/gemini/tip`, { rate, missed }, { headers: h })
  return res.data.tip
}

export async function replanDay(tasks, missedTask, freeSlots) {
  const h = await getHeaders()
  const res = await axios.post(`${BASE}/api/gemini/replan`, { tasks, missedTask, freeSlots }, { headers: h })
  return res.data
}

export async function chatWithAI(message, tasks) {
  const h = await getHeaders()
  const res = await axios.post(`${BASE}/api/gemini/chat`, { message, tasks }, { headers: h })
  return res.data.reply
}
