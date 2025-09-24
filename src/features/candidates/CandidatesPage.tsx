import { useEffect, useState } from 'react'
import { FixedSizeList as List } from 'react-window'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

type Candidate = {
  id: string
  jobId: string
  name: string
  email: string
  stage: 'applied' | 'screen' | 'tech' | 'offer' | 'hired' | 'rejected'
}

type Paginated<T> = { data: T[]; page: number; pageSize: number; total: number }

const stages: Candidate['stage'][] = ['applied', 'screen', 'tech', 'offer', 'hired', 'rejected']

export default function CandidatesPage() {
  const [tab, setTab] = useState<'list'|'kanban'>('list')
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <button className={`px-3 py-1 rounded ${tab==='list'?'bg-blue-600 text-white':'border'}`} onClick={() => setTab('list')}>List</button>
        <button className={`px-3 py-1 rounded ${tab==='kanban'?'bg-blue-600 text-white':'border'}`} onClick={() => setTab('kanban')}>Kanban</button>
      </div>
      {tab==='list'? <CandidatesList /> : <Kanban />}
    </div>
  )
}

function CandidatesList() {
  const [search, setSearch] = useState('')
  const [stage, setStage] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 50
  const [listHeight, setListHeight] = useState(480)
  useEffect(() => {
    const calc = () => setListHeight(Math.max(300, window.innerHeight - 260))
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])
  const params = new URLSearchParams({ search, stage, page: String(page), pageSize: String(pageSize) })
  const { data, isLoading, error } = useQuery<Paginated<Candidate>>({
    queryKey: ['candidates', search, stage, page],
    queryFn: async () => {
      const res = await fetch(`/candidates?${params.toString()}`)
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
    placeholderData: (prev) => prev,
  })

  if (isLoading) return <div>Loading…</div>
  if (error) return <div>Error</div>

  const Row = ({ index, style }: any) => {
    const c = data!.data[index]
    return (
      <div style={style} className="px-3 py-2 border-b flex items-center gap-2 text-sm">
        <div className="font-medium flex-1 min-w-0 truncate">{c.name}</div>
        <div className="text-gray-600 hidden sm:block flex-1 min-w-0 truncate">{c.email}</div>
        <span className="text-xs px-2 py-0.5 rounded bg-gray-100 capitalize">{c.stage}</span>
        <Link className="ml-auto text-blue-600 hover:underline" to={`/candidates/${c.id}`}>Open</Link>
      </div>
    )
  }

  const pages = Math.ceil((data?.total || 0) / pageSize)

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <input className="border px-2 py-1 rounded flex-1 min-w-[160px]" placeholder="Search name/email" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        <select className="border px-2 py-1 rounded" value={stage} onChange={e => { setStage(e.target.value); setPage(1) }}>
          <option value="">All</option>
          {stages.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="border rounded bg-white shadow">
        <List height={listHeight} itemCount={data!.data.length} itemSize={48} width="100%">
          {Row}
        </List>
      </div>
      <div className="flex items-center gap-2 mt-3">
        <button disabled={page<=1} className="px-2 py-1 border rounded disabled:opacity-50" onClick={() => setPage(p => p-1)}>Prev</button>
        <span className="text-sm">Page {page} / {pages||1}</span>
        <button disabled={page>=pages} className="px-2 py-1 border rounded disabled:opacity-50" onClick={() => setPage(p => p+1)}>Next</button>
      </div>
    </div>
  )
}

function Kanban() {
  const { data, isLoading } = useQuery<Paginated<Candidate>>({
    queryKey: ['candidates', 'kanban'],
    queryFn: async () => {
      const res = await fetch('/candidates?page=1&pageSize=200')
      return res.json()
    }
  })
  const qc = useQueryClient()
  const mutate = useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: Candidate['stage'] }) => {
      const res = await fetch(`/candidates/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stage }) })
      if (!res.ok) throw new Error('fail')
      return res.json()
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['candidates'] }),
  })
  const [columns, setColumns] = useState<Record<string, Candidate[]>>({})
  useEffect(() => {
    if (data?.data) {
      const by: Record<string, Candidate[]> = {}
      for (const s of stages) by[s] = []
      for (const c of data.data) by[c.stage].push(c)
      setColumns(by)
    }
  }, [data])
  if (isLoading || !data) return <div>Loading…</div>
  const moveCandidate = (id: string, from: Candidate['stage'], direction: -1 | 1) => {
    const idx = stages.indexOf(from)
    const targetIdx = idx + direction
    if (targetIdx < 0 || targetIdx >= stages.length) return
    const to = stages[targetIdx]
    setColumns(prev => {
      const moved = prev[from].find(c => c.id === id)
      if (!moved) return prev
      const updated: Candidate = { ...moved, stage: to }
      return {
        ...prev,
        [from]: prev[from].filter(c => c.id !== id),
        [to]: [updated, ...prev[to]]
      }
    })
    mutate.mutate({ id, stage: to })
  }
  return (
    <div className="overflow-x-auto">
      <div className="flex items-start gap-3 min-w-max pr-2">
        {stages.map(s => (
          <Column key={s} title={s}>
            {columns[s]?.map(c => (
              <Card key={c.id} candidate={c} onMove={dir => moveCandidate(c.id, s, dir)} />
            ))}
          </Column>
        ))}
      </div>
    </div>
  )
}

function Column({ title, children }: { title: string; children: any }) {
  return (
    <div className="flex-none w-80 bg-white rounded shadow p-2 min-h-[400px]">
      <div className="font-semibold mb-2 capitalize sticky top-0 bg-white z-10">{title}</div>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

function Card({ candidate, onMove }: { candidate: Candidate; onMove: (dir: -1 | 1) => void }) {
  const navigate = useNavigate()
  const idx = stages.indexOf(candidate.stage)
  return (
    <div className="p-2 border rounded bg-gray-50">
      <div className="flex items-start gap-2">
        <div className="flex flex-col gap-1">
          <button aria-label="Move left" disabled={idx===0} className="text-xs px-1 py-0.5 border rounded disabled:opacity-30" onClick={() => onMove(-1)}>←</button>
          <button aria-label="Move right" disabled={idx===stages.length-1} className="text-xs px-1 py-0.5 border rounded disabled:opacity-30" onClick={() => onMove(1)}>→</button>
        </div>
        <div className="min-w-0 cursor-pointer" onClick={() => navigate(`/candidates/${candidate.id}`)} role="button" tabIndex={0}>
          <div className="font-medium text-sm truncate">{candidate.name}</div>
          <div className="text-xs text-gray-600 truncate">{candidate.email}</div>
        </div>
      </div>
    </div>
  )
}
