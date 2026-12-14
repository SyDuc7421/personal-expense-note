import { expect, test, type Page } from '@playwright/test'
import { expectNoHorizontalScroll } from './helpers/app'
import { expectTouchTargets } from './helpers/touchTargets'

async function addExpense(page: Page, amount: string, note: string, date: string) {
  await page.goto('/transactions')
  await page.getByRole('button', { name: 'Thêm giao dịch' }).click()
  await page.getByLabel('Số tiền (₫)').fill(amount)
  await page.getByLabel('Ghi chú').fill(note)
  await page.getByLabel('Ngày').fill(date)
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
}

test('overview opens statistics; pick last month and open a category', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-15T12:00:00+07:00'))
  await addExpense(page, '120000', 'cơm trưa', '2026-12-10')
  await addExpense(page, '100000', 'phở', '2026-11-12')
  await addExpense(page, '10000', 'grab', '2026-11-12')
  await page.goto('/')
  await page.getByRole('button', { name: /Chi tháng này/ }).click()
  await expect(page).toHaveURL(/\/stats$/)
  await expect(page.getByText('Tiêu nhiều hơn')).toBeVisible()
  await expectNoHorizontalScroll(page)
  await expectTouchTargets(page)
  await expect(page.getByRole('link', { name: 'Tổng quan' })).toHaveAttribute('aria-current', 'page')
  // Spent only last month: listed at 0, with nothing to open.
  await expect(page.getByRole('button', { name: /Di chuyển/ })).toBeDisabled()

  await page.getByRole('button', { name: /^T11/ }).click()
  await expect(page).toHaveURL(/month=2026-11/)
  await page.getByRole('button', { name: /Ăn uống/ }).click()
  await page.getByRole('button', { name: /phở/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Sửa giao dịch')
})

test('first day of the month shows a dot; an empty past month does not say "this month"', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-01T12:00:00+07:00'))
  await addExpense(page, '80000', 'cafe', '2027-01-01')
  await page.goto('/stats')
  await expect(page.locator('.recharts-line-dot')).toHaveCount(1)
  await page.getByRole('button', { name: /^T10/ }).click()
  await expect(page.getByText('Không có khoản chi trong tháng.')).toBeVisible()
})
