import { useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { DndContext, DragEndEvent } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

type Job = {
  id: string
  title: string
  slug: string
  status: 'active' | 'archived'
  tags: string[]
  order: number
}

type JobsResponse = { data: Job[]; page: number; pageSize: number; total: number }

async function fetchJobs(params: URLSearchParams): Promise<JobsResponse> {
  const res = await fetch(`/jobs?${params.toString()}`)
  if (!res.ok) throw new Error('Failed')
  return res.json()
}

export default function JobsBoard() {
  return (
    <Routes>
      <Route index element={<JobsList />} />
      <Route path=":jobId" element={<JobDetail />} />
    </Routes>
  )
}

function JobsList() {
  const [searchParams, setSearchParams] = useSearchParams({ page: '1', pageSize: '10', sort: 'order:asc' })
  const { data, isLoading, error } = useQuery({
    queryKey: ['jobs', Object.fromEntries(searchParams)],
    queryFn: () => fetchJobs(searchParams),
    placeholderData: (prev) => prev,
  })
  const qc = useQueryClient()

  const archive = useMutation({
    mutationFn: async (j: Job) => {
      const res = await fetch(`/jobs/${j.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: j.status === 'active' ? 'archived' : 'active' }) })
      if (!res.ok) throw new Error('fail')
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['jobs'] }),
  })

  const navigate = useNavigate()
  const [showModal, setShowModal] = useState(false)

  if (isLoading) return <div>Loading…</div>
  if (error) return <div>Error loading jobs</div>

  const page = Number(searchParams.get('page') || 1)
  const pageSize = Number(searchParams.get('pageSize') || 10)
  const total = data?.total || 0
  const pages = Math.ceil(total / pageSize)

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <input className="border px-2 py-1 rounded flex-1 min-w-[140px]" placeholder="Search title/tags" defaultValue={searchParams.get('search') || ''} onChange={(e) => setSearchParams(prev => ({ ...Object.fromEntries(prev), search: e.target.value, page: '1' }))} />
        <select className="border px-2 py-1 rounded" value={searchParams.get('status') || ''} onChange={(e) => setSearchParams(prev => ({ ...Object.fromEntries(prev), status: e.target.value, page: '1' }))}>
          <option value="">All</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
        <button className="ml-auto btn px-4 py-1 border rounded bg-blue-600 text-white" onClick={() => setShowModal(true)}>New Job</button>
      </div>
      <ReorderableJobs items={data?.data || []} onArchive={(j) => archive.mutate(j)} onMove={async (id: string, from: number, to: number) => {
        const prev = data?.data || []
        // optimistic update
        const next = arrayMove(prev, from, to).map((j: Job, idx: number) => ({ ...j, order: idx }))
        qc.setQueryData(['jobs', Object.fromEntries(searchParams)], { ...data!, data: next })
        const res = await fetch(`/jobs/${id}/reorder`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fromOrder: from, toOrder: to }) })
        if (!res.ok) {
          // rollback
          qc.setQueryData(['jobs', Object.fromEntries(searchParams)], { ...data!, data: prev })
          alert('Reorder failed, rolled back')
        } else {
          qc.invalidateQueries({ queryKey: ['jobs'] })
        }
      }} />
      <div className="flex items-center gap-2 mt-4">
        <button disabled={page<=1} className="px-2 py-1 border rounded disabled:opacity-50" onClick={() => setSearchParams(prev => ({ ...Object.fromEntries(prev), page: String(page-1) }))}>Prev</button>
        <span className="text-sm">Page {page} / {pages || 1}</span>
        <button disabled={page>=pages} className="px-2 py-1 border rounded disabled:opacity-50" onClick={() => setSearchParams(prev => ({ ...Object.fromEntries(prev), page: String(page+1) }))}>Next</button>
      </div>
      {showModal && <JobModal onClose={() => setShowModal(false)} onCreated={(id) => { setShowModal(false); navigate(id) }} />}
    </div>
  )
}

function JobModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [tags, setTags] = useState('')
  const [error, setError] = useState('')

  const create = async () => {
    setError('')
    if (!title.trim()) { setError('Title is required'); return }
    const res = await fetch('/jobs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, slug, tags: tags.split(',').map(s => s.trim()).filter(Boolean) }) })
    if (!res.ok) { setError('Failed to create (slug unique?)'); return }
    const job = await res.json()
    onCreated(job.id)
  }

  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center px-4">
      <div className="bg-white rounded shadow p-4 w-full max-w-md">
        <h3 className="font-semibold mb-3">Create Job</h3>
        {error && <div className="text-red-600 text-sm mb-2">{error}</div>}
        <label className="block text-sm">Title</label>
        <input className="border rounded w-full px-2 py-1 mb-2" value={title} onChange={e => setTitle(e.target.value)} />
        <label className="block text-sm">Slug (unique)</label>
        <input className="border rounded w-full px-2 py-1 mb-2" value={slug} onChange={e => setSlug(e.target.value)} placeholder="auto if blank" />
        <label className="block text-sm">Tags (comma separated)</label>
        <input className="border rounded w-full px-2 py-1 mb-4" value={tags} onChange={e => setTags(e.target.value)} />
        <div className="flex justify-end gap-2">
          <button className="px-3 py-1 border rounded" onClick={onClose}>Cancel</button>
          <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={create}>Create</button>
        </div>
      </div>
    </div>
  )
}

function JobDetail() {
  const { pathname } = window.location
  const id = pathname.split('/').pop()!
  const { data } = useQuery<Job>({
    queryKey: ['job', id],
    queryFn: async () => {
      const list = await fetch(`/jobs?page=1&pageSize=9999`).then(r => r.json()) as JobsResponse
      return list.data.find(j => j.id === id)!
    }
  })
  const qc = useQueryClient()
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [tags, setTags] = useState('')
  const [status, setStatus] = useState<Job['status']>('active')
  useEffect(() => { if (data) { setTitle(data.title); setSlug(data.slug); setTags(data.tags.join(', ')); setStatus(data.status) } }, [data])
  const save = async () => {
    const res = await fetch(`/jobs/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, slug, tags: tags.split(',').map(s => s.trim()).filter(Boolean), status }) })
    if (!res.ok) { alert('Save failed (slug unique?)'); return }
    qc.invalidateQueries({ queryKey: ['jobs'] })
    qc.invalidateQueries({ queryKey: ['job', id] })
  }
  if (!data) return <div>Loading…</div>
  return (
    <div className="max-w-xl space-y-3">
      <h2 className="text-xl font-semibold">Edit Job</h2>
      <label className="block text-sm">Title</label>
      <input className="border rounded w-full px-2 py-1" value={title} onChange={e => setTitle(e.target.value)} />
      <label className="block text-sm">Slug</label>
      <input className="border rounded w-full px-2 py-1" value={slug} onChange={e => setSlug(e.target.value)} />
      <label className="block text-sm">Status</label>
      <select className="border rounded w-full px-2 py-1" value={status} onChange={e => setStatus(e.target.value as Job['status'])}>
        <option value="active">active</option>
        <option value="archived">archived</option>
      </select>
      <label className="block text-sm">Tags (comma separated)</label>
      <input className="border rounded w-full px-2 py-1" value={tags} onChange={e => setTags(e.target.value)} />
      <div className="flex items-center gap-2">
        <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={save}>Save</button>
        <div className="text-sm text-gray-600 ml-auto">Deep link: /jobs/{data.id}</div>
      </div>
    </div>
  )
}

function ReorderableJobs({ items, onArchive, onMove }: { items: Job[]; onArchive: (j: Job) => void; onMove: (id: string, from: number, to: number) => void }) {
  const ids = items.map(i => i.id)
  const [local, setLocal] = useState(items)
  useEffect(() => setLocal(items), [items])
  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIndex = local.findIndex(i => i.id === active.id)
    const newIndex = local.findIndex(i => i.id === over.id)
    setLocal(prev => arrayMove(prev, oldIndex, newIndex))
    onMove(String(active.id), oldIndex, newIndex)
  }
  return (
    <DndContext onDragEnd={handleDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="divide-y bg-white rounded shadow">
          {local.map((j) => (
            <SortableJob key={j.id} job={j} onArchive={() => onArchive(j)} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  )
}

function SortableJob({ job, onArchive }: { job: Job; onArchive: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: job.id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }
  return (
    <li ref={setNodeRef} style={style as any} className="p-3 flex items-center gap-2 bg-white">
      <button className="cursor-grab text-gray-400" {...attributes} {...listeners}>⋮⋮</button>
      <span className="text-gray-400 w-6">#{job.order + 1}</span>
      <Link to={job.id} className="font-medium hover:underline">{job.title}</Link>
      <span className="text-xs px-2 py-0.5 rounded bg-gray-100">{job.status}</span>
      <div className="flex gap-1 ml-2">{job.tags.map(t => <span key={t} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">{t}</span>)}</div>
      <button className="ml-auto text-sm text-gray-600 hover:underline" onClick={onArchive}>{job.status === 'active' ? 'Archive' : 'Unarchive'}</button>
    </li>
  )
}
