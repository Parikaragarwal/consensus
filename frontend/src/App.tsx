export default function App() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-8 text-center shadow-2xl">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-indigo-500/10 text-indigo-400 mb-4">
          <span className="text-xl font-bold">C</span>
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Consensus</h1>
        <p className="text-slate-400 text-sm mb-6">
          High-concurrency real-time polling engine. Frontend initialized and ready for development.
        </p>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          Ready for Design Review
        </div>
      </div>
    </div>
  )
}
