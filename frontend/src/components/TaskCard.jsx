const P_STYLES = {
  critical: 'bg-red-100 text-red-700',
  high: 'bg-orange-100 text-orange-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-green-100 text-green-700',
}

export default function TaskCard({ task, onComplete, onDelete, onMiss, onCalendar }) {
  const done = task.status === 'done'
  const missed = task.status === 'missed'

  return (
    <div className={`card flex items-start gap-3 ${done || missed ? 'opacity-60' : ''}`}>
      <button
        onClick={() => !done && !missed && onComplete(task.id)}
        className={`mt-0.5 w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center transition-colors ${
          done ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-gray-300 hover:border-indigo-400'
        }`}
      >
        {done && <span className="text-[10px]">✓</span>}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-sm font-medium text-gray-800 ${done ? 'line-through text-gray-400' : ''}`}>
            {task.title}
          </span>
          {task.priority && !done && !missed && (
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${P_STYLES[task.priority] || P_STYLES.medium}`}>
              {task.priority}
            </span>
          )}
          {missed && <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-500">missed</span>}
        </div>
        {task.reason && <p className="text-xs text-gray-400 mt-0.5 italic">AI: {task.reason}</p>}
        <div className="flex gap-3 mt-1">
          {task.deadline && <span className="text-xs text-gray-400">📅 {task.deadline}</span>}
          {task.category && <span className="text-xs text-gray-400">🏷 {task.category}</span>}
        </div>
      </div>

      {!done && !missed && (
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => onCalendar(task)} className="text-xs text-gray-400 hover:text-indigo-500 px-2 py-1 rounded-lg hover:bg-indigo-50" title="Add to Calendar">📅</button>
          <button onClick={() => onMiss(task.id)} className="text-xs text-gray-400 hover:text-red-500 px-2 py-1 rounded-lg hover:bg-red-50">Miss</button>
          <button onClick={() => onDelete(task.id)} className="text-xs text-gray-400 hover:text-red-500 px-2 py-1 rounded-lg hover:bg-red-50">✕</button>
        </div>
      )}
    </div>
  )
}
