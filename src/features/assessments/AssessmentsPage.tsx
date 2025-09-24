import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

type Assessment = { jobId: string; sections: Array<{ id: string; title: string; questions: any[] }> }

export default function AssessmentsPage() {
  const [jobId, setJobId] = useState<string>('')
  const jobsQuery = useQuery<{ data: Array<{ id: string; title: string }> }>({
    queryKey: ['jobs', 'all'],
    queryFn: async () => fetch('/jobs?page=1&pageSize=999').then(r => r.json())
  })
  useEffect(() => {
    if (!jobId && jobsQuery.data?.data?.length) setJobId(jobsQuery.data.data[0].id)
  }, [jobsQuery.data, jobId])
  const { data } = useQuery<Assessment>({
    queryKey: ['assessment', jobId],
    queryFn: async () => fetch(`/assessments/${jobId}`).then(r => r.json()),
    enabled: !!jobId,
  })
  const qc = useQueryClient()
  const save = useMutation({
    mutationFn: async (a: Assessment) => fetch(`/assessments/${a.jobId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a) }).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assessment', jobId] }),
  })
  const [draft, setDraft] = useState<Assessment | null>(null)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  useEffect(() => { if (data) setDraft(data) }, [data])
  if (!draft) return <div>Loading…</div>

  const toggleSection = (id: string) => setCollapsed(c => ({ ...c, [id]: !c[id] }))
  const removeSection = (idx: number) => setDraft(d => d && ({ ...d, sections: d.sections.filter((_, i) => i !== idx) }))
  const moveSection = (idx: number, dir: -1 | 1) => setDraft(d => d && ({ ...d, sections: moveArray(d.sections, idx, idx + dir) }))
  const updateSection = (si: number, value: Assessment['sections'][number]) => setDraft(d => d && replaceSection(d, si, value))

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      <div className="flex-1 min-w-0 space-y-4">
        <div className="bg-white rounded shadow px-4 py-3 flex flex-wrap gap-3 items-center sticky top-16 z-10">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">Job</label>
            <select className="border px-2 py-1 rounded" value={jobId} onChange={e => setJobId(e.target.value)}>
              {jobsQuery.data?.data.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
            </select>
          </div>
          <button disabled={save.isPending} className="px-4 py-1.5 rounded bg-blue-600 text-white text-sm disabled:opacity-50" onClick={() => draft && save.mutate(draft)}>{save.isPending ? 'Saving…' : 'Save'}</button>
          <button className="ml-auto px-3 py-1.5 text-sm border rounded hover:bg-gray-50" onClick={() => setDraft(d => d && ({ ...d, sections: [...d.sections, { id: id(), title: `Section ${d.sections.length + 1}`, questions: [] }] }))}>+ Section</button>
        </div>
        <div className="space-y-4">
          {draft.sections.length === 0 && (
            <div className="text-sm text-gray-600 border rounded p-6 bg-white text-center">No sections yet. Click <span className="font-medium">+ Section</span> to begin.</div>
          )}
          {draft.sections.map((s, si) => {
            const isCollapsed = collapsed[s.id]
            return (
              <div key={s.id} className="bg-white rounded shadow border border-gray-200">
                <div className="flex items-center gap-2 px-4 py-2 border-b bg-gray-50">
                  <button className="text-xs text-gray-500 hover:text-gray-800" onClick={() => moveSection(si, -1)} disabled={si===0}>↑</button>
                  <button className="text-xs text-gray-500 hover:text-gray-800" onClick={() => moveSection(si, 1)} disabled={si===draft.sections.length-1}>↓</button>
                  <input className="font-medium flex-1 bg-transparent focus:outline-none" value={s.title} onChange={e => updateSection(si, { ...s, title: e.target.value })} />
                  <span className="text-xs text-gray-400 mr-2">{s.questions.length} q</span>
                  <button className="text-xs px-2 py-1 rounded border" onClick={() => toggleSection(s.id)}>{isCollapsed ? 'Expand' : 'Collapse'}</button>
                  <button className="text-xs px-2 py-1 rounded border border-red-300 text-red-600" onClick={() => removeSection(si)}>Remove</button>
                </div>
                {!isCollapsed && (
                  <div className="p-4 space-y-4">
                    <div className="space-y-3">
                      {s.questions.map((q, qi) => (
                        <QuestionEditor key={q.id} q={q} onChange={updated => updateSection(si, { ...s, questions: replaceAt(s.questions, qi, updated) })} onRemove={() => updateSection(si, { ...s, questions: s.questions.filter((_, i) => i !== qi) })} move={(dir) => updateSection(si, { ...s, questions: moveArray(s.questions, qi, qi+dir) })} />
                      ))}
                    </div>
                    <QuestionAddBar onAdd={(type) => addQuestion(si, type)} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div className="w-full lg:w-[420px] xl:w-[480px] flex-shrink-0">
        <div className="bg-white rounded shadow p-4 sticky top-16 max-h-[calc(100vh-6rem)] overflow-auto border border-gray-200">
          <div className="font-semibold mb-3 flex items-center gap-2">
            <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs">Preview</span>
            Assessment
          </div>
            <AssessmentPreview assessment={draft} />
        </div>
      </div>
    </div>
  )

  function addQuestion(si: number, type: string) {
    const base = { id: id(), type, label: `${type} question`, required: false }
    const extra = type === 'single' || type === 'multi' ? { options: ['A','B','C'] } : type === 'numeric' ? { min: 0, max: 10 } : {}
    setDraft(d => d && replaceSection(d, si, { ...d.sections[si], questions: [...d.sections[si].questions, { ...base, ...extra }] }))
  }
}

function replaceSection(d: Assessment, si: number, value: Assessment['sections'][number]): Assessment {
  const copy = { ...d, sections: d.sections.slice() }
  copy.sections[si] = value
  return copy
}

function id() { return Math.random().toString(36).slice(2) }

function moveArray<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length) return arr
  const copy = arr.slice()
  const [item] = copy.splice(from, 1)
  copy.splice(to, 0, item)
  return copy
}

function replaceAt<T>(arr: T[], idx: number, value: T): T[] {
  const copy = arr.slice()
  copy[idx] = value
  return copy
}

function AssessmentPreview({ assessment }: { assessment: Assessment }) {
  const [values, setValues] = useState<Record<string, any>>({})
  const visible = (q: any) => !q.showIf || values[q.showIf.questionId] === q.showIf.equals
  const submit = async () => {
    await fetch(`/assessments/${assessment.jobId}/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers: values }) })
    alert('Submitted locally!')
  }
  return (
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); submit() }}>
      {assessment.sections.map((s) => (
        <div key={s.id}>
          <div className="font-medium mb-2 text-sm text-gray-700 flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-indigo-400" /> {s.title}
          </div>
          <div className="space-y-3">
            {s.questions.filter(visible).map((q) => (
              <QuestionField key={q.id} q={q} value={values[q.id]} onChange={(v: any) => setValues(prev => ({ ...prev, [q.id]: v }))} />
            ))}
          </div>
        </div>
      ))}
      <button className="px-4 py-2 bg-blue-600 text-white rounded w-full" type="submit">Submit Assessment</button>
    </form>
  )
}

function QuestionEditor({ q, onChange, onRemove, move }: { q: any; onChange: (v: any) => void; onRemove: () => void; move: (dir: -1 | 1) => void }) {
  return (
    <div className="p-3 border rounded bg-white/60 backdrop-blur-sm relative group">
      <div className="flex items-start gap-3">
        <div className="flex flex-col gap-1">
            <button type="button" className="text-[10px] leading-none px-1 py-0.5 border rounded disabled:opacity-30" onClick={() => move(-1)} title="Move up">↑</button>
            <button type="button" className="text-[10px] leading-none px-1 py-0.5 border rounded disabled:opacity-30" onClick={() => move(1)} title="Move down">↓</button>
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 capitalize">{q.type}</span>
            <input className="flex-1 min-w-[160px] border rounded px-2 py-1 text-sm" value={q.label} onChange={e => onChange({ ...q, label: e.target.value })} />
            <label className="flex items-center gap-1 text-xs text-gray-600">
              <input type="checkbox" checked={q.required} onChange={e => onChange({ ...q, required: e.target.checked })} /> required
            </label>
            <button type="button" onClick={onRemove} className="ml-auto text-xs px-2 py-1 rounded border border-red-300 text-red-600 hover:bg-red-50">Remove</button>
          </div>
          {(q.type === 'single' || q.type === 'multi') && (
            <div>
              <label className="block text-[11px] uppercase tracking-wide text-gray-500 mb-1">Options (comma separated)</label>
              <input className="border rounded px-2 py-1 w-full text-sm" value={q.options.join(', ')} onChange={e => onChange({ ...q, options: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })} />
            </div>
          )}
          {q.type === 'numeric' && (
            <div className="flex items-center gap-3 text-sm">
              <label className="flex items-center gap-1">Min <input type="number" className="border rounded px-1 py-0.5 w-20" value={q.min} onChange={e => onChange({ ...q, min: e.target.valueAsNumber })} /></label>
              <label className="flex items-center gap-1">Max <input type="number" className="border rounded px-1 py-0.5 w-20" value={q.max} onChange={e => onChange({ ...q, max: e.target.valueAsNumber })} /></label>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function QuestionAddBar({ onAdd }: { onAdd: (t: string) => void }) {
  const buttons: Array<[string,string]> = [
    ['single','Single'], ['multi','Multi'], ['short','Short'], ['long','Long'], ['numeric','Numeric'], ['file','File']
  ]
  return (
    <div className="flex flex-wrap gap-2">
      {buttons.map(([t,label]) => (
        <button key={t} type="button" className="text-xs px-2 py-1 rounded border bg-gray-50 hover:bg-white" onClick={() => onAdd(t)}>+ {label}</button>
      ))}
    </div>
  )
}

function QuestionField({ q, value, onChange }: any) {
  switch (q.type) {
    case 'single':
      return (
        <div>
          <label className="block text-sm font-medium">{q.label}</label>
          <select className="border rounded px-2 py-1" value={value||''} onChange={e => onChange(e.target.value)}>
            <option value=""></option>
            {q.options.map((o: string) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      )
    case 'multi':
      return (
        <div>
          <label className="block text-sm font-medium">{q.label}</label>
          <div className="flex gap-2 flex-wrap">
            {q.options.map((o: string) => (
              <label key={o} className="text-sm"><input type="checkbox" className="mr-1" checked={(value||[]).includes(o)} onChange={(e) => {
                const set = new Set(value||[])
                e.target.checked ? set.add(o) : set.delete(o)
                onChange(Array.from(set))
              }} />{o}</label>
            ))}
          </div>
        </div>
      )
    case 'short':
      return (
        <div>
          <label className="block text-sm font-medium">{q.label}</label>
          <input className="border rounded px-2 py-1 w-full" value={value||''} maxLength={q.maxLength} onChange={e => onChange(e.target.value)} />
        </div>
      )
    case 'long':
      return (
        <div>
          <label className="block text-sm font-medium">{q.label}</label>
          <textarea className="border rounded px-2 py-1 w-full h-24" value={value||''} maxLength={q.maxLength} onChange={e => onChange(e.target.value)} />
        </div>
      )
    case 'numeric':
      return (
        <div>
          <label className="block text-sm font-medium">{q.label}</label>
          <input type="number" className="border rounded px-2 py-1 w-40" value={value||''} min={q.min} max={q.max} onChange={e => onChange(e.target.valueAsNumber)} />
        </div>
      )
    case 'file':
      return (
        <div>
          <label className="block text-sm font-medium">{q.label}</label>
          <input type="file" className="border rounded px-2 py-1 w-full" onChange={e => onChange(e.target.files?.[0]?.name)} />
          {value && <div className="text-xs text-gray-600 mt-1">Selected: {String(value)}</div>}
        </div>
      )
    default:
      return null
  }
}
