import { useNavigate } from 'react-router-dom'

const features = [
  { title: 'Jobs Management', points: ['Create, edit, archive jobs', 'Search, filter, reorder with drag-and-drop', 'Deep linking to job detail'] },
  { title: 'Candidates Pipeline', points: ['1000+ virtualized list', 'Kanban drag-and-drop stages', 'Profiles with timeline & notes @mentions'] },
  { title: 'Assessments Builder', points: ['Sections & multiple question types', 'Conditional visibility', 'Live preview & local persistence'] },
  { title: 'Offline Persistence', points: ['IndexedDB (Dexie) backed mock API', 'Latency + error simulation', 'State restores on refresh'] },
]

export default function Landing() {
  const navigate = useNavigate()
  return (
    <div className="relative overflow-hidden">
      <div className="mx-auto max-w-7xl py-12 md:py-16 px-4 sm:px-6 text-center">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">TalentFlow</h1>
        <p className="mt-4 text-base md:text-lg text-gray-600 max-w-2xl mx-auto">A lightweight hiring platform demo showcasing jobs, candidates pipeline, and assessment workflows — fully offline-capable with a simulated REST backend.</p>
        <div className="mt-8 flex justify-center">
          <button onClick={() => navigate('/jobs')} className="px-8 py-3 rounded-md bg-blue-600 text-white shadow hover:bg-blue-700 transition">Get Started</button>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 pb-12 md:pb-16">
        {features.map(f => (
          <div key={f.title} className="bg-white/70 backdrop-blur border border-gray-200 rounded-lg p-5 shadow-sm hover:shadow transition text-left">
            <h3 className="font-semibold text-gray-800 mb-2 text-sm tracking-wide uppercase">{f.title}</h3>
            <ul className="space-y-1 text-sm text-gray-600 list-disc pl-4">
              {f.points.map(p => <li key={p}>{p}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 grid gap-6 sm:grid-cols-2 md:grid-cols-3 text-left">
          <Value stat="25" label="Seeded Jobs" />
          <Value stat="1000+" label="Candidates" />
          <Value stat="3" label="Assessments" />
        </div>
      </div>
    </div>
  )
}

function Value({ stat, label }: { stat: string; label: string }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm flex flex-col items-center">
      <div className="text-3xl font-bold text-indigo-600">{stat}</div>
      <div className="mt-1 text-sm tracking-wide uppercase text-gray-500">{label}</div>
    </div>
  )
}
