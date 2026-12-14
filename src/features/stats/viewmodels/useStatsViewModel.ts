import { format, getDaysInMonth, parseISO, subMonths } from 'date-fns'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { useRepositories } from '@/data/RepositoryProvider'
import { myShare } from '@/domain/balance'
import { getCategory } from '@/domain/categories'
import {
  categoryComparison,
  comparisonRange,
  cumulativeByDay,
  monthSpend,
  percentChange,
  percentLabel,
  spendThroughDay,
} from '@/domain/stats'
import type { CategoryId } from '@/domain/types'
import { formatVND, monthOf, todayISO } from '@/lib/format'
import { toTransactionListItem, type TransactionListItem } from '@/features/shared/viewmodels/transactionItems'
import { useDateLocale } from '@/features/shared/viewmodels/useDateLocale'
import { useFriends } from '@/features/shared/viewmodels/useFriends'
import { useRepoQuery } from '@/features/shared/viewmodels/useRepoQuery'

const BAR_COUNT = 6

export interface StatsBar {
  month: string
  label: string
  total: number
  totalLabel: string
  selected: boolean
}

export interface StatsPoint {
  day: number
  current: number | null
  previous: number | null
}

export interface StatsCategory {
  category: CategoryId
  icon: string
  total: number
  totalLabel: string
  delta: number
  /** null when there is nothing to compare against. */
  deltaLabel: string | null
  expanded: boolean
  items: TransactionListItem[]
}

export interface StatsViewModel {
  state: {
    isLoading: boolean
    error: unknown
    /** Oldest first. */
    bars: StatsBar[]
    monthLabel: string
    previousMonthLabel: string
    isCurrentMonth: boolean
    currentRange: string
    previousRange: string
    current: number
    currentLabel: string
    previous: number
    previousLabel: string
    hasPrevious: boolean
    difference: number
    differenceLabel: string
    changePercent: number | null
    percentLabel: string | null
    points: StatsPoint[]
    showPreviousLine: boolean
    categories: StatsCategory[]
    editingId: string | null
  }
  actions: {
    selectMonth(month: string): void
    toggleCategory(category: CategoryId): void
    openTransaction(id: string): void
    closeEditor(): void
    back(): void
  }
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const signedVND = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatVND(Math.abs(n))}`

export function useStatsViewModel(opts: { today?: Date } = {}): StatsViewModel {
  const { t } = useTranslation()
  const locale = useDateLocale()
  const { transactions } = useRepositories()
  const friends = useFriends()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [expanded, setExpanded] = useState<CategoryId | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)

  const today = todayISO(opts.today ?? new Date())
  const thisMonth = monthOf(today)
  // One month more than the bars, so the oldest bar has something to compare against.
  const months = Array.from({ length: BAR_COUNT + 1 }, (_, i) =>
    format(subMonths(parseISO(`${thisMonth}-01`), BAR_COUNT - i), 'yyyy-MM'),
  )
  const query = useRepoQuery(
    () => Promise.all(months.map((m) => transactions.listByMonth(m))),
    [transactions, thisMonth],
  )

  const requested = params.get('month')
  const selected = requested && months.slice(1).includes(requested) ? requested : thisMonth
  const index = months.indexOf(selected)
  const txs = query.data?.[index] ?? []
  const previousTxs = query.data?.[index - 1] ?? []

  const range = comparisonRange(selected, today)
  const first = parseISO(`${selected}-01`)
  const previousFirst = parseISO(`${range.previousMonth}-01`)
  const current = spendThroughDay(txs, range.currentEndDay)
  const previous = spendThroughDay(previousTxs, range.previousEndDay)
  const hasPrevious = previous > 0

  const monthLabel = (d: Date) => capitalize(format(d, 'LLLL yyyy', { locale }))
  const rangeLabel = (end: number, d: Date) => `${end === 1 ? '1' : `1–${end}`}/${format(d, 'MM')}`

  const soFar = cumulativeByDay(txs, range.currentEndDay)
  const previousDays = getDaysInMonth(previousFirst)
  const before = cumulativeByDay(previousTxs, previousDays)
  const points = Array.from({ length: Math.max(getDaysInMonth(first), previousDays) }, (_, i) => ({
    day: i + 1,
    current: soFar[i] ?? null,
    previous: before[i] ?? null,
  }))

  return {
    state: {
      isLoading: query.isLoading || friends.isLoading,
      error: query.error,
      bars: months.slice(1).map((month, i) => {
        const total = monthSpend(query.data?.[i + 1] ?? [])
        const d = parseISO(`${month}-01`)
        return {
          month,
          label: t('stats.monthShort', { n: format(d, 'M'), name: format(d, 'LLL', { locale }) }),
          total,
          totalLabel: formatVND(total),
          selected: month === selected,
        }
      }),
      monthLabel: monthLabel(first),
      previousMonthLabel: monthLabel(previousFirst),
      isCurrentMonth: selected === thisMonth,
      currentRange: rangeLabel(range.currentEndDay, first),
      previousRange: rangeLabel(range.previousEndDay, previousFirst),
      current,
      currentLabel: formatVND(current),
      previous,
      previousLabel: formatVND(previous),
      hasPrevious,
      difference: current - previous,
      differenceLabel: signedVND(current - previous),
      changePercent: percentChange(current, previous),
      percentLabel: percentLabel(current, previous),
      points,
      showPreviousLine: monthSpend(previousTxs) > 0,
      categories: categoryComparison(txs, previousTxs, range).map(({ category, total, delta }) => ({
        category,
        icon: getCategory(category).icon,
        total,
        totalLabel: formatVND(total),
        delta,
        deltaLabel: hasPrevious ? signedVND(delta) : null,
        expanded: expanded === category,
        items: txs
          .filter((tx) => tx.type === 'expense' && tx.category === category && myShare(tx) > 0)
          // My share, not the bill, so the rows add up to the category total.
          .map((tx) => ({ ...toTransactionListItem(tx, friends.names), amountLabel: formatVND(myShare(tx)) })),
      })),
      editingId,
    },
    actions: {
      selectMonth(month) {
        setExpanded(null)
        setParams({ month }, { replace: true })
      },
      toggleCategory: (category) => setExpanded((c) => (c === category ? null : category)),
      openTransaction: setEditingId,
      closeEditor: () => setEditingId(null),
      back: () => navigate('/'),
    },
  }
}
