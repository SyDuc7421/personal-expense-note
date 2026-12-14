import { Bar, BarChart, Cell, ResponsiveContainer } from 'recharts'
import { cn } from '@/lib/utils'
import type { StatsBar } from '../viewmodels/useStatsViewModel'

/** The buttons under the bars are the real selector: a month with no spending has no bar to tap. */
export function MonthBars({ bars, onSelect }: { bars: StatsBar[]; onSelect: (month: string) => void }) {
  return (
    <section>
      <div className="h-32 [&_*]:outline-none" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bars} margin={{ top: 0, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <Bar
              dataKey="total"
              radius={[4, 4, 0, 0]}
              isAnimationActive={!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
              onClick={(_, index) => onSelect(bars[index].month)}
            >
              {bars.map((b) => (
                <Cell key={b.month} fill="var(--primary)" fillOpacity={b.selected ? 1 : 0.3} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-6">
        {bars.map((b) => (
          <button
            key={b.month}
            type="button"
            aria-pressed={b.selected}
            aria-label={`${b.label} ${b.totalLabel}`}
            onClick={() => onSelect(b.month)}
            className={cn('min-h-11 rounded-md text-xs', b.selected ? 'font-semibold text-primary' : 'text-muted-foreground')}
          >
            {b.label}
          </button>
        ))}
      </div>
    </section>
  )
}
