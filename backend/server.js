require('dotenv').config()
const express = require('express')
const cors = require('cors')

const tasksRouter = require('./routes/tasks')
const habitsRouter = require('./routes/habits')
const geminiRouter = require('./routes/gemini')

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}))
app.use(express.json())

// health check
app.get('/', (req, res) => res.json({ status: 'DeadlineZero backend running' }))

// routes
app.use('/api/tasks', tasksRouter)
app.use('/api/habits', habitsRouter)
app.use('/api/gemini', geminiRouter)

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
