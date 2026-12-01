import type { LucideIcon } from 'lucide-react'

import { PageHeader } from '@/components/common/page-header'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface FeaturePlaceholderProps {
  title: string
  description: string
  icon: LucideIcon
  plannedItems: string[]
}

/** Honest placeholder for confirmed pages whose feature logic is not built yet. */
export function FeaturePlaceholder({
  title,
  description,
  icon: Icon,
  plannedItems,
}: FeaturePlaceholderProps) {
  return (
    <section>
      <PageHeader title={title} description={description} badgeLabel="Planned" />

      <Card>
        <CardHeader className="flex-row items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
            <Icon className="size-6" aria-hidden="true" />
          </span>
          <div>
            <CardTitle>What this page will include</CardTitle>
            <p className="mt-1 text-body-sm text-muted-foreground">
              This is a foundation placeholder. No feature data is loaded or saved.
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3 sm:grid-cols-2">
            {plannedItems.map((item) => (
              <li
                key={item}
                className="flex gap-2 rounded-md border border-border-soft bg-canvas p-3 text-body-sm text-ink"
              >
                <span
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-lime-dark"
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="mt-4 flex items-center gap-2">
        <Badge variant="info">No records displayed</Badge>
        <p className="text-caption text-subtle">
          Real records will appear here only after the feature is implemented.
        </p>
      </div>
    </section>
  )
}
