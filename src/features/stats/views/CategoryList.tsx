import { ChevronDown, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Amount } from '@/components/Amount'
import { TransactionRow } from '@/components/TransactionRow'
import type { StatsCategory, StatsViewModel } from '../viewmodels/useStatsViewModel'

interface Props {
  categories: StatsCategory[]
  actions: Pick<StatsViewModel['actions'], 'toggleCategory' | 'openTransaction'>
}

export function CategoryList({ categories, actions }: Props) {
  const { t } = useTranslation()
  return (
    <section>
      <h3 className="pb-1 text-sm font-semibold text-muted-foreground uppercase">{t('stats.categories')}</h3>
      {categories.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('stats.empty')}</p>
      ) : (
        <ul className="divide-y">
          {categories.map((c) => (
            <li key={c.category}>
              <button
                type="button"
                aria-expanded={c.items.length > 0 ? c.expanded : undefined}
                disabled={c.items.length === 0}
                onClick={() => actions.toggleCategory(c.category)}
                className="flex min-h-14 w-full items-center gap-3 py-2 text-left enabled:active:bg-muted"
              >
                <span aria-hidden>{c.icon}</span>
                <span className="min-w-0 flex-1 truncate">{t(`categories.${c.category}`)}</span>
                <span className="flex flex-col items-end">
                  <Amount label={c.totalLabel} className="font-medium" />
                  {c.deltaLabel && <Amount label={c.deltaLabel} tone="muted" className="text-xs" />}
                </span>
                {c.items.length === 0 ? (
                  <span className="size-4" aria-hidden />
                ) : c.expanded ? (
                  <ChevronDown className="size-4" aria-hidden />
                ) : (
                  <ChevronRight className="size-4" aria-hidden />
                )}
              </button>
              {c.expanded && c.items.length > 0 && (
                <ul className="-mx-4 divide-y bg-muted/40">
                  {c.items.map((item) => (
                    <li key={item.id}>
                      <TransactionRow item={item} onClick={() => actions.openTransaction(item.id)} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
