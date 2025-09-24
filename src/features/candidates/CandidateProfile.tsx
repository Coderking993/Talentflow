import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

type Candidate = { id: string; name: string; email: string; stage: string }

export default function CandidateProfile() {
  const { id } = useParams()
  const { data: list } = useQuery<{ data: Candidate[] }>({
    queryKey: ['candidates', 'all'],
    queryFn: async () => fetch('/candidates?page=1&pageSize=2000').then(r => r.json())
  })
  const cand = list?.data.find(c => c.id === id)
  const { data: timeline } = useQuery<{ data: Array<{ id: string; at: number; action: string }> }>({
    queryKey: ['timeline', id],
    queryFn: async () => fetch(`/candidates/${id}/timeline`).then(r => r.json()),
    enabled: !!id,
  })
  if (!cand) return <div>Loading…</div>
  return (
    <div className="space-y-4">
      <div className="bg-white rounded shadow p-4">
        <div className="text-lg font-semibold">{cand.name}</div>
        <div className="text-gray-600">{cand.email}</div>
        <div className="text-sm">Stage: <span className="px-2 py-0.5 text-xs bg-gray-100 rounded">{cand.stage}</span></div>
      </div>
      <div className="bg-white rounded shadow p-4">
        <div className="font-semibold mb-2">Timeline</div>
        <ul className="space-y-2">
          {timeline?.data.map(t => (
            <li key={t.id} className="text-sm text-gray-700">
              <span className="text-gray-500 mr-2">{new Date(t.at).toLocaleString()}</span>
              {t.action}
            </li>
          ))}
        </ul>
      </div>
      <div className="bg-white rounded shadow p-4">
        <div className="font-semibold mb-2">Notes</div>
        <NotesBox />
      </div>
    </div>
  )
}

function NotesBox() {
  const [text, setText] = useState('') as any
  const renderMentions = (s: string) => {
    const parts = s.split(/(@[a-zA-Z0-9_]+)/g)
    return parts.map((p, i) => p.startsWith('@') ? <span key={i} className="text-blue-600">{p}</span> : <span key={i}>{p}</span>)
  }
  const suggestions = ['@alex', '@sam', '@jordan', '@maria']
  return (
    <div>
      <textarea className="w-full border rounded p-2 h-28" value={text} onChange={e => setText(e.target.value)} placeholder="Use @mentions to tag" />
      <div className="text-xs text-gray-600 mt-1">Suggestions: {suggestions.join(', ')}</div>
      <div className="mt-3 p-2 border rounded bg-gray-50 text-sm">{renderMentions(text)}</div>
    </div>
  )
}
