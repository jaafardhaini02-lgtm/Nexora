import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createApp } from '../server.js'
import { createApplicationsService } from '../src/services/applicationService.js'
import { calculateCourseProgress } from '../src/utils/courseProgress.js'
import { filterSkillOptions, groupSkillOptions } from '../src/utils/skillCatalog.js'
import { decodeRouteSegment } from '../src/utils/routeParams.js'
import { paginateItems } from '../src/utils/pagination.js'

let server
let baseUrl

before(async () => {
  const supabase = { auth: { getUser: async (token) => token === 'valid-token'
    ? { data: { user: { id: 'user-1', email: 'person@example.test', created_at: '2026-01-01' } }, error: null }
    : { data: { user: null }, error: { status: 401, code: 'invalid_jwt' } } } }
  const app = createApp({
    supabase,
    env: {},
    fetchImpl: async () => new Response(JSON.stringify({ choices: [{ message: { content: 'Local mocked result' } }] }), { status: 200 }),
  })
  server = await new Promise((resolve) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer))
  })
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
})

test('Express health route is reachable and identity endpoint rejects missing or invalid sessions', async () => {
  const health = await fetch(`${baseUrl}/api/health`)
  assert.equal(health.status, 200)
  assert.equal((await health.json()).success, true)

  assert.equal((await fetch(`${baseUrl}/api/me`)).status, 401)
  const invalid = await fetch(`${baseUrl}/api/me`, { headers: { Authorization: 'Bearer invalid-token' } })
  assert.equal(invalid.status, 401)
  const valid = await fetch(`${baseUrl}/api/me`, { headers: { Authorization: 'Bearer valid-token' } })
  assert.equal(valid.status, 200)
  assert.equal((await valid.json()).user.id, 'user-1')
})

test('AI endpoint enforces authentication, task/context validation, and explicit missing-provider response', async () => {
  const noAuth = await fetch(`${baseUrl}/api/ai/assist`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task: 'career_guidance', context: 'Goal' }),
  })
  assert.equal(noAuth.status, 401)

  const invalidTask = await fetch(`${baseUrl}/api/ai/assist`, {
    method: 'POST', headers: { Authorization: 'Bearer valid-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ task: 'execute_code', context: 'Goal' }),
  })
  assert.equal(invalidTask.status, 400)

  const tooLong = await fetch(`${baseUrl}/api/ai/assist`, {
    method: 'POST', headers: { Authorization: 'Bearer valid-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ task: 'career_guidance', context: 'x'.repeat(6001) }),
  })
  assert.equal(tooLong.status, 400)

  const unconfigured = await fetch(`${baseUrl}/api/ai/assist`, {
    method: 'POST', headers: { Authorization: 'Bearer valid-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ task: 'career_guidance', context: 'My career goal' }),
  })
  assert.equal(unconfigured.status, 503)
  assert.equal((await unconfigured.json()).code, 'AI_NOT_CONFIGURED')
})

test('AI endpoint uses the verified identity and provider configuration without external calls', async () => {
  const supabase = { auth: { getUser: async () => ({ data: { user: { id: 'ai-user' } }, error: null }) } }
  let providerRequest
  const app = createApp({
    supabase,
    env: { AI_PROVIDER_URL: 'https://provider.example/v1/chat/completions', AI_PROVIDER_API_KEY: 'test-key', AI_MODEL: 'test-model' },
    fetchImpl: async (url, options) => {
      providerRequest = { url: String(url), options }
      return new Response(JSON.stringify({ choices: [{ message: { content: 'Advice' } }] }), { status: 200 })
    },
  })
  const localServer = await new Promise((resolve) => {
    const value = app.listen(0, '127.0.0.1', () => resolve(value))
  })
  try {
    const response = await fetch(`http://127.0.0.1:${localServer.address().port}/api/ai/assist`, {
      method: 'POST', headers: { Authorization: 'Bearer verified', 'Content-Type': 'application/json' },
      body: JSON.stringify({ task: 'career_guidance', context: '  Career goal  ' }),
    })
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { success: true, result: 'Advice', task: 'career_guidance' })
    assert.equal(providerRequest.url, 'https://provider.example/v1/chat/completions')
    assert.equal(providerRequest.options.redirect, 'error')
    assert.equal(JSON.parse(providerRequest.options.body).messages[1].content, 'Career goal')
  } finally {
    await new Promise((resolve, reject) => localServer.close((error) => error ? reject(error) : resolve()))
  }
})

class Query {
  constructor(client, table) { this.client = client; this.table = table; this.filters = []; this.action = 'select'; this.payload = null }
  select(fields) { this.fields = fields; return this }
  eq(column, value) { this.filters.push(['eq', column, value]); return this }
  in(column, values) { this.filters.push(['in', column, values]); return this }
  neq(column, value) { this.filters.push(['neq', column, value]); return this }
  order() { return this }
  update(payload) { this.action = 'update'; this.payload = payload; return this }
  maybeSingle() { return this.client.resolve(this, true) }
  then(resolve, reject) { return this.client.resolve(this, false).then(resolve, reject) }
}

function applicationClient({ owned = true } = {}) {
  const calls = []
  const client = {
    calls,
    auth: { getUser: async () => ({ data: { user: { id: 'auth-user' } }, error: null }) },
    from(table) { return new Query(this, table) },
    async resolve(query, single) {
      calls.push(query)
      const matches = (column, value) => query.filters.some(([kind, name, expected]) => name === column && (kind === 'eq' ? expected === value : kind === 'in' ? expected.includes(value) : kind === 'neq' ? expected !== value : false))
      let rows = []
      if (query.table === 'companies') rows = owned && matches('owner_id', 'auth-user') && matches('id', 'company-1') ? [{ id: 'company-1' }] : []
      if (query.table === 'jobs') rows = matches('company_id', 'company-1') ? [{ id: 'job-1' }, { id: 'job-2' }] : []
      if (query.table === 'job_applications' && query.action === 'update') {
        rows = matches('id', 'application-1') && matches('job_id', 'job-1') && matches('status', 'submitted')
          ? [{ id: 'application-1', job_id: 'job-1', status: query.payload.status }]
          : []
      }
      return { data: single ? rows[0] ?? null : rows, error: null }
    },
  }
  return client
}

test('company application review is owner-scoped and updates only an existing reviewable company job application', async () => {
  const client = applicationClient()
  const service = createApplicationsService(client)
  const result = await service.updateCompanyApplicationStatus({ companyId: 'company-1', applicationId: 'application-1', status: 'shortlisted' })
  assert.deepEqual(result, { id: 'application-1', job_id: 'job-1', status: 'shortlisted' })

  const update = client.calls.find((query) => query.table === 'job_applications' && query.action === 'update')
  assert.deepEqual(update.payload, { status: 'shortlisted' })
  assert.ok(update.filters.some(([kind, column, value]) => kind === 'in' && column === 'job_id' && value.join(',') === 'job-1,job-2'))
  const companyCheck = client.calls.find((query) => query.table === 'companies')
  assert.ok(companyCheck.filters.some(([kind, column, value]) => kind === 'eq' && column === 'owner_id' && value === 'auth-user'))
})

test('company application review rejects invalid statuses and companies not owned by the current user', async () => {
  const service = createApplicationsService(applicationClient())
  await assert.rejects(service.updateCompanyApplicationStatus({ companyId: 'company-1', applicationId: 'application-1', status: 'withdrawn' }), /Unsupported/)
  const otherOwner = createApplicationsService(applicationClient({ owned: false }))
  await assert.rejects(otherOwner.getCompanyApplications('company-1'), /Company not found/)
})

test('course progress uses one denominator and ignores progress without a completion timestamp', () => {
  const lessons = [{ id: 1 }, { id: 2 }, { id: 3 }]
  const progress = [{ lesson_id: '1', completed_at: '2026-01-01' }, { lesson_id: '2', completed_at: null }, { lesson_id: 'outside', completed_at: '2026-01-01' }]
  assert.deepEqual(calculateCourseProgress(lessons, progress), { completedLessons: 1, totalLessons: 3, percent: 33, complete: false })
  assert.deepEqual(calculateCourseProgress([], []), { completedLessons: 0, totalLessons: 0, percent: 0, complete: false })
  assert.equal(calculateCourseProgress(lessons, lessons.map(({ id }) => ({ lesson_id: id, completed_at: '2026-01-01' })).concat([{ lesson_id: 99, completed_at: '2026-01-01' }])).complete, true)
})

test('skill catalog search matches skill names and categories and groups only available catalog entries', () => {
  const options = [
    { id: 1, name: 'React', category: 'Development' },
    { id: 2, name: 'Research', category: 'Product' },
    { id: 3, name: 'Writing', category: null },
  ]
  assert.deepEqual(filterSkillOptions(options, 'react', 'en').map(({ id }) => id), [1])
  assert.deepEqual(filterSkillOptions(options, 'PRODUCT', 'en').map(({ id }) => id), [2])
  assert.equal(filterSkillOptions(options, '   ', 'en'), options)
  assert.deepEqual(groupSkillOptions(options, 'Other').map(([category, items]) => [category, items.map(({ id }) => id)]), [
    ['Development', [1]], ['Product', [2]], ['Other', [3]],
  ])
})

test('route parameter decoding sends malformed encoded paths to not-found instead of throwing', () => {
  assert.equal(decodeRouteSegment('job-123'), 'job-123')
  assert.equal(decodeRouteSegment('role%20name'), 'role name')
  assert.equal(decodeRouteSegment('%E0%A4%A'), null)
  assert.equal(decodeRouteSegment('%'), null)
})

test('job pagination returns stable real-data slices and handles invalid ranges', () => {
  const jobs = Array.from({ length: 23 }, (_, index) => ({ id: index + 1 }))
  assert.deepEqual(paginateItems(jobs, 1, 10).map(({ id }) => id), Array.from({ length: 10 }, (_, index) => index + 1))
  assert.deepEqual(paginateItems(jobs, 3, 10).map(({ id }) => id), [21, 22, 23])
  assert.deepEqual(paginateItems(jobs, 4, 10), [])
  assert.deepEqual(paginateItems(jobs, 0, 10).map(({ id }) => id), Array.from({ length: 10 }, (_, index) => index + 1))
  assert.deepEqual(paginateItems(jobs, 1, 0), [])
})

test('protected page routes remain lazy-loaded and bilingual route shells retain RTL/LTR direction', async () => {
  const appSource = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8')
  const mainSource = await readFile(new URL('../src/main.jsx', import.meta.url), 'utf8')
  const protectedSource = await readFile(new URL('../src/components/ProtectedRoute.jsx', import.meta.url), 'utf8')
  const workspaceSource = await readFile(new URL('../src/components/UserWorkspace.jsx', import.meta.url), 'utf8')
  const profileSource = await readFile(new URL('../src/pages/Profile.jsx', import.meta.url), 'utf8')
  const courseDetailsSource = await readFile(new URL('../src/pages/CourseDetails.jsx', import.meta.url), 'utf8')
  const myLearningSource = await readFile(new URL('../src/pages/MyLearning.jsx', import.meta.url), 'utf8')
  assert.match(appSource, /const\s+Jobs\s*=\s*lazy\(/)
  assert.match(appSource, /const\s+Applications\s*=\s*lazy\(/)
  assert.match(appSource, /pathname === '\/applications'/)
  assert.match(appSource, /pathname === '\/profile'/)
  assert.match(appSource, /const\s+Profile\s*=\s*lazy\(/)
  assert.match(workspaceSource, /path:\s*'\/profile'/)
  assert.match(profileSource, /export default Profile/)
  assert.match(appSource, /pathname === '\/my-learning'/)
  assert.match(appSource, /<ProtectedRoute language=\{language\}>/)
  assert.match(mainSource, /<Suspense fallback=/)
  assert.match(protectedSource, /dir=\{isArabic \? 'rtl' : 'ltr'\}/)
  assert.match(courseDetailsSource, /en:\s*\{/)
  assert.match(courseDetailsSource, /ar:\s*\{/)
  assert.match(myLearningSource, /en:\s*\{/)
  assert.match(myLearningSource, /ar:\s*\{/)
  assert.match(courseDetailsSource, /calculateCourseProgress\(/)
  assert.match(myLearningSource, /calculateCourseProgress\(/)
})

test('Google OAuth uses Supabase provider flow and login exposes bilingual return/error handling', async () => {
  const authSource = await readFile(new URL('../src/services/auth.js', import.meta.url), 'utf8')
  const loginSource = await readFile(new URL('../src/pages/Login.jsx', import.meta.url), 'utf8')
  const contextSource = await readFile(new URL('../src/context/AuthContext.jsx', import.meta.url), 'utf8')
  assert.match(authSource, /signInWithOAuth\(\{[\s\S]*provider:\s*'google'/)
  assert.match(loginSource, /google:\s*'Continue with Google'/)
  assert.match(loginSource, /google:\s*'المتابعة باستخدام Google'/)
  assert.match(loginSource, /searchParams\.set\('oauth', 'google'\)/)
  assert.match(loginSource, /target\.origin !== window\.location\.origin/)
  assert.match(loginSource, /googleCancelled/)
  assert.match(contextSource, /signInWithGoogle: signInWithGoogleUser/)
})

test('Google OAuth registration uses the shared official branded control', async () => {
  const registerSource = await readFile(new URL('../src/pages/Register.jsx', import.meta.url), 'utf8')
  const buttonSource = await readFile(new URL('../src/components/GoogleAuthOption.jsx', import.meta.url), 'utf8')
  assert.match(registerSource, /google:\s*'Continue with Google'/)
  assert.match(registerSource, /signInWithGoogle\(\{ redirectTo: callback\.href \}\)/)
  assert.match(registerSource, /searchParams\.set\('oauth', 'google'\)/)
  assert.ok(registerSource.includes('المتابعة باستخدام Google'))
  assert.match(buttonSource, /<svg className="google-auth-logo" viewBox="0 0 24 24" role="img" aria-label="Google">/)
  for (const brandColor of ['#4285F4', '#EA4335', '#FBBC05', '#34A853']) {
    assert.ok(buttonSource.includes(brandColor), `Google mark should retain ${brandColor}`)
  }
  assert.match(buttonSource, /aria-busy=\{loading\}/)
  assert.match(buttonSource, /disabled=\{disabled \|\| loading\}/)
})
