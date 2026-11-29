import { dayKey } from './calc'
import { HISTORY, HISTORY_EXERCISES } from './seedHistory'
import { SEED_EXERCISES } from './seedExercises'
import type { Exercise, Workout } from './types'

// Only exercise in the imported history that the starter list lacks
export const HAMMER_CURLS: Exercise = {
  id: 'xl-hammer-curls',
  name: 'Hammer Curls',
  muscles: [
    { muscleId: 'bizeps', weight: 1 },
    { muscleId: 'unterarme', weight: 0.5 },
  ],
  updatedAt: '2026-11-29T00:00:00.000Z',
}

/**
 * Workouts from the imported history, skipping days that already have a workout of the same
 * training day (e.g. logged in this app too). Name and muscles are copied from the user's
 * current exercise, falling back to the starter definition if it was deleted.
 */
export function historyWorkouts(exercises: Exercise[], existing: Workout[]): Workout[] {
  const known = new Map([...SEED_EXERCISES, HAMMER_CURLS, ...exercises].map((e) => [e.id, e]))
  const taken = new Set(existing.map((w) => `${w.planName}|${dayKey(w.startedAt)}`))
  return HISTORY.flatMap(([planName, start, duration, items]) => {
    const startedAt = new Date(start * 1000).toISOString()
    if (taken.has(`${planName}|${dayKey(startedAt)}`)) return []
    const id = `sf-${start}`
    return [
      {
        id,
        planName,
        startedAt,
        endedAt: new Date((start + duration) * 1000).toISOString(),
        durationSec: duration,
        updatedAt: startedAt,
        exercises: items.map(([exIdx, sets]) => {
          const e = known.get(HISTORY_EXERCISES[exIdx])!
          return {
            exerciseId: e.id,
            name: e.name,
            muscles: e.muscles,
            sets: sets.map(([offset, weightKg, reps], i) => ({ id: `${id}-${exIdx}-${i}-${offset}`, weightKg, reps })),
          }
        }),
      },
    ]
  })
}
