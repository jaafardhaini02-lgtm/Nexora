import test from 'node:test'
import assert from 'node:assert/strict'
import { loadOwnProfile } from '../src/services/profileLoading.js'
import { readOwnProfile } from '../src/services/profileData.js'

test('profile loader returns the authenticated profile record', async () => {
  const profile = { id: 'own-auth-uuid', display_name: 'Amina' }
  const query = { filters: [] }
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: 'own-auth-uuid' } }, error: null }) },
    from(table) {
      assert.equal(table, 'profiles')
      return {
        select() { return this },
        eq(column, value) { query.filters.push([column, value]); return this },
        maybeSingle: async () => ({ data: profile, error: null }),
      }
    },
  }
  assert.equal(await loadOwnProfile(() => readOwnProfile(client), 50), profile)
  assert.deepEqual(query.filters, [['id', 'own-auth-uuid']])
})

test('profile loader treats a missing row as an editable empty profile state', async () => {
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: 'own-auth-uuid' } }, error: null }) },
    from: () => ({ select() { return this }, eq() { return this }, maybeSingle: async () => ({ data: null, error: null }) }),
  }
  assert.equal(await loadOwnProfile(() => readOwnProfile(client), 50), null)
})

test('profile loader rejects query errors so the page can show an error and retry', async () => {
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: 'own-auth-uuid' } }, error: null }) },
    from: () => ({ select() { return this }, eq() { return this }, maybeSingle: async () => ({ data: null, error: new Error('RLS denied profile read') }) }),
  }
  await assert.rejects(loadOwnProfile(() => readOwnProfile(client), 50), /existing profile permissions and schema/)
})

test('profile loader times out instead of leaving the page in a loading state', async () => {
  await assert.rejects(
    loadOwnProfile(() => new Promise(() => {}), 10),
    (error) => error.code === 'PROFILE_LOAD_TIMEOUT' && /timed out/i.test(error.message),
  )
})
