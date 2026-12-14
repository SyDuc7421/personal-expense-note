import { useTranslation } from 'react-i18next'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { formatVND } from '@/lib/format'
import type { StatsPoint } from '../viewmodels/useStatsViewModel'

interface Props {
  points: StatsPoint[]
  currentName: string
  previousName: string
  showPrevious: boolean
}

/** Running total by day of month: the selected month (solid) against the month before (dashed). */
export function CumulativeChart({ points, currentName, previousName, showPrevious }: Props) {
  const { t } = useTranslation()
  const animate = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  // A single point draws no line segment, so show it as a dot (first day of the month).
  const singlePoint = points.filter((p) => p.current !== null).length === 1

  return (
    <section>
      <h3 className="pb-1 text-sm font-semibold text-muted-foreground uppercase">{t('stats.cumulative')}</h3>
      <ul className="flex flex-wrap gap-x-4 pb-2 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-primary" aria-hidden />
          {currentName}
        </li>
        {showPrevious && (
          <li className="flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-muted-foreground" aria-hidden />
            {previousName}
          </li>
        )}
      </ul>
      <div className="h-40 [&_*]:outline-none" role="img" aria-label={t('stats.cumulative')}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 8 }} accessibilityLayer={false}>
            <XAxis dataKey="day" ticks={[1, 5, 10, 15, 20, 25, 30]} interval={0} tickLine={false} fontSize={12} stroke="var(--muted-foreground)" />
            <Line
              dataKey="current"
              name={currentName}
              stroke="var(--primary)"
              strokeWidth={2}
              dot={singlePoint}
              isAnimationActive={animate}
            />
            {showPrevious && (
              <Line
                dataKey="previous"
                name={previousName}
                stroke="var(--muted-foreground)"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                isAnimationActive={animate}
              />
            )}
            <Tooltip
              formatter={(value) => formatVND(Number(value))}
              labelFormatter={(day) => String(day)}
              contentStyle={{ background: 'var(--popover)', color: 'var(--popover-foreground)', border: '1px solid var(--border)' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
