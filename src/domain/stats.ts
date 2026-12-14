import { format, getDaysInMonth, parseISO, subMonths } from 'date-fns'
import { myShare } from './balance'
import type { CategoryId, TransactionWithDebts } from './types'

const expenses = (txs: TransactionWithDebts[]) => txs.filter((t) => t.type === 'expense')

/** Total spending I actually bear (spec 5.1: reports use myShare, never amount). */
export function monthSpend(txs: TransactionWithDebts[]): number {
  return expenses(txs).reduce((acc, t) => acc + myShare(t), 0)
}

export function spendByCategory(txs: TransactionWithDebts[]): { category: CategoryId; total: number }[] {
  const totals = new Map<CategoryId, number>()
  for (const t of expenses(txs)) totals.set(t.category, (totals.get(t.category) ?? 0) + myShare(t))
  return [...totals.entries()]
    .filter(([, total]) => total > 0)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total)
}

/** Whole-number percent change; null when there is nothing to compare against. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return Math.round(((current - previous) / previous) * 100)
}

/** percentChange with its sign; a real difference that rounds to 0 reads "<1%". */
export function percentLabel(current: number, previous: number): string | null {
  const change = percentChange(current, previous)
  if (change === null) return null
  if (change === 0) return current === previous ? '0%' : '<1%'
  return `${change > 0 ? '+' : '−'}${Math.abs(change)}%`
}

export function totalOwedToMe(balances: number[]): number {
  return balances.reduce((acc, b) => acc + Math.max(b, 0), 0)
}

export interface ComparisonRange {
  previousMonth: string
  currentEndDay: number
  previousEndDay: number
}

/**
 * Days to compare: the current month up to today against the same days of the month before;
 * a finished month against the whole month before. month = YYYY-MM, today = YYYY-MM-DD.
 */
export function comparisonRange(month: string, today: string): ComparisonRange {
  const first = parseISO(`${month}-01`)
  const previous = subMonths(first, 1)
  const isCurrent = today.startsWith(month)
  const currentEndDay = isCurrent ? Number(today.slice(8)) : getDaysInMonth(first)
  return {
    previousMonth: format(previous, 'yyyy-MM'),
    currentEndDay,
    previousEndDay: isCurrent ? Math.min(currentEndDay, getDaysInMonth(previous)) : getDaysInMonth(previous),
  }
}

const throughDay = (txs: TransactionWithDebts[], day: number) => txs.filter((t) => Number(t.date.slice(8)) <= day)

export function spendThroughDay(txs: TransactionWithDebts[], day: number): number {
  return monthSpend(throughDay(txs, day))
}

/** Element i is the spending of days 1..i+1. */
export function cumulativeByDay(txs: TransactionWithDebts[], endDay: number): number[] {
  return Array.from({ length: endDay }, (_, i) => spendThroughDay(txs, i + 1))
}

/** `total` is the whole month; `delta` compares the two ranges. */
export function categoryComparison(
  current: TransactionWithDebts[],
  previous: TransactionWithDebts[],
  range: ComparisonRange,
): { category: CategoryId; total: number; delta: number }[] {
  const byCategory = (txs: TransactionWithDebts[]) => new Map(spendByCategory(txs).map((s) => [s.category, s.total]))
  const totals = byCategory(current)
  const soFar = byCategory(throughDay(current, range.currentEndDay))
  const before = byCategory(throughDay(previous, range.previousEndDay))
  return [...new Set([...totals.keys(), ...before.keys()])]
    .map((category) => ({ category, total: totals.get(category) ?? 0, previous: before.get(category) ?? 0 }))
    .sort((a, b) => b.total - a.total || b.previous - a.previous)
    .map(({ category, total, previous }) => ({ category, total, delta: (soFar.get(category) ?? 0) - previous }))
}
