import { LockKeyhole } from 'lucide-react'
import { Link } from 'react-router-dom'

import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface AuthPlaceholderProps {
  mode: 'login' | 'signup'
}

const COPY = {
  login: {
    title: 'Sign in',
    description: 'Account access will use Firebase Authentication in a later phase.',
    plannedItems: ['Email and password sign-in', 'Google sign-in', 'Password reset'],
  },
  signup: {
    title: 'Create an account',
    description: 'Registration will use Firebase Authentication in a later phase.',
    plannedItems: ['Email and password registration', 'Google registration', 'Guest data migration prompt'],
  },
} as const

export function AuthPlaceholder({ mode }: AuthPlaceholderProps) {
  const copy = COPY[mode]

  return (
    <div className="mx-auto w-full max-w-xl py-10 sm:py-16">
      <PageHeader title={copy.title} description={copy.description} badgeLabel="Planned" />

      <Card>
        <CardHeader className="flex-row items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
            <LockKeyhole className="size-6" aria-hidden="true" />
          </span>
          <div>
            <CardTitle>No form is active yet</CardTitle>
            <CardDescription>
              This placeholder avoids presenting an authentication flow before it is implemented.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="space-y-2 text-body-sm text-muted-foreground">
            {copy.plannedItems.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-lime-dark" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <Button asChild variant="outline" className="w-full">
            <Link to="/">Return to welcome</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
