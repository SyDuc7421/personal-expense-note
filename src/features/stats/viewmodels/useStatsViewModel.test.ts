import { act } from '@testing-library/react'
import type { Repositories } from '@/data/repositories/types'
import { createTestRepositories } from '@/data/testing'
import type { CategoryId } from '@/domain/types'
import { formatVND } from '@/lib/format'
import { renderViewModel, waitFor } from '@/test/renderViewModel'
import { useStatsViewModel } from './useStatsViewModel'

async function seed() {
  const { repos } = createTestRepositories()
  const add = (date: string, amount: number, category: CategoryId) =>
    repos.transactions.create({ type: 'expense', amount, category, note: date, date, splits: [] })
  await add('2026-12-03', 2000000, 'anuong')
  await add('2026-12-10', 1400000, 'muasam')
  await add('2026-12-12', 800000, 'dichuyen')
  await add('2026-12-20', 100000, 'giaitri')
  await add('2026-11-05', 1500000, 'anuong')
  await add('2026-11-10', 1100000, 'muasam')
  await add('2026-11-15', 900000, 'dichuyen')
  await add('2026-11-20', 5000000, 'hoadon')
  return repos
}
async function open(repos: Repositories) {
  const hook = renderViewModel(() => useStatsViewModel({ today: new Date(2026, 11, 15) }), repos)
  await waitFor(() => expect(hook.result.current.state.isLoading).toBe(false))
  return hook.result
}

test('current month: six bars, same-period numbers, category deltas', async () => {
  const result = await open(await seed())
  const s = result.current.state
  expect(s.bars.map((b) => b.month)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'])
  expect(s.bars.at(-1)).toMatchObject({ total: 4300000, selected: true })
  expect([s.currentRange, s.previousRange]).toEqual(['1–15/12', '1–15/11'])
  expect([s.current, s.previous, s.difference, s.changePercent]).toEqual([4200000, 3500000, 700000, 20])
  expect(s.categories.map((c) => [c.category, c.total, c.delta])).toEqual([
    ['anuong', 2000000, 500000], ['muasam', 1400000, 300000], ['dichuyen', 800000, -100000], ['giaitri', 100000, 0],
  ])
})

test('line points stop today for this month and run the whole previous month', async () => {
  const s = (await open(await seed())).current.state
  expect(s.points).toHaveLength(31)
  expect(s.points[14]).toEqual({ day: 15, current: 4200000, previous: 3500000 })
  expect(s.points[15]).toEqual({ day: 16, current: null, previous: 3500000 })
  expect(s.points[29].previous).toBe(8500000)
  expect(s.points[30].previous).toBeNull()
})

test('past month compares whole months; no previous spend hides the comparison', async () => {
  const result = await open(await seed())
  act(() => result.current.actions.selectMonth('2026-11'))
  await waitFor(() => expect(result.current.state.current).toBe(8500000))
  const s = result.current.state
  expect([s.hasPrevious, s.changePercent, s.showPreviousLine]).toEqual([false, null, false])
  expect(s.categories.every((c) => c.deltaLabel === null)).toBe(true)
})

test('a month without spending can be selected', async () => {
  const result = await open(await seed())
  act(() => result.current.actions.selectMonth('2026-08'))
  await waitFor(() => expect(result.current.state.bars[1].selected).toBe(true))
  expect(result.current.state.current).toBe(0)
  expect(result.current.state.categories).toEqual([])
})

test.each(['2020-01', '2026-06', '2027-01', 'abc'])('month %s outside the bars falls back to this month', async (month) => {
  const result = await open(await seed())
  act(() => result.current.actions.selectMonth('2026-11'))
  await waitFor(() => expect(result.current.state.current).toBe(8500000))
  act(() => result.current.actions.selectMonth(month))
  await waitFor(() => expect(result.current.state.current).toBe(4200000))
  expect(result.current.state.bars.filter((b) => b.selected).map((b) => b.month)).toEqual(['2026-12'])
})

test('a difference that rounds to 0% reads as under 1%', async () => {
  const { repos } = createTestRepositories()
  const add = (date: string, amount: number) =>
    repos.transactions.create({ type: 'expense', amount, category: 'khac', note: '', date, splits: [] })
  await add('2026-12-02', 1001000)
  await add('2026-11-02', 1000000)
  expect((await open(repos)).current.state.percentLabel).toBe('<1%')
})

test('nothing spent yet this month is 100% less', async () => {
  const { repos } = createTestRepositories()
  await repos.transactions.create({ type: 'expense', amount: 5000, category: 'khac', note: '', date: '2026-11-02', splits: [] })
  const s = (await open(repos)).current.state
  expect([s.difference, s.changePercent]).toEqual([-5000, -100])
})

test('expanded category lists my share of each transaction, skipping zero shares', async () => {
  const { repos } = createTestRepositories()
  const nam = await repos.friends.create('Nam')
  const add = (note: string, amount: number, owed: number) =>
    repos.transactions.create({ type: 'expense', amount, category: 'anuong', note, date: '2026-12-02', splits: owed ? [{ friendId: nam, amount: owed }] : [] })
  await add('lẩu', 600000, 450000)
  await add('trả hộ', 90000, 90000)
  const result = await open(repos)
  act(() => result.current.actions.toggleCategory('anuong'))
  expect(result.current.state.categories[0].items.map((i) => [i.note, i.amountLabel])).toEqual([['lẩu', formatVND(150000)]])
})

test('on the first day of the month the range is a single date', async () => {
  const { repos } = createTestRepositories()
  const { result } = renderViewModel(() => useStatsViewModel({ today: new Date(2027, 0, 1) }), repos)
  await waitFor(() => expect(result.current.state.isLoading).toBe(false))
  expect([result.current.state.currentRange, result.current.state.previousRange]).toEqual(['1/01', '1/12'])
})
