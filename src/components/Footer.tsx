export default function Footer() {
  return (
    <footer className="mt-auto border-t bg-white/70 backdrop-blur text-sm text-gray-600">
      <div className="mx-auto max-w-6xl px-4 py-4 flex flex-col md:flex-row gap-2 md:items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-800">TalentFlow</span>
          <span className="hidden md:inline" aria-hidden>•</span>
          <span className="">Demo environment (Mirage + IndexedDB)</span>
        </div>
        <div className="flex gap-4">
          <a className="hover:underline" href="https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API" target="_blank" rel="noreferrer">IndexedDB</a>
          <a className="hover:underline" href="https://miragejs.com" target="_blank" rel="noreferrer">MirageJS</a>
          <a className="hover:underline" href="https://react.dev" target="_blank" rel="noreferrer">React</a>
        </div>
        <div className="text-xs text-gray-500">© {new Date().getFullYear()} TalentFlow Demo</div>
      </div>
    </footer>
  )
}
