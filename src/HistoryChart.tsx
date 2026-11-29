import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDate, formatDe, type HistoryPoint } from './calc'

const MODES = [
  { id: 'volume', short: 'Volumen', title: 'Volumen pro Tag (kg × Wdh.)', unit: 'kg' },
  { id: 'weight', short: 'Gewicht', title: 'Arbeitsgewicht (schwerster Satz)', unit: 'kg' },
  { id: 'e1rm', short: '1RM', title: 'Geschätztes 1RM (Epley)', unit: 'kg' },
] as const

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: '2-digit' })
const longDate = (iso: string) => `${formatDate(iso)} ${new Date(iso).getFullYear()}`

/** Tapping a point (or a row below) opens that day's sets via onOpen. */
export default function HistoryChart({ points, onOpen }: { points: HistoryPoint[]; onOpen: (p: HistoryPoint) => void }) {
  const [modeId, setModeId] = useState<(typeof MODES)[number]['id']>('volume')
  const mode = MODES.find((m) => m.id === modeId)!

  if (points.length === 0) return <p className="text-center text-label-2">Noch keine Arbeitssätze für diese Übung.</p>

  return (
    <>
      <div role="group" aria-label="Kennzahl" className="flex rounded-lg bg-fill p-0.5">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setModeId(m.id)}
            aria-pressed={m.id === modeId}
            className={`h-9 flex-1 rounded-md text-[15px] font-medium ${m.id === modeId ? 'bg-seg shadow-sm' : 'text-label-2'}`}
          >
            {m.short}
          </button>
        ))}
      </div>

      <section className="rounded-xl bg-card p-4">
        <h3 className="mb-3 font-semibold">{mode.title}</h3>
        {points.length < 2 ? (
          <p className="text-label-2">Ab zwei Trainings erscheint hier der Verlauf.</p>
        ) : (
          <div className="h-56">
            <ResponsiveContainer>
              <LineChart
                data={points}
                margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                className="cursor-pointer"
                onClick={(state) => {
                  const p = points[Number(state?.activeTooltipIndex)]
                  if (p) onOpen(p)
                }}
              >
                <CartesianGrid stroke="var(--separator)" vertical={false} />
                <XAxis
                  dataKey="startedAt"
                  tickFormatter={shortDate}
                  tick={{ fill: 'var(--label-2)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={16}
                />
                <YAxis
                  width={44}
                  tickFormatter={formatDe}
                  tick={{ fill: 'var(--label-2)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  cursor={{ stroke: 'var(--label-2)', strokeWidth: 1 }}
                  contentStyle={{ background: 'var(--card)', border: '0.5px solid var(--separator)', borderRadius: 10, color: 'var(--label)' }}
                  labelFormatter={(iso) => longDate(String(iso))}
                  formatter={(v) => [`${formatDe(Number(v))} ${mode.unit}`, mode.short]}
                />
                <Line
                  dataKey={mode.id}
                  stroke="var(--accent)"
                  strokeWidth={2}
                  dot={{ r: 4, fill: 'var(--accent)', stroke: 'var(--card)', strokeWidth: 2 }}
                  activeDot={{ r: 5, stroke: 'var(--card)', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Exact values per day, newest first; each row opens the day like a chart point */}
      <ul className="overflow-hidden rounded-xl bg-card text-[15px]">
        {[...points].reverse().map((p) => (
          <li key={p.day} className="border-b-[0.5px] border-separator last:border-0">
            <button onClick={() => onOpen(p)} className="flex min-h-11 w-full items-center gap-3 px-4 text-left active:bg-separator">
              <span className="flex-1">{longDate(p.startedAt)}</span>
              <span className="tabular-nums">
                {formatDe(p[mode.id])} {mode.unit}
              </span>
              <span aria-hidden="true" className="text-label-2">
                ›
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
