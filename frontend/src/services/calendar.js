// google calendar runs client-side using OAuth token from google sign-in
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const CAL_KEY = import.meta.env.VITE_GOOGLE_CALENDAR_API_KEY

let tokenClient = null
let accessToken = null

export function initCalendar() {
  return new Promise((resolve) => {
    if (window.google) return resolve()
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.onload = () => {
      tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: 'https://www.googleapis.com/auth/calendar',
        callback: (r) => { accessToken = r.access_token }
      })
      resolve()
    }
    document.head.appendChild(s)
  })
}

export function requestAccess() {
  return new Promise((resolve) => {
    if (!tokenClient) return resolve(null)
    tokenClient.callback = (r) => {
      accessToken = r.access_token
      resolve(accessToken)
    }
    tokenClient.requestAccessToken()
  })
}

export async function getFreeSlots() {
  if (!accessToken) return []

  const now = new Date()
  const end = new Date()
  end.setHours(23, 59, 0)

  const res = await fetch('https://www.googleapis.com/calendar/v3/freeBusy?key=' + CAL_KEY, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      timeMin: now.toISOString(),
      timeMax: end.toISOString(),
      items: [{ id: 'primary' }]
    })
  })

  const data = await res.json()
  const busy = data.calendars?.primary?.busy || []

  const slots = []
  let cur = new Date(now)
  cur.setMinutes(0, 0, 0)
  if (cur < now) cur.setHours(cur.getHours() + 1)

  for (const b of busy) {
    const bs = new Date(b.start)
    const be = new Date(b.end)
    if (cur < bs && (bs - cur) >= 30 * 60000) {
      slots.push(`${fmt(cur)} - ${fmt(bs)}`)
    }
    if (be > cur) cur = be
  }

  if (cur < end) slots.push(`${fmt(cur)} - ${fmt(end)}`)

  return slots.slice(0, 4)
}

export async function addToCalendar(task) {
  if (!accessToken) return null

  const start = new Date(task.scheduledAt || Date.now())
  const end = new Date(start.getTime() + 60 * 60000)

  const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      summary: task.title,
      description: `Category: ${task.category || 'general'} | Added via DeadlineZero`,
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() }
    })
  })
  return await res.json()
}

function fmt(d) {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
