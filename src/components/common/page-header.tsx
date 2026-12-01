import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: string
  description: string
  badgeLabel?: string
  className?: string
}

export function PageHeader({ title, description, badgeLabel, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        'mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between',
        className,
      )}
    >
      <div>
        <h1 className="text-h1 font-bold text-ink">{title}</h1>
        <p className="mt-2 max-w-2xl text-body-sm text-muted-foreground">{description}</p>
      </div>
      {badgeLabel ? (
        <Badge variant="warning" className="w-fit">
          {badgeLabel}
        </Badge>
      ) : null}
    </div>
  )
}
