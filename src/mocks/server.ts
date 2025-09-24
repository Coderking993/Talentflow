import { createServer, Response } from 'miragejs'
import { faker } from '@faker-js/faker'
import { db, seedAll, writeThrough } from '../persistence/db'

type Env = 'development' | 'test' | 'production'

export function makeServer({ environment = 'development' as Env } = {}) {
  const server = createServer({
    environment,
    routes() {
  this.namespace = ''
  // Mirage expects a number for timing; we implement per-request randomized delay manually.
  this.timing = 0

      // Jobs
  this.get('/jobs', async (_schema: any, request: any) => {
        await delayRandom()
        const search = request.queryParams.search?.toLowerCase() || ''
        const status = request.queryParams.status || ''
        const page = Number(request.queryParams.page || 1)
        const pageSize = Number(request.queryParams.pageSize || 10)
        const sort = request.queryParams.sort || 'order:asc'

        const all = await db.jobs.toArray()
        let filtered = all.filter(j => (
          (!status || j.status === status) &&
          (!search || j.title.toLowerCase().includes(search) || j.tags.some(t => t.toLowerCase().includes(search)))
        ))
        const [field, dir] = (sort as string).split(':')
        filtered.sort((a: any, b: any) => (a[field as keyof typeof a] > b[field as keyof typeof b] ? 1 : -1) * (dir === 'desc' ? -1 : 1))
        const total = filtered.length
        const data = filtered.slice((page - 1) * pageSize, page * pageSize)
        return { data, page, pageSize, total }
      })

  this.post('/jobs', async (_schema: any, request: any) => {
        await delayRandom()
        if (maybeFail()) return new Response(500, {}, { message: 'Random failure' })
        const body = JSON.parse(request.requestBody)
        const slug = body.slug || slugify(body.title)
        const existing = await db.jobs.where('slug').equals(slug).first()
        if (existing) return new Response(400, {}, { message: 'Slug must be unique' })
        const maxOrder = (await db.jobs.toCollection().primaryKeys()).length
        const job = { id: cryptoId(), title: body.title, slug, status: 'active', tags: body.tags || [], order: maxOrder }
        await writeThrough('jobs', job)
        return job
      })

  this.patch('/jobs/:id', async (_schema: any, request: any) => {
        await delayRandom()
        if (maybeFail()) return new Response(500, {}, { message: 'Random failure' })
        const id = request.params.id
        const patch = JSON.parse(request.requestBody)
        const job = await db.jobs.get(id)
        if (!job) return new Response(404)
        if (patch.slug && patch.slug !== job.slug) {
          const existing = await db.jobs.where('slug').equals(patch.slug).first()
          if (existing) return new Response(400, {}, { message: 'Slug must be unique' })
        }
        const updated = { ...job, ...patch }
        await writeThrough('jobs', updated)
        return updated
      })

  this.patch('/jobs/:id/reorder', async (_schema: any, request: any) => {
        await delayRandom()
        const id = request.params.id
        const { fromOrder, toOrder } = JSON.parse(request.requestBody)
        // Occasionally fail
        if (faker.number.int({ min: 1, max: 100 }) <= 10) return new Response(500, {}, { message: 'Reorder failed' })
        const jobs = await db.jobs.toArray()
  const moving = jobs.find((j: any) => j.id === id)
        if (!moving) return new Response(404)
  const others = jobs.filter((j: any) => j.id !== id).sort((a: any, b: any) => a.order - b.order)
  const arranged = [...others]
  arranged.splice(toOrder, 0, moving)
  await db.jobs.bulkPut(arranged.map((j: any, idx: number) => ({ ...j, order: idx })))
        const updated = { ...moving, order: toOrder }
        await writeThrough('jobs', updated)
        return updated
      })

      // Candidates
  this.get('/candidates', async (_schema: any, request: any) => {
        await delayRandom()
        const search = (request.queryParams.search || '').toLowerCase()
        const stage = request.queryParams.stage || ''
        const page = Number(request.queryParams.page || 1)
        const pageSize = Number(request.queryParams.pageSize || 50)
        // large list
        const all = await db.candidates.toArray()
        let filtered = all.filter(c => (
          (!stage || c.stage === stage) &&
          (!search || c.name.toLowerCase().includes(search) || c.email.toLowerCase().includes(search))
        ))
        const total = filtered.length
        const data = filtered.slice((page - 1) * pageSize, page * pageSize)
        return { data, page, pageSize, total }
      })

  this.post('/candidates', async (_schema: any, request: any) => {
        await delayRandom()
        if (maybeFail()) return new Response(500, {}, { message: 'Random failure' })
        const body = JSON.parse(request.requestBody)
        const candidate = { id: cryptoId(), ...body }
        await writeThrough('candidates', candidate)
        await db.timelines.add({ id: cryptoId(), candidateId: candidate.id, at: Date.now(), action: `created` })
        return candidate
      })

  this.patch('/candidates/:id', async (_schema: any, request: any) => {
        await delayRandom()
        if (maybeFail()) return new Response(500, {}, { message: 'Random failure' })
        const id = request.params.id
        const patch = JSON.parse(request.requestBody)
        const candidate = await db.candidates.get(id)
        if (!candidate) return new Response(404)
        const updated = { ...candidate, ...patch }
        await writeThrough('candidates', updated)
        if (patch.stage && patch.stage !== candidate.stage) {
          await db.timelines.add({ id: cryptoId(), candidateId: id, at: Date.now(), action: `stage:${patch.stage}` })
        }
        return updated
      })

  this.get('/candidates/:id/timeline', async (_schema: any, request: any) => {
        await delayRandom()
        const id = request.params.id
        const items = await db.timelines.where('candidateId').equals(id).reverse().sortBy('at')
        return { data: items.reverse() }
      })

      // Assessments
  this.get('/assessments/:jobId', async (_schema: any, request: any) => {
        await delayRandom()
        const jobId = request.params.jobId
        const a = await db.assessments.where('jobId').equals(jobId).first()
        return a || { jobId, sections: [] }
      })

  this.put('/assessments/:jobId', async (_schema: any, request: any) => {
        await delayRandom()
        if (maybeFail()) return new Response(500, {}, { message: 'Random failure' })
        const jobId = request.params.jobId
        const body = JSON.parse(request.requestBody)
        const data = { jobId, ...body }
        await writeThrough('assessments', data)
        return data
      })

  this.post('/assessments/:jobId/submit', async (_schema: any, request: any) => {
        await delayRandom()
        if (maybeFail()) return new Response(500, {}, { message: 'Random failure' })
        const jobId = request.params.jobId
        const body = JSON.parse(request.requestBody)
        const resp = { id: cryptoId(), jobId, ...body, at: Date.now() }
        await writeThrough('responses', resp)
        return resp
      })

      this.passthrough()
    },
  })
  // ensure DB is seeded on first load
  seedAll()
  return server
}

function cryptoId() {
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

function maybeFail() {
  return faker.number.int({ min: 1, max: 100 }) <= 8
}

async function delayRandom() {
  const ms = faker.number.int({ min: 200, max: 1200 })
  await new Promise(r => setTimeout(r, ms))
}
