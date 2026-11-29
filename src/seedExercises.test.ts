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
