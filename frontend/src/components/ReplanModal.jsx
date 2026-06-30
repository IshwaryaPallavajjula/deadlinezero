export default function ReplanModal({ data, missedTask, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-2xl">🤖</span>
          <div>
            <h2 className="font-semibold text-gray-900">AI Replanned Your Day</h2>
            <p className="text-xs text-gray-400">Missed: {missedTask?.title}</p>
          </div>
        </div>

        <div className="bg-indigo-50 rounded-xl px-4 py-3 mb-4">
          <p className="text-sm text-indigo-700">{data.message}</p>
        </div>

        {data.schedule?.length > 0 && (
          <div className="space-y-2 mb-5">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">Revised schedule</p>
            {data.schedule.map((item, i) => (
              <div key={i} className="flex gap-3 bg-gray-50 rounded-xl px-3 py-2.5">
                <span className="text-xs font-medium text-indigo-600 whitespace-nowrap mt-0.5 w-24 shrink-0">{item.slot}</span>
                <div>
                  <p className="text-sm font-medium text-gray-800">{item.task}</p>
                  {item.note && <p className="text-xs text-gray-400">{item.note}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        <button onClick={onClose} className="btn-primary w-full">Got it, let's go ⚡</button>
      </div>
    </div>
  )
}
