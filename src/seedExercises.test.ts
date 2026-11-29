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
