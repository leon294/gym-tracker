import { useEffect, useState } from 'react'
import { formatDe } from './calc'
import { db, nowIso, useLive } from './db'
import { MUSCLES } from './muscles'
import { caption, title } from './Training'

export default function Settings() {
  const goals = useLive(() => db.goals.toArray())
  const [persisted, setPersisted] = useState<boolean>()
  const standalone =
    matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted)
  }, [])

  // Empty = no goal; otherwise a number from 0.5 to 99 (rounded to halves), else the old value comes back
  function saveGoal(id: string, input: HTMLInputElement) {
    const old = goals?.find((g) => g.id === id)
    const text = input.value.trim()
    if (!text) {
      if (old) db.goals.delete(id)
      return
    }
    const n = Math.round(Number(text.replace(',', '.')) * 2) / 2
    if (!(n >= 0.5 && n <= 99)) {
      input.value = old ? formatDe(old.sets) : ''
      return
    }
    if (n !== old?.sets) db.goals.put({ id, sets: n, updatedAt: nowIso() })
    else input.value = formatDe(n)
  }

  const row = 'flex justify-between gap-3 border-b-[0.5px] border-separator px-4 py-2.5 last:border-0'

  return (
    <div className="space-y-6">
      <h1 className={`mt-2 ${title}`}>Einstellungen</h1>

      <section>
        <h2 className={caption}>Wochenziele · Sätze pro Muskelgruppe</h2>
        {goals && (
          <ul className="overflow-hidden rounded-xl bg-card">
            {MUSCLES.map((m) => {
              const g = goals.find((x) => x.id === m.id)
              return (
                <li key={m.id} className="flex min-h-11 items-center justify-between gap-3 border-b-[0.5px] border-separator pl-4 last:border-0">
                  <label htmlFor={`goal-${m.id}`} className="flex-1 py-2">
                    {m.label}
                  </label>
                  <input
                    id={`goal-${m.id}`}
                    key={g?.updatedAt ?? 'none'} // re-sync after save
                    defaultValue={g ? formatDe(g.sets) : ''}
                    inputMode="decimal"
                    placeholder="–"
                    onBlur={(e) => saveGoal(m.id, e.target)}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                    className="h-11 w-20 bg-transparent pr-4 text-right tabular-nums outline-none placeholder:text-label-2 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
                  />
                </li>
              )
            })}
          </ul>
        )}
        <p className="mt-1.5 px-4 text-[13px] text-label-2">
          Gewichtete Arbeitssätze pro Woche, z. B. 10 oder 12,5. Leer lassen für kein Ziel. Die Auswertung zeigt Ist gegen Ziel.
        </p>
      </section>

      <section>
        <h2 className={caption}>Speicher</h2>
        <dl className="overflow-hidden rounded-xl bg-card">
          <div className={row}>
            <dt>Auf dem Home-Bildschirm</dt>
            <dd className="text-label-2">{standalone ? 'Ja' : 'Nein'}</dd>
          </div>
          <div className={row}>
            <dt>Dauerhafter Speicher</dt>
            <dd className="text-label-2">{persisted === undefined ? 'Unbekannt' : persisted ? 'Ja' : 'Nein'}</dd>
          </div>
        </dl>
        <p className="mt-1.5 px-4 text-[13px] text-label-2">
          Die Daten liegen nur auf diesem Gerät.
          {!standalone && ' Füge die App über „Teilen → Zum Home-Bildschirm“ hinzu, sonst kann Safari die Daten nach einigen Wochen ohne Nutzung löschen.'}
        </p>
      </section>
    </div>
  )
}
