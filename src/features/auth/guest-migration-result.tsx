/**
 * Guest-to-account migration result notice (PRD §11.4 Journey D,
 * ARCHITECTURE §15).
 *
 * The migration itself runs automatically when a guest signs in or
 * signs up — no permission prompt (2026-12-03 product decision). This
 * card only reports the honest outcome: success (with skipped /
 * replaced counts), an in-progress indicator, or a failure that kept
 * the guest data in this browser with a retry.
 */

import { CheckCircle2, LoaderCircle, TriangleAlert } from 'lucide-react'

import { useAuth } from '@/auth/auth-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export function GuestMigrationResult() {
  const {
    user,
    migrationRunning,
    migrationResult,
    retryMigration,
    dismissMigrationResult,
  } = useAuth()

  if (!user) {
    return null
  }

  if (migrationRunning) {
    return (
      <Card data-testid="guest-migration-running" role="status">
        <CardContent className="flex items-center gap-2 py-4">
          <LoaderCircle className="size-5 animate-spin text-primary-600" aria-hidden="true" />
          <p className="text-body-sm text-ink">
            Importing your guest data into your account…
          </p>
        </CardContent>
      </Card>
    )
  }

  if (!migrationResult) {
    return null
  }

  if (migrationResult.verified) {
    const written = migrationResult.written
    return (
      <Card data-testid="guest-migration-result">
        <CardContent className="flex flex-col gap-3 py-6">
          <div className="flex items-center gap-2 text-body-sm font-medium text-ink">
            <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
            Imported {written} record{written === 1 ? '' : 's'} from this browser
            into your account.
          </div>
          {migrationResult.replaced.length > 0 ? (
            <p className="text-body-sm text-muted-foreground">
              Replaced {migrationResult.replaced.length} existing document
              {migrationResult.replaced.length === 1 ? '' : 's'} (your account
              keeps a single nutrition goal and student profile).
            </p>
          ) : null}
          {migrationResult.skipped.length > 0 ? (
            <p className="text-body-sm text-muted-foreground">
              Skipped {migrationResult.skipped.length} record
              {migrationResult.skipped.length === 1 ? '' : 's'} that already
              existed in your account — nothing was overwritten.
            </p>
          ) : null}
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={dismissMigrationResult}
            >
              Done
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card role="alert" data-testid="guest-migration-failed">
      <CardContent className="flex flex-col gap-3 py-6">
        <div className="flex items-center gap-2 text-body-sm font-medium text-ink">
          <TriangleAlert className="size-5 text-danger" aria-hidden="true" />
          Your guest data could not be imported.
        </div>
        <p className="text-body-sm text-muted-foreground">
          Your guest data is safe in this browser — nothing was lost. You can
          try again below or the next time you sign in.
        </p>
        {migrationResult.error ? (
          <p className="text-caption text-muted-foreground" role="note">
            Reason: {migrationResult.error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => void retryMigration()}>
            Try again
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={dismissMigrationResult}
          >
            Not now
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
