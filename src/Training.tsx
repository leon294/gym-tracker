import { lazy, Suspense, useEffect, useState } from 'react'
import {
  exerciseHistory,
  formatDate,
  formatDe,
  formatDuration,
  formatTime,
  lastTime,
  muscleSets,
  planExercises,
  plural,
  prefill,
  workingSets,
  type HistoryPoint,
  type LastTime,
} from './calc'
import { db, newId, nowIso, useLive } from './db'
import { musclesText } from './Exercises'
import { muscleLabel } from './muscles'
import { sortPlans } from './Plans'
import Sheet from './Sheet'
import type { Exercise, Plan, SetEntry, Workout, WorkoutExercise } from './types'
import WeightWheel from './WeightWheel'

// Recharts is large; load it only when a history sheet opens (still precached for offline)
const HistoryChart = lazy(() => import('./HistoryChart'))

export const title = 'text-[34px] leading-[41px] font-bold tracking-tight'
export const primary = 'h-14 w-full rounded-2xl bg-orange text-[17px] font-semibold text-white active:opacity-70'
export const caption = 'mb-1.5 px-4 text-[13px] text-label-2 uppercase'
export const setText = (s: SetEntry) => `${formatDe(s.weightKg)} kg × ${s.reps}`

const saveWorkout = (w: Workout) => db.workouts.put({ ...w, updatedAt: nowIso() })

export default function Training() {
  const workouts = useLive(() => db.workouts.toArray())
  const exercises = useLive(() => db.exercises.toArray())
  const plans = useLive(() => db.plans.toArray())
  if (!workouts || !exercises || !plans) return null

  const running = workouts.filter((w) => !w.endedAt).sort((a, b) => a.startedAt.localeCompare(b.startedAt)).at(-1)
  return running ? (
    <WorkoutEditor w={running} workouts={workouts} exercises={exercises} />
  ) : (
    <Idle
      last={workouts.reduce<Workout | undefined>((a, w) => (!a || w.startedAt > a.startedAt ? w : a), undefined)}
      plans={plans}
      exercises={exercises}
    />
  )
}

function Idle({ last, plans, exercises }: { last?: Workout; plans: Plan[]; exercises: Exercise[] }) {
  const [choosing, setChoosing] = useState(false)
  const start = (plan?: Plan) =>
    db.workouts.add({
      id: newId(),
      startedAt: nowIso(),
      planName: plan?.name,
      exercises: plan ? planExercises(plan, exercises) : [],
      updatedAt: nowIso(),
    })
  const row = 'flex min-h-11 w-full flex-col items-start px-4 py-2.5 text-left active:bg-separator'
  return (
    <>
      <h1 className={`mt-2 mb-4 ${title}`}>Training</h1>
      <section className="rounded-xl bg-card px-4 py-6 text-center text-label-2">
        {last
          ? `Letztes Training: ${last.planName ? `${last.planName}, ` : ''}${formatDate(last.startedAt)}, ${formatTime(last.startedAt)} Uhr · ${formatDuration(last.durationSec ?? 0)}`
          : 'Noch kein Training gespeichert.'}
      </section>
      {/* thumb zone, above the tab bar */}
      <div className="fixed inset-x-4 bottom-[calc(49px+env(safe-area-inset-bottom)+16px)] mx-auto max-w-lg">
        <button onClick={() => (plans.length ? setChoosing(true) : start())} className={primary}>
          Training starten
        </button>
      </div>

      {choosing && (
        <Sheet title="Trainingstag wählen" onClose={() => setChoosing(false)}>
          <ul className="overflow-hidden rounded-xl bg-card">
            {sortPlans(plans).map((p) => (
              <li key={p.id} className="border-b-[0.5px] border-separator">
                <button onClick={() => start(p)} className={row}>
                  <span className="font-semibold">{p.name}</span>
                </button>
              </li>
            ))}
            <li>
              <button onClick={() => start()} className={row}>
                <span className="font-semibold">Freies Training</span>
              </button>
            </li>
          </ul>
        </Sheet>
      )}
    </>
  )
}

type Modal =
  | { kind: 'pick'; replace?: number }
  | { kind: 'set'; ex: number; set?: SetEntry }
  | { kind: 'history'; ex: number }
  | { kind: 'end' }
  | { kind: 'time' }

/** Running workout (timer + Beenden), or a finished one being edited (onDone given). */
export function WorkoutEditor({
  w,
  workouts,
  exercises,
  onDone,
}: {
  w: Workout
  workouts: Workout[]
  exercises: Exercise[]
  onDone?: () => void
}) {
  const [now, setNow] = useState(Date.now())
  const [modal, setModal] = useState<Modal | null>(null)
  const close = () => setModal(null)

  // Timer is derived from startedAt, so it survives reloads, closing and device lock
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const elapsed = Math.max(0, (now - Date.parse(w.startedAt)) / 1000)

  const setExercises = (list: WorkoutExercise[]) => saveWorkout({ ...w, exercises: list })
  const updateEx = (i: number, f: (x: WorkoutExercise) => WorkoutExercise) =>
    setExercises(w.exercises.map((x, j) => (j === i ? f(x) : x)))
  const last = (x: WorkoutExercise) => lastTime(workouts, x.exerciseId, w.startedAt)
  const sums = Object.entries(muscleSets([w])).sort((a, b) => b[1] - a[1])

  function pick(e: Exercise) {
    const copy = { exerciseId: e.id, name: e.name, muscles: e.muscles }
    if (modal?.kind === 'pick' && modal.replace !== undefined) updateEx(modal.replace, (x) => ({ ...x, ...copy }))
    else setExercises([...w.exercises, { ...copy, sets: [] }])
    close()
  }

  function replace(i: number) {
    const x = w.exercises[i]
    if (x.sets.length && !confirm(`„${x.name}“ ersetzen? Die ${x.sets.length} Sätze bleiben erhalten und zählen dann für die neue Übung.`)) return
    setModal({ kind: 'pick', replace: i })
  }

  function remove(i: number) {
    const x = w.exercises[i]
    if (x.sets.length && !confirm(`„${x.name}“ mit ${x.sets.length} Sätzen aus dem Training entfernen?`)) return
    setExercises(w.exercises.filter((_, j) => j !== i))
  }

  function saveSet(i: number, s: SetEntry) {
    updateEx(i, (x) => ({
      ...x,
      sets: x.sets.some((y) => y.id === s.id) ? x.sets.map((y) => (y.id === s.id ? s : y)) : [...x.sets, s],
    }))
    close()
  }

  function deleteSet(i: number, id: string) {
    updateEx(i, (x) => ({ ...x, sets: x.sets.filter((y) => y.id !== id) }))
    close()
  }

  return (
    <>
      {onDone ? (
        <header className="mt-2 mb-4 flex items-end justify-between">
          <div>
            <button onClick={() => setModal({ kind: 'time' })} className="-my-2 min-h-11 text-[15px] text-accent">
              {formatTime(w.startedAt)} Uhr · {formatDuration(w.durationSec ?? 0)} · Zeit ändern
            </button>
            <h1 className={title}>{w.planName ?? formatDate(w.startedAt)}</h1>
          </div>
          <button onClick={onDone} className="min-h-11 px-1 font-semibold text-accent">
            Fertig
          </button>
        </header>
      ) : (
        <header className="mt-2 mb-4 flex items-end justify-between">
          <div>
            <p className="text-[15px] text-label-2">
              {w.planName ? `${w.planName} · seit` : 'Training seit'} {formatTime(w.startedAt)} Uhr
            </p>
            <p className={`${title} text-orange tabular-nums`} role="timer" aria-label="Trainingsdauer">
              {formatDuration(elapsed)}
            </p>
          </div>
          <button onClick={() => setModal({ kind: 'end' })} className="min-h-11 px-1 font-semibold text-accent">
            Beenden
          </button>
        </header>
      )}

      {sums.length > 0 && (
        <section aria-label="Sätze pro Muskelgruppe" className="mb-4 flex flex-wrap gap-2">
          {sums.map(([id, n]) => (
            <span key={id} className="rounded-full bg-card px-3 py-1 text-[15px]">
              {muscleLabel(id)} <span className="font-semibold tabular-nums">{formatDe(n)}</span>
            </span>
          ))}
        </section>
      )}

      <div className="space-y-4">
        {w.exercises.length === 0 && (
          <p className="rounded-xl bg-card px-4 py-6 text-center text-label-2">Noch keine Übung. Füge unten die erste hinzu.</p>
        )}
        {w.exercises.map((x, i) => {
          const l = last(x)
          let n = 0
          return (
            <section key={i} className="overflow-hidden rounded-xl bg-card">
              <div className="px-4 pt-3">
                <h2 className="text-[20px] font-semibold">{x.name}</h2>
                <p className="text-[13px] text-label-2">{musclesText(x.muscles)}</p>
                <LastLine last={l} />
              </div>

              {x.sets.length > 0 && (
                <ul className="mt-2">
                  {x.sets.map((s) => (
                    <li key={s.id} className="border-t-[0.5px] border-separator">
                      <button
                        onClick={() => setModal({ kind: 'set', ex: i, set: s })}
                        className="flex min-h-11 w-full items-center gap-3 px-4 text-left active:bg-separator"
                      >
                        <span className="w-12 text-[15px] text-label-2">{s.warmup ? 'Aufw.' : `Satz ${++n}`}</span>
                        <span className="tabular-nums">{setText(s)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex border-t-[0.5px] border-separator text-[15px]">
                <button onClick={() => setModal({ kind: 'history', ex: i })} className="min-h-11 flex-1 text-accent">
                  Verlauf
                </button>
                <button onClick={() => replace(i)} className="min-h-11 flex-1 text-accent">
                  Ersetzen
                </button>
                <button onClick={() => remove(i)} className="min-h-11 flex-1 text-red">
                  Entfernen
                </button>
              </div>
              <div className="px-4 pb-4">
                <button
                  onClick={() => setModal({ kind: 'set', ex: i })}
                  className="h-12 w-full rounded-xl bg-bg font-semibold text-accent active:opacity-60"
                >
                  + Satz hinzufügen
                </button>
              </div>
            </section>
          )
        })}
      </div>

      <button onClick={() => setModal({ kind: 'pick' })} className={`mt-4 ${primary}`}>
        + Übung hinzufügen
      </button>

      {onDone && (
        <button
          onClick={async () => {
            if (!confirm('Dieses Training löschen? Das lässt sich nicht rückgängig machen.')) return
            await db.workouts.delete(w.id)
            onDone()
          }}
          className="mt-3 min-h-11 w-full rounded-xl bg-card text-red"
        >
          Training löschen
        </button>
      )}

      {modal?.kind === 'pick' && (
        <PickSheet
          exercises={exercises}
          title={modal.replace !== undefined ? 'Übung ersetzen' : 'Übung hinzufügen'}
          onPick={pick}
          onClose={close}
        />
      )}
      {modal?.kind === 'set' && (
        <SetSheet
          x={w.exercises[modal.ex]}
          set={modal.set}
          last={last(w.exercises[modal.ex])}
          onSave={(s) => saveSet(modal.ex, s)}
          onDelete={(id) => deleteSet(modal.ex, id)}
          onClose={close}
        />
      )}
      {modal?.kind === 'history' && <HistorySheet x={w.exercises[modal.ex]} workouts={workouts} onClose={close} />}
      {modal?.kind === 'end' && <EndSheet w={w} onClose={close} />}
      {modal?.kind === 'time' && <TimeSheet w={w} onClose={close} />}
    </>
  )
}

function LastLine({ last }: { last?: LastTime }) {
  if (!last) return <p className="mt-1 text-[15px] text-label-2">Noch nie trainiert.</p>
  const sets = workingSets(last.sets)
  return (
    <p className="mt-1 text-[15px] text-label-2">
      Zuletzt {formatDate(last.startedAt)}: {plural(sets.length, 'Satz', 'Sätze')}
      {sets.length > 0 && ` · ${sets.map(setText).join(', ')}`}
    </p>
  )
}

function PickSheet({
  exercises,
  title,
  onPick,
  onClose,
}: {
  exercises: Exercise[]
  title: string
  onPick: (e: Exercise) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const active = exercises.filter((e) => !e.archived)
  const list = active.filter((e) => e.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'de'))

  return (
    <Sheet title={title} onClose={onClose}>
      {active.length === 0 ? (
        <p className="text-center text-label-2">
          Noch keine Übungen angelegt.{' '}
          <a href="#uebungen" className="font-semibold text-accent">
            Zu den Übungen
          </a>
        </p>
      ) : (
        <>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Suchen"
            aria-label="Übungen suchen"
            className="h-11 w-full rounded-xl bg-card px-4 outline-none placeholder:text-label-2 focus-visible:ring-2 focus-visible:ring-accent"
          />
          <ul className="overflow-hidden rounded-xl bg-card">
            {list.map((e) => (
              <li key={e.id} className="border-b-[0.5px] border-separator last:border-0">
                <button onClick={() => onPick(e)} className="flex min-h-11 w-full flex-col items-start px-4 py-2.5 text-left active:bg-separator">
                  <span>{e.name}</span>
                  <span className="text-[15px] text-label-2">{musclesText(e.muscles)}</span>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="px-4 py-6 text-center text-label-2">Keine Treffer für „{query.trim()}“.</li>}
          </ul>
        </>
      )}
    </Sheet>
  )
}

function SetSheet({
  x,
  set,
  last,
  onSave,
  onDelete,
  onClose,
}: {
  x: WorkoutExercise
  set?: SetEntry
  last?: LastTime
  onSave: (s: SetEntry) => void
  onDelete: (id: string) => void
  onClose: () => void
}) {
  const init = set ?? prefill(x.sets, last)
  const [kg, setKg] = useState(init.weightKg)
  const [reps, setReps] = useState(init.reps)
  const [warmup, setWarmup] = useState(set?.warmup ?? false)
  const nextNo = workingSets(x.sets).length + 1
  const stepBtn = 'flex size-11 items-center justify-center rounded-full bg-bg text-[24px] font-medium text-accent active:opacity-50 disabled:opacity-30'

  return (
    <Sheet title={set ? 'Satz bearbeiten' : warmup ? `${x.name}: Aufwärmsatz` : `${x.name}: Satz ${nextNo}`} onClose={onClose}>
      <LastLine last={last} />

      <section>
        <h3 className={caption}>Gewicht</h3>
        <WeightWheel value={kg} onChange={setKg} />
      </section>

      <section>
        <h3 className={caption} id="reps-label">
          Wiederholungen
        </h3>
        <div className="flex items-center justify-between rounded-xl bg-card px-3 py-2">
          <button onClick={() => setReps(reps - 1)} disabled={reps <= 1} aria-label="Eine Wiederholung weniger" className={stepBtn}>
            −
          </button>
          <output aria-labelledby="reps-label" aria-live="polite" className="text-[34px] font-semibold tabular-nums">
            {reps}
          </output>
          <button onClick={() => setReps(reps + 1)} disabled={reps >= 100} aria-label="Eine Wiederholung mehr" className={stepBtn}>
            +
          </button>
        </div>
      </section>

      <label className="flex min-h-11 items-center justify-between rounded-xl bg-card px-4">
        <span>Aufwärmsatz</span>
        {/* `switch` renders the native iOS switch in Safari 17.4+, a checkbox elsewhere */}
        <input type="checkbox" {...{ switch: "" }} checked={warmup} onChange={(e) => setWarmup(e.target.checked)} className="size-6 accent-[var(--accent)]" />
      </label>

      <button onClick={() => onSave({ id: set?.id ?? newId(), weightKg: kg, reps, warmup: warmup || undefined })} className={primary}>
        {set ? 'Änderungen sichern' : 'Satz speichern'}
      </button>
      {set && (
        <button onClick={() => confirm('Diesen Satz löschen?') && onDelete(set.id)} className="min-h-11 w-full text-red">
          Satz löschen
        </button>
      )}
    </Sheet>
  )
}

function EndSheet({ w, onClose }: { w: Workout; onClose: () => void }) {
  const [end] = useState(() => new Date())
  const durationSec = Math.round((end.getTime() - Date.parse(w.startedAt)) / 1000)
  const sets = w.exercises.reduce((a, x) => a + workingSets(x.sets).length, 0)
  const sums = Object.entries(muscleSets([w])).sort((a, b) => b[1] - a[1])

  const finish = () => saveWorkout({ ...w, endedAt: end.toISOString(), durationSec })
  const discard = () => confirm('Training verwerfen? Alle Sätze dieses Trainings werden gelöscht.') && db.workouts.delete(w.id)

  const row = 'flex justify-between border-b-[0.5px] border-separator px-4 py-2.5 last:border-0'
  return (
    <Sheet title="Training beenden" onClose={onClose}>
      <dl className="overflow-hidden rounded-xl bg-card">
        <div className={row}>
          <dt>Start</dt>
          <dd className="text-label-2">
            {formatDate(w.startedAt)}, {formatTime(w.startedAt)} Uhr
          </dd>
        </div>
        <div className={row}>
          <dt>Dauer</dt>
          <dd className="text-label-2 tabular-nums">{formatDuration(durationSec)}</dd>
        </div>
        <div className={row}>
          <dt>Übungen</dt>
          <dd className="text-label-2">{w.exercises.length}</dd>
        </div>
        <div className={row}>
          <dt>Arbeitssätze</dt>
          <dd className="text-label-2">{sets}</dd>
        </div>
      </dl>

      {sums.length > 0 && (
        <section>
          <h3 className={caption}>Sätze pro Muskelgruppe</h3>
          <ul className="overflow-hidden rounded-xl bg-card">
            {sums.map(([id, n]) => (
              <li key={id} className={row}>
                <span>{muscleLabel(id)}</span>
                <span className="font-semibold tabular-nums">{formatDe(n)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <button onClick={finish} className={primary}>
        Training beenden und speichern
      </button>
      <button onClick={discard} className="min-h-11 w-full text-red">
        Training verwerfen
      </button>
    </Sheet>
  )
}

/** "2026-11-20T18:15" in local time, the value format of <input type="datetime-local"> */
const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function TimeSheet({ w, onClose }: { w: Workout; onClose: () => void }) {
  const d = w.durationSec ?? 0
  const [start, setStart] = useState(toLocalInput(w.startedAt))
  const [h, setH] = useState(String(Math.floor(d / 3600)))
  const [m, setM] = useState(String(Math.floor((d % 3600) / 60)))
  const [tried, setTried] = useState(false)

  const t = Date.parse(start) // no offset in the string = local time
  const durationSec = Number(h) * 3600 + Number(m) * 60
  const error = Number.isNaN(t)
    ? 'Bitte Datum und Uhrzeit angeben.'
    : !Number.isInteger(durationSec) || durationSec <= 0 || durationSec > 24 * 3600 || Number(m) > 59
      ? 'Bitte eine Dauer zwischen 1 Minute und 24 Stunden angeben.'
      : null

  function save() {
    setTried(true)
    if (error) return
    saveWorkout({ ...w, startedAt: new Date(t).toISOString(), durationSec, endedAt: new Date(t + durationSec * 1000).toISOString() })
    onClose()
  }

  const field = 'h-11 w-full rounded-xl bg-card px-4 outline-none focus-visible:ring-2 focus-visible:ring-accent'
  return (
    <Sheet title="Zeit ändern" onClose={onClose} action={{ label: 'Sichern', onClick: save }}>
      <label className="block">
        <span className={`block ${caption}`}>Start</span>
        <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} className={field} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className={`block ${caption}`}>Stunden</span>
          <input type="number" inputMode="numeric" min={0} max={24} value={h} onChange={(e) => setH(e.target.value)} className={field} />
        </label>
        <label className="block">
          <span className={`block ${caption}`}>Minuten</span>
          <input type="number" inputMode="numeric" min={0} max={59} value={m} onChange={(e) => setM(e.target.value)} className={field} />
        </label>
      </div>
      {tried && error && (
        <p role="alert" className="px-4 text-[15px] text-red">
          {error}
        </p>
      )}
    </Sheet>
  )
}

function HistorySheet({ x, workouts, onClose }: { x: WorkoutExercise; workouts: Workout[]; onClose: () => void }) {
  return (
    <Sheet title={x.name} onClose={onClose}>
      <ExerciseHistory exerciseId={x.exerciseId} name={x.name} workouts={workouts} />
    </Sheet>
  )
}

/** Chart + day list for one exercise; tapping a point opens that day's sets for editing. */
export function ExerciseHistory({ exerciseId, name, workouts }: { exerciseId: string; name: string; workouts: Workout[] }) {
  const [day, setDay] = useState<HistoryPoint | null>(null)
  return (
    <>
      <Suspense fallback={<p className="text-center text-label-2">Lädt …</p>}>
        <HistoryChart points={exerciseHistory(workouts, exerciseId)} onOpen={setDay} />
      </Suspense>
      {day && <DaySheet point={day} name={name} workouts={workouts} onClose={() => setDay(null)} />}
    </>
  )
}

/** All sets of one exercise on one day (one chart point); tap a set to change or delete it. */
function DaySheet({ point, name, workouts, onClose }: { point: HistoryPoint; name: string; workouts: Workout[]; onClose: () => void }) {
  const [edit, setEdit] = useState<{ workoutId: string; exIndex: number; set: SetEntry } | null>(null)
  // read live, so edits show immediately and a stale point can't resurrect deleted sets
  const entries = point.refs.flatMap((r) => {
    const w = workouts.find((x) => x.id === r.workoutId)
    const ex = w?.exercises[r.exIndex]
    return w && ex ? [{ ...r, w, ex }] : []
  })
  const editing = edit && entries.find((e) => e.workoutId === edit.workoutId && e.exIndex === edit.exIndex)
  const update = (workoutId: string, exIndex: number, f: (x: WorkoutExercise) => WorkoutExercise) => {
    const w = workouts.find((x) => x.id === workoutId)
    if (w) saveWorkout({ ...w, exercises: w.exercises.map((x, i) => (i === exIndex ? f(x) : x)) })
  }

  return (
    <Sheet title={`${name} · ${formatDate(point.startedAt)} ${new Date(point.startedAt).getFullYear()}`} onClose={onClose}>
      {entries.map((e) => {
        let n = 0
        return (
          <section key={`${e.workoutId}-${e.exIndex}`}>
            {entries.length > 1 && (
              <h3 className={caption}>
                {e.w.planName ?? 'Training'}, {formatTime(e.w.startedAt)} Uhr
              </h3>
            )}
            <ul className="overflow-hidden rounded-xl bg-card">
              {e.ex.sets.map((s) => (
                <li key={s.id} className="border-b-[0.5px] border-separator last:border-0">
                  <button
                    onClick={() => setEdit({ workoutId: e.workoutId, exIndex: e.exIndex, set: s })}
                    className="flex min-h-11 w-full items-center gap-3 px-4 text-left active:bg-separator"
                  >
                    <span className="w-14 text-[15px] text-label-2">{s.warmup ? 'Aufw.' : `Satz ${++n}`}</span>
                    <span className="flex-1 tabular-nums">{setText(s)}</span>
                    <span aria-hidden="true" className="text-label-2">
                      ›
                    </span>
                  </button>
                </li>
              ))}
              {e.ex.sets.length === 0 && <li className="px-4 py-4 text-center text-label-2">Keine Sätze mehr.</li>}
            </ul>
          </section>
        )
      })}
      {edit && editing && (
        <SetSheet
          x={editing.ex}
          set={edit.set}
          onSave={(s) => {
            update(edit.workoutId, edit.exIndex, (x) => ({ ...x, sets: x.sets.map((y) => (y.id === s.id ? s : y)) }))
            setEdit(null)
          }}
          onDelete={(id) => {
            update(edit.workoutId, edit.exIndex, (x) => ({ ...x, sets: x.sets.filter((y) => y.id !== id) }))
            setEdit(null)
          }}
          onClose={() => setEdit(null)}
        />
      )}
    </Sheet>
  )
}
