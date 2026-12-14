import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Amount } from '@/components/Amount'
import { ErrorState } from '@/components/ErrorState'
import { ListSkeleton } from '@/components/ListSkeleton'
import { Button } from '@/components/ui/button'
import { useStatsViewModel, type StatsViewModel } from '../viewmodels/useStatsViewModel'
import { CategoryList } from './CategoryList'
import { CumulativeChart } from './CumulativeChart'
import { MonthBars } from './MonthBars'

function Comparison({ state }: { state: StatsViewModel['state'] }) {
  const { t } = useTranslation()
  const direction = state.difference > 0 ? 'more' : state.difference < 0 ? 'less' : 'same'
  return (
    <section className="flex flex-col gap-1 rounded-md border bg-card p-3 text-sm shadow-sm">
      <h3 className="font-semibold">{state.monthLabel}</h3>
      <div className="flex justify-between gap-2">
        <span>{t('stats.spent', { range: state.currentRange })}</span>
        <Amount label={state.currentLabel} className="font-semibold" />
      </div>
      {state.hasPrevious ? (
        <>
          <div className="flex justify-between gap-2 text-muted-foreground">
            <span>{t(state.isCurrentMonth ? 'stats.samePeriod' : 'stats.previousMonth', { range: state.previousRange })}</span>
            <Amount label={state.previousLabel} />
          </div>
          <div className="flex justify-between gap-2 border-t pt-1 font-semibold">
            <span>{t(`stats.${direction}`)}</span>
            <Amount label={`${state.differenceLabel} (${state.changePercent! > 0 ? '+' : state.changePercent! < 0 ? '−' : ''}${Math.abs(state.changePercent!)}%)`} />
          </div>
        </>
      ) : (
        <p className="text-muted-foreground">{t('stats.noComparison')}</p>
      )}
    </section>
  )
}

/** `renderEditor` is injected by the app router so this view does not import another feature's views. */
export function StatsScreen({ renderEditor }: { renderEditor: (id: string, onClose: () => void) => ReactNode }) {
  const { t } = useTranslation()
  const { state, actions } = useStatsViewModel()

  return (
    <div className="flex flex-col gap-4 px-4 pb-4">
      <div className="-ml-3 flex items-center gap-1 pt-1">
        <Button variant="ghost" size="icon" className="size-11" aria-label={t('debts.back')} onClick={actions.back}>
          <ChevronLeft className="size-5" />
        </Button>
        <h2 className="text-base font-semibold">{t('stats.title')}</h2>
      </div>
      {state.isLoading ? (
        <ListSkeleton rows={4} />
      ) : state.error ? (
        <ErrorState message={t('common.loadError')} />
      ) : (
        <>
          <MonthBars bars={state.bars} onSelect={actions.selectMonth} />
          <Comparison state={state} />
          <CumulativeChart
            points={state.points}
            currentName={state.monthLabel}
            previousName={state.previousMonthLabel}
            showPrevious={state.showPreviousLine}
          />
          <CategoryList categories={state.categories} actions={actions} />
        </>
      )}
      {state.editingId && renderEditor(state.editingId, actions.closeEditor)}
    </div>
  )
}
