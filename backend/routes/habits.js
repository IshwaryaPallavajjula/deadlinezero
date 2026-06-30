const express = require('express')
const router = express.Router()
const { db, admin } = require('../firebase')
const verifyToken = require('../middleware')

// GET /api/habits
router.get('/', verifyToken, async (req, res) => {
  try {
    const snap = await db.collection('habits')
      .where('userId', '==', req.user.uid)
      .get()
    const habits = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    res.json({ habits })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// POST /api/habits
router.post('/', verifyToken, async (req, res) => {
  const { title } = req.body
  if (!title) return res.status(400).json({ error: 'Title required' })

  try {
    const ref = await db.collection('habits').add({
      title,
      userId: req.user.uid,
      streak: 0,
      lastChecked: null,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    })
    res.json({ id: ref.id })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// POST /api/habits/:id/checkin
router.post('/:id/checkin', verifyToken, async (req, res) => {
  const { streak } = req.body
  const today = new Date().toISOString().split('T')[0]

  try {
    await db.collection('habits').doc(req.params.id).update({
      lastChecked: today,
      streak: (streak || 0) + 1
    })
    res.json({ success: true })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// DELETE /api/habits/:id
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    await db.collection('habits').doc(req.params.id).delete()
    res.json({ success: true })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

module.exports = router
