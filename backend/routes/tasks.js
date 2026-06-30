const express = require('express')
const router = express.Router()
const { db, admin } = require('../firebase')
const verifyToken = require('../middleware')

// GET /api/tasks - get all tasks for logged in user
router.get('/', verifyToken, async (req, res) => {
  try {
    const snap = await db.collection('tasks')
      .where('userId', '==', req.user.uid)
      .get()
    const tasks = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || 0
        const bTime = b.createdAt?.toMillis?.() || 0
        return bTime - aTime
      })
    res.json({ tasks })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// POST /api/tasks - create new task
router.post('/', verifyToken, async (req, res) => {
  const { title, deadline, category, notes } = req.body
  if (!title) return res.status(400).json({ error: 'Title is required' })

  try {
    const ref = await db.collection('tasks').add({
      title,
      deadline: deadline || null,
      category: category || 'general',
      notes: notes || '',
      userId: req.user.uid,
      status: 'pending',
      priority: 'medium',
      score: 50,
      reason: '',
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    })
    res.json({ id: ref.id })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// PATCH /api/tasks/:id - update task fields
router.patch('/:id', verifyToken, async (req, res) => {
  const { id } = req.params
  try {
    // make sure this task belongs to the user before updating
    const doc = await db.collection('tasks').doc(id).get()
    if (!doc.exists || doc.data().userId !== req.user.uid) {
      return res.status(403).json({ error: 'Not allowed' })
    }
    await db.collection('tasks').doc(id).update({
      ...req.body,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    })
    res.json({ success: true })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// DELETE /api/tasks/:id
router.delete('/:id', verifyToken, async (req, res) => {
  const { id } = req.params
  try {
    const doc = await db.collection('tasks').doc(id).get()
    if (!doc.exists || doc.data().userId !== req.user.uid) {
      return res.status(403).json({ error: 'Not allowed' })
    }
    await db.collection('tasks').doc(id).delete()
    res.json({ success: true })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// PATCH /api/tasks/:id/done
router.patch('/:id/done', verifyToken, async (req, res) => {
  try {
    const doc = await db.collection('tasks').doc(req.params.id).get()
    if (!doc.exists || doc.data().userId !== req.user.uid) {
      return res.status(403).json({ error: 'Not allowed' })
    }

    await db.collection('tasks').doc(req.params.id).update({
      status: 'done',
      doneAt: admin.firestore.FieldValue.serverTimestamp()
    })
    res.json({ success: true })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// PATCH /api/tasks/:id/missed
router.patch('/:id/missed', verifyToken, async (req, res) => {
  try {
    const doc = await db.collection('tasks').doc(req.params.id).get()
    if (!doc.exists || doc.data().userId !== req.user.uid) {
      return res.status(403).json({ error: 'Not allowed' })
    }

    await db.collection('tasks').doc(req.params.id).update({
      status: 'missed',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    })
    res.json({ success: true })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

module.exports = router
