const express = require('express')
const router = express.Router()
const axios = require('axios')
const verifyToken = require('../middleware')

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent'

function extractGeminiText(data) {
  return data?.candidates?.[0]?.content?.parts
    ?.map(part => part?.text || '')
    .join('')
    .trim()
}

function buildLocalChatReply(message, tasks) {
  const query = (message || '').toLowerCase()
  const pending = Array.isArray(tasks) ? tasks.filter(task => task.status === 'pending') : []
  const critical = pending.filter(task => task.priority === 'critical' || task.priority === 'high')
  const topTask = critical[0] || pending[0]

  if (query.includes('first') || query.includes('start') || query.includes('focus')) {
    if (topTask) {
      return `Start with "${topTask.title}". ${topTask.deadline ? `It is due ${topTask.deadline}.` : 'It is currently your highest priority.'} Finish that before moving to the next item.`
    }
    return 'You do not have any pending tasks yet. Add one task to get started.'
  }

  if (query.includes('hour') || query.includes('time') || query.includes('plan') || query.includes('schedule')) {
    const items = pending.slice(0, 3).map(task => `"${task.title}"`).join(', ')
    if (items) {
      return `Use the next hour on ${items}. Work in one focused block, then check what is still pending.`
    }
    return 'Use the next hour to add your first task and set one clear deadline.'
  }

  if (query.includes('deadline') || query.includes('due')) {
    if (topTask?.deadline) {
      return `Your most urgent item is "${topTask.title}" and it is due ${topTask.deadline}.` 
    }
    return 'Nothing in your current list has a deadline yet. Add one to make prioritizing easier.'
  }

  if (pending.length) {
    return `You have ${pending.length} pending tasks. Start with "${topTask.title}" and keep the next step small.`
  }

  return 'You are all clear right now. Add a task if you want me to help plan the next step.'
}

// helper - calls gemini with a prompt
async function ask(prompt) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Missing Gemini API key')
  }

  const res = await axios.post(`${GEMINI_URL}?key=${process.env.GEMINI_API_KEY}`, {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
  })

  const text = extractGeminiText(res.data)
  if (!text) {
    throw new Error('Empty Gemini response')
  }

  return text
}

// POST /api/gemini/prioritize
// takes a list of tasks and returns them ranked by urgency
router.post('/prioritize', verifyToken, async (req, res) => {
  const { tasks } = req.body
  if (!tasks || !tasks.length) return res.json({ tasks: [] })

  const list = tasks.map((t, i) =>
    `${i+1}. "${t.title}" | due: ${t.deadline || 'no deadline'} | category: ${t.category || 'general'}`
  ).join('\n')

  const prompt = `Rank these tasks by urgency. Return ONLY a JSON array, nothing else.

Tasks:
${list}

Format: [{"index":1,"priority":"critical","score":90,"reason":"short reason"}]
Priority levels: critical, high, medium, low. Score 0-100.`

  try {
    const txt = await ask(prompt)
    const ranked = JSON.parse(txt.replace(/```json|```/g, '').trim())
    const result = tasks.map((t, i) => {
      const p = ranked.find(x => x.index === i + 1) || {}
      return { ...t, priority: p.priority || 'medium', score: p.score || 50, reason: p.reason || '' }
    }).sort((a, b) => b.score - a.score)
    res.json({ tasks: result })
  } catch(e) {
    console.error('prioritize error:', e.message)
    res.json({ tasks })
  }
})

// POST /api/gemini/brief
// generates the morning summary for the dashboard
router.post('/brief', verifyToken, async (req, res) => {
  const { tasks, name } = req.body
  const pending = tasks?.filter(t => t.status !== 'done') || []
  const critical = pending.filter(t => t.priority === 'critical').length

  const prompt = `Write a short morning brief for ${name || 'the user'}.
They have ${pending.length} pending tasks, ${critical} are critical.
Top tasks: ${pending.slice(0,4).map(t => `"${t.title}"`).join(', ')}
Under 70 words. Friendly tone. Start with "Good morning!". No bullet points.`

  try {
    const txt = await ask(prompt)
    res.json({ brief: txt })
  } catch(e) {
    res.status(500).json({ error: 'Gemini call failed' })
  }
})

// POST /api/gemini/tip
router.post('/tip', verifyToken, async (req, res) => {
  const { rate, missed } = req.body
  const prompt = `Give one short practical productivity tip (under 35 words) for someone with ${rate}% task completion who missed ${missed} deadlines. Be specific, no fluff.`

  try {
    const txt = await ask(prompt)
    res.json({ tip: txt })
  } catch(e) {
    res.status(500).json({ error: 'Gemini call failed' })
  }
})

// POST /api/gemini/replan
// the main agentic feature - replans your day after a missed task
router.post('/replan', verifyToken, async (req, res) => {
  const { tasks, missedTask, freeSlots } = req.body
  const remaining = tasks?.filter(t => t.status === 'pending' && t.id !== missedTask?.id) || []

  const prompt = `A task was just missed: "${missedTask?.title}".
Remaining tasks: ${remaining.slice(0,5).map(t => `"${t.title}"`).join(', ')}
Free time slots today: ${freeSlots?.join(', ') || '3pm-5pm, 7pm-9pm'}

Suggest a revised schedule. Return JSON only:
{"message":"short motivating message","schedule":[{"task":"name","slot":"time","note":"why this slot"}]}`

  try {
    const txt = await ask(prompt)
    const data = JSON.parse(txt.replace(/```json|```/g, '').trim())
    res.json(data)
  } catch(e) {
    res.json({ message: "Let's get back on track!", schedule: [] })
  }
})

// POST /api/gemini/chat
router.post('/chat', verifyToken, async (req, res) => {
  const { message, tasks } = req.body
  const ctx = tasks?.slice(0,6).map(t => `- ${t.title} (${t.priority}, ${t.status})`).join('\n') || 'No tasks yet.'

  const prompt = `You are DeadlineZero AI assistant.
User's current tasks:\n${ctx}\n
User: "${message}"
Reply in under 55 words. Be direct and helpful.`

  try {
    const txt = await ask(prompt)
    res.json({ reply: txt })
  } catch(e) {
    console.error('chat error:', e.response?.data || e.message)
    res.json({
      reply: buildLocalChatReply(message, tasks)
    })
  }
})

module.exports = router
