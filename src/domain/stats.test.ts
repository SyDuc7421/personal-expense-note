import {
  categoryComparison,
  comparisonRange,
  cumulativeByDay,
  monthSpend,
  percentChange,
  percentLabel,
  spendByCategory,
  spendThroughDay,
  totalOwedToMe,
} from './stats'
import type { TransactionWithDebts } from './types'

const base = { createdAt: '', updatedAt: '', deletedAt: null, note: '', date: '2026-10-01' }
const tx = (amount: number, category: TransactionWithDebts['category'], owed = 0, type: 'expense' | 'income' = 'expense'): TransactionWithDebts => ({
  ...base, id: `${amount}${category}${type}`, type, amount, category,
  debts: owed ? [{ ...base, id: 'd', transactionId: 'x', friendId: 'f', amount: owed }] : [],
})

const txs = [tx(600000, 'anuong', 450000), tx(35000, 'anuong'), tx(50000, 'dichuyen', 50000), tx(100000, 'giaitri'), tx(5000000, 'thunhap', 0, 'income')]

test('monthSpend sums myShare of expenses only', () => {
  expect(monthSpend(txs)).toBe(150000 + 35000 + 0 + 100000)
})

test('spendByCategory groups myShare, sorted desc, zeros dropped', () => {
  expect(spendByCategory(txs)).toEqual([
    { category: 'anuong', total: 185000 },
    { category: 'giaitri', total: 100000 },
  ])
})

test('percentChange', () => {
  expect(percentChange(120, 100)).toBe(20)
  expect(percentChange(50, 100)).toBe(-50)
  expect(percentChange(50, 0)).toBeNull()
})

test('totalOwedToMe sums positive balances', () => {
  expect(totalOwedToMe([50000, -20000, 100000, 0])).toBe(150000)
})

const on = (date: string, amount: number, category: TransactionWithDebts['category'] = 'anuong', owed = 0) =>
  ({ ...tx(amount, category, owed), id: `${date}${amount}${category}`, date })

test.each([
  ['2026-12', '2026-12-15', { previousMonth: '2026-11', currentEndDay: 15, previousEndDay: 15 }],
  ['2026-03', '2026-03-31', { previousMonth: '2026-02', currentEndDay: 31, previousEndDay: 28 }],
  ['2026-11', '2026-12-15', { previousMonth: '2026-10', currentEndDay: 30, previousEndDay: 31 }],
  ['2027-01', '2027-01-05', { previousMonth: '2026-12', currentEndDay: 5, previousEndDay: 5 }],
])('comparisonRange %s at %s', (month, today, expected) => {
  expect(comparisonRange(month, today)).toEqual(expected)
})

test('spendThroughDay ignores later days', () => {
  expect(spendThroughDay([on('2026-12-15', 100), on('2026-12-16', 50)], 15)).toBe(100)
})

test('cumulativeByDay carries the total over empty days', () => {
  expect(cumulativeByDay([on('2026-12-01', 100), on('2026-12-03', 50), on('2026-12-09', 7)], 4)).toEqual([100, 100, 150, 150])
})

test('categoryComparison: month total, same-period delta, previous-only kept, zero share dropped', () => {
  const range = { previousMonth: '2026-11', currentEndDay: 15, previousEndDay: 15 }
  const current = [on('2026-12-03', 200), on('2026-12-20', 30), on('2026-12-02', 90, 'giaitri', 90)]
  const previous = [on('2026-11-05', 150), on('2026-11-10', 40, 'dichuyen'), on('2026-11-20', 500, 'hoadon')]
  expect(categoryComparison(current, previous, range)).toEqual([
    { category: 'anuong', total: 230, delta: 50 },
    { category: 'dichuyen', total: 0, delta: -40 },
  ])
})

test.each([
  [120, 100, '+20%'],
  [50, 100, '−50%'],
  [100, 100, '0%'],
  [1001, 1000, '<1%'],
  [999, 1000, '<1%'],
  [5, 0, null],
])('percentLabel(%i, %i)', (current, previous, expected) => {
  expect(percentLabel(current, previous)).toBe(expected)
})
