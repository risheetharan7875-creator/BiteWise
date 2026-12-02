/**
 * Guest-to-account migration prompt (PRD §11.4 Journey D,
 * ARCHITECTURE §15).
 *
 * Shown inside the app shell after a guest signs in or signs up while
 * guest data exists. Asks the explicit permission the migration
 * requires, shows an honest record breakdown, and reports the result —
 * including skipped existing records — never clearing the guest data
 * on failure.
 */

import { Database, CheckCircle2, LoaderCircle, TriangleAlert } from 'lucide-react'
import { useState } from 'react'

import { useAuth } from '@/auth/auth-context'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { summariseGuestRecords, type MigrationSummary } from '@/services/guest-migration-service'

interface CountRow {
  label: string
  value: number
}

export function GuestMigrationPrompt() {
  const { user, pendingMigration, acceptMigration, declineMigration } = useAuth()
  const [migrating, setMigrating] = useState(false)
  const [summary, setSummary] = useState<MigrationSummary | null>(null)
  const [failureDetail, setFailureDetail] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  if (!user || dismissed || (!pendingMigration && !summary && !failed)) {
    return null
  }

  const counts = pendingMigration ? summariseGuestRecords(pendingMigration) : null
  const rows: CountRow[] = counts
    ? [
        { label: 'Saved recipes', value: counts.recipes },
        { label: 'Meal plans', value: counts.mealPlans },
        { label: 'Budgets', value: counts.budgets },
        { label: 'Expenses', value: counts.expenses },
        { label: 'Food logs', value: counts.foodLogs },
        { label: 'Nutrition goal', value: counts.nutritionGoals },
        { label: 'Cooking sessions', value: counts.cookingSessions },
        { label: 'Grocery prices', value: counts.groceryPrices },
        { label: 'Student profile', value: counts.studentProfile },
      ].filter((row) => row.value > 0)
    : []

  const importData = async () => {
    setMigrating(true)
    setFailed(false)
    try {
      const result = await acceptMigration()
      if (!result) {
        setFailureDetail(null)
        setFailed(true)
      } else if (result.verified) {
        setSummary(result)
      } else {
        setFailureDetail(result.error)
        setFailed(true)
      }
    } catch {
      setFailureDetail(null)
      setFailed(true)
    } finally {
      setMigrating(false)
    }
  }

  // Result view — the import either succeeded (guest data cleared) or
  // failed (guest data kept, retry available).
  if (summary && summary.verified) {
    return (
      <Card data-testid="guest-migration-result">
        <CardContent className="flex flex-col gap-3 py-6">
          <div className="flex items-center gap-2 text-body-sm font-medium text-ink">
            <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
            Imported {summary.written} record
            {summary.written === 1 ? '' : 's'} into your account.
          </div>
          {summary.replaced.length > 0 ? (
            <p className="text-body-sm text-muted-foreground">
              Replaced {summary.replaced.length} existing document
              {summary.replaced.length === 1 ? '' : 's'} (your account keeps a
              single nutrition goal and student profile).
            </p>
          ) : null}
          {summary.skipped.length > 0 ? (
            <p className="text-body-sm text-muted-foreground">
              Skipped {summary.skipped.length} record
              {summary.skipped.length === 1 ? '' : 's'} that already existed in
              your account — nothing was overwritten.
            </p>
          ) : null}
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDismissed(true)}
            >
              Done
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (failed) {
    return (
      <Card role="alert" data-testid="guest-migration-failed">
        <CardContent className="flex flex-col gap-3 py-6">
          <div className="flex items-center gap-2 text-body-sm font-medium text-ink">
            <TriangleAlert className="size-5 text-danger" aria-hidden="true" />
            Your guest data could not be imported.
          </div>
          <p className="text-body-sm text-muted-foreground">
            Your guest data is safe in this browser — nothing was lost. You can
            try again now or the next time you sign in.
          </p>
          {failureDetail ? (
            <p className="text-caption text-muted-foreground" role="note">
              Reason: {failureDetail}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => void importData()}
              disabled={migrating || !pendingMigration}
            >
              {migrating ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : null}
              {migrating ? 'Importing…' : 'Try again'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                declineMigration()
                setDismissed(true)
              }}
            >
              Not now
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!pendingMigration || !counts || counts.total === 0) {
    return null
  }

  return (
    <Card data-testid="guest-migration-prompt">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="size-5 text-primary-600" aria-hidden="true" />
          Import your guest data into your account?
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-body-sm text-muted-foreground">
          You have {counts.total} record{counts.total === 1 ? '' : 's'} saved in
          this browser as a guest. Importing copies them into your account so
          they follow you to any device.
        </p>
        <ul className="grid gap-1 text-body-sm text-ink sm:grid-cols-2">
          {rows.map((row) => (
            <li key={row.label} className="flex justify-between gap-4">
              <span>{row.label}</span>
              <span className="font-medium">{row.value}</span>
            </li>
          ))}
        </ul>
        <p className="text-caption text-muted-foreground">
          Anything that already exists in your account is kept and skipped —
          BiteWise never overwrites your saved records.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            onClick={() => void importData()}
            disabled={migrating}
          >
            {migrating ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : null}
            {migrating ? 'Importing…' : 'Import my guest data'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              declineMigration()
              setDismissed(true)
            }}
          >
            Not now
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
