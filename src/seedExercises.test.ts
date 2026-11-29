import { expect, it } from 'vitest'
import { MUSCLES } from './muscles'
import { SEED_EXERCISES } from './seedExercises'

it('seed exercises are unique and use known muscles with weight 1 or 0.5', () => {
  const ids = new Set<string>(MUSCLES.map((m) => m.id))
  expect(SEED_EXERCISES).toHaveLength(36)
  expect(new Set(SEED_EXERCISES.map((e) => e.id)).size).toBe(36)
  expect(new Set(SEED_EXERCISES.map((e) => e.name.toLowerCase())).size).toBe(36)
  for (const e of SEED_EXERCISES)
    for (const m of e.muscles) {
      expect(ids.has(m.muscleId), `${e.name}: ${m.muscleId}`).toBe(true)
      expect([1, 0.5]).toContain(m.weight)
    }
})

it('seed training days use seed exercises, unique names and positive set counts', async () => {
  const { SEED_PLANS } = await import('./seedPlans')
  const ids = new Set(SEED_EXERCISES.map((e) => e.id))
  expect(SEED_PLANS).toHaveLength(13)
  expect(new Set(SEED_PLANS.map((p) => p.name)).size).toBe(13)
  for (const p of SEED_PLANS) {
    expect(new Set(p.exerciseIds).size, p.name).toBe(p.exerciseIds.length)
    for (const id of p.exerciseIds) {
      expect(ids.has(id), `${p.name}: ${id}`).toBe(true)
      expect(p.sets?.[id]).toBeGreaterThan(0)
    }
  }
})

it('imported history: all exercises resolvable, 191 workouts, skips days already logged', async () => {
  const { historyWorkouts, HAMMER_CURLS } = await import('./importHistory')
  const all = historyWorkouts([], [])
  expect(all).toHaveLength(191)
  expect(all.reduce((a, w) => a + w.exercises.reduce((b, x) => b + x.sets.length, 0), 0)).toBe(1229)
  expect(new Set(all.map((w) => w.id)).size).toBe(191)
  expect(new Set(all.flatMap((w) => w.exercises.flatMap((x) => x.sets.map((s) => s.id)))).size).toBe(1229)
  expect(all.some((w) => w.exercises.some((x) => x.exerciseId === HAMMER_CURLS.id))).toBe(true)
  const already = { ...all[0], id: 'mine' }
  expect(historyWorkouts([], [already]).find((w) => w.id === all[0].id)).toBeUndefined()
  // user renamed an exercise: the import copies the current name
  const renamed = { ...SEED_EXERCISES.find((e) => e.id === 'xl-hackenschmidt')!, name: 'Hack Squat' }
  expect(historyWorkouts([renamed], []).flatMap((w) => w.exercises).some((x) => x.name === 'Hack Squat')).toBe(true)
})
