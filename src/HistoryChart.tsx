import { useLayoutEffect, useRef } from 'react'
import { CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDate, formatDe, type HistoryPoint } from './calc'

const VISIBLE = 5 // points in view; older ones are reached by scrolling left

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: '2-digit' })
const longDate = (iso: string) => `${formatDate(iso)} ${new Date(iso).getFullYear()}`

/** Volume per day; shows the latest 5 days, scroll left for older ones. Tapping a point (or a row) opens that day via onOpen. */
export default function HistoryChart({ points, onOpen }: { points: HistoryPoint[]; onOpen: (p: HistoryPoint) => void }) {
  const scroller = useRef<HTMLDivElement>(null)

  // start at the newest points
  useLayoutEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [points.length])

  if (points.length === 0) return <p className="text-center text-label-2">Noch keine Arbeitssätze für diese Übung.</p>

  return (
    <>
      <section className="rounded-xl bg-card py-4">
        <h3 className="mb-3 px-4 font-semibold">Volumen pro Tag (kg × Wdh.)</h3>
        {points.length < 2 ? (
          <p className="px-4 text-label-2">Ab zwei Trainings erscheint hier der Verlauf.</p>
        ) : (
          <div ref={scroller} className="overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="h-56" style={{ width: `${(Math.max(points.length, VISIBLE) / VISIBLE) * 100}%` }}>
              <ResponsiveContainer>
                <LineChart
                  data={points}
                  margin={{ top: 24, right: 28, bottom: 0, left: 28 }}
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
                    interval={0}
                  />
                  {/* no axis: it would scroll away; the values sit on the points instead */}
                  <YAxis hide domain={['auto', 'auto']} />
                  <Tooltip
                    cursor={{ stroke: 'var(--label-2)', strokeWidth: 1 }}
                    contentStyle={{ background: 'var(--card)', border: '0.5px solid var(--separator)', borderRadius: 10, color: 'var(--label)' }}
                    labelFormatter={(iso) => longDate(String(iso))}
                    formatter={(v) => [`${formatDe(Number(v))} kg`, 'Volumen']}
                  />
                  <Line
                    dataKey="volume"
                    stroke="var(--accent)"
                    strokeWidth={2}
                    dot={{ r: 4, fill: 'var(--accent)', stroke: 'var(--card)', strokeWidth: 2 }}
                    activeDot={{ r: 5, stroke: 'var(--card)', strokeWidth: 2 }}
                    isAnimationActive={false}
                  >
                    <LabelList dataKey="volume" position="top" formatter={(v) => formatDe(Number(v))} fill="var(--label)" fontSize={12} />
                  </Line>
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </section>

      {/* Exact values per day, newest first; each row opens the day like a chart point */}
      <ul className="overflow-hidden rounded-xl bg-card text-[15px]">
        {[...points].reverse().map((p) => (
          <li key={p.day} className="border-b-[0.5px] border-separator last:border-0">
            <button onClick={() => onOpen(p)} className="flex min-h-11 w-full items-center gap-3 px-4 text-left active:bg-separator">
              <span className="flex-1">{longDate(p.startedAt)}</span>
              <span className="tabular-nums">{formatDe(p.volume)} kg</span>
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
