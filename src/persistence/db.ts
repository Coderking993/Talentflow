import Dexie, { type Table } from 'dexie'
import { faker } from '@faker-js/faker'

export type Job = {
  id: string
  title: string
  slug: string
  status: 'active' | 'archived'
  tags: string[]
  order: number
}

export type Candidate = {
  id: string
  jobId: string
  name: string
  email: string
  stage: 'applied' | 'screen' | 'tech' | 'offer' | 'hired' | 'rejected'
}

export type Timeline = {
  id: string
  candidateId: string
  at: number
  action: string
}

export type Assessment = {
  jobId: string
  sections: Array<{ id: string; title: string; questions: Question[] }>
}

export type Question =
  | { id: string; type: 'single'; label: string; required?: boolean; options: string[]; showIf?: Condition }
  | { id: string; type: 'multi'; label: string; required?: boolean; options: string[]; showIf?: Condition }
  | { id: string; type: 'short'; label: string; required?: boolean; maxLength?: number; showIf?: Condition }
  | { id: string; type: 'long'; label: string; required?: boolean; maxLength?: number; showIf?: Condition }
  | { id: string; type: 'numeric'; label: string; required?: boolean; min?: number; max?: number; showIf?: Condition }
  | { id: string; type: 'file'; label: string; required?: boolean; showIf?: Condition }

type Condition = { questionId: string; equals: string }

export type AssessmentResponse = {
  id: string
  jobId: string
  candidateId?: string
  answers: Record<string, any>
  at: number
}

class TFDatabase extends Dexie {
  jobs!: Table<Job, string>
  candidates!: Table<Candidate, string>
  timelines!: Table<Timeline, string>
  assessments!: Table<Assessment, string>
  responses!: Table<AssessmentResponse, string>

  constructor() {
    super('talentflow')
    this.version(1).stores({
      jobs: 'id, slug, status, order',
      candidates: 'id, jobId, stage, email',
      timelines: 'id, candidateId, at',
      assessments: 'jobId',
      responses: 'id, jobId, candidateId, at',
    })
  }
}

export const db = new TFDatabase()

export async function writeThrough(store: keyof TFDatabase, value: any) {
  // @ts-ignore dynamic table
  await db[store].put(value)
}

export async function seedAll() {
  const count = await db.jobs.count()
  if (count > 0) return

  const tagsPool = ['react', 'ts', 'node', 'design', 'lead', 'remote', 'frontend', 'backend']

  // 25 jobs
  const jobs = Array.from({ length: 25 }).map((_, i) => ({
    id: id(),
    title: faker.person.jobTitle(),
    slug: slugify(`${i}-${faker.person.jobTitle()}`),
    status: faker.helpers.arrayElement(['active', 'archived']) as Job['status'],
    tags: faker.helpers.arrayElements(tagsPool, faker.number.int({ min: 1, max: 3 })),
    order: i,
  }))
  await db.jobs.bulkAdd(jobs)

  // 1000 candidates randomly assigned
  const stages: Candidate['stage'][] = ['applied', 'screen', 'tech', 'offer', 'hired', 'rejected']
  const candidates = Array.from({ length: 1000 }).map(() => {
    const job = faker.helpers.arrayElement(jobs)
    const c: Candidate = {
      id: id(),
      jobId: job.id,
      name: faker.person.fullName(),
      email: faker.internet.email().toLowerCase(),
      stage: faker.helpers.arrayElement(stages),
    }
    return c
  })
  await db.candidates.bulkAdd(candidates)

  // timelines for each candidate
  const timelines: Timeline[] = []
  for (const c of candidates) {
    const historySteps = faker.number.int({ min: 1, max: 4 })
    let now = Date.now() - faker.number.int({ min: 1, max: 60 }) * 86400000
    for (let i = 0; i < historySteps; i++) {
      timelines.push({ id: id(), candidateId: c.id, at: now, action: `stage:${faker.helpers.arrayElement(stages)}` })
      now += faker.number.int({ min: 1, max: 10 }) * 86400000
    }
  }
  await db.timelines.bulkAdd(timelines)

  // 3 assessments with 10+ questions each
  for (const job of jobs.slice(0, 3)) {
    const sections = Array.from({ length: 3 }).map((_, si) => ({
      id: id(),
      title: `Section ${si + 1}`,
      questions: makeQuestions(4),
    }))
    const assessment: Assessment = { jobId: job.id, sections }
    await db.assessments.put(assessment)
  }
}

function makeQuestions(n: number): any[] {
  const out: any[] = []
  for (let i = 0; i < n; i++) {
    const kind = faker.helpers.arrayElement(['single', 'multi', 'short', 'long', 'numeric', 'file'])
    const idv = id()
    switch (kind) {
      case 'single':
        out.push({ id: idv, type: 'single', label: `Single choice ${i + 1}`, options: ['Yes', 'No', 'Maybe'], required: faker.datatype.boolean() })
        break
      case 'multi':
        out.push({ id: idv, type: 'multi', label: `Multi choice ${i + 1}`, options: ['A', 'B', 'C', 'D'] })
        break
      case 'short':
        out.push({ id: idv, type: 'short', label: `Short text ${i + 1}`, maxLength: 80 })
        break
      case 'long':
        out.push({ id: idv, type: 'long', label: `Long text ${i + 1}`, maxLength: 500 })
        break
      case 'numeric':
        out.push({ id: idv, type: 'numeric', label: `Numeric ${i + 1}`, min: 0, max: 10 })
        break
      case 'file':
        out.push({ id: idv, type: 'file', label: `File upload ${i + 1}` })
        break
    }
  }
  // add a conditional: show second question only if first === Yes, when possible
  if (out.length >= 2 && out[0].type === 'single') {
    out[1].showIf = { questionId: out[0].id, equals: 'Yes' }
  }
  return out
}

function id() {
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}
