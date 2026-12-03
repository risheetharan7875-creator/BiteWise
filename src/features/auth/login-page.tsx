import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Chrome } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'

import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type LoginValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const { signIn, signInGoogle, resetPassword, enterGuestMode, firebaseConfigured } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [authError, setAuthError] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  })

  const from = (location.state as { from?: string } | null)?.from ?? ROUTES.dashboard

  const onSubmit = async (values: LoginValues) => {
    setAuthError(null)
    setIsSubmitting(true)

    const result = await signIn(values.email, values.password)
    setIsSubmitting(false)

    if (result.error) {
      setAuthError(result.error)
      return
    }

    navigate(from, { replace: true })
  }

  const onGoogleSignIn = async () => {
    setAuthError(null)
    setIsSubmitting(true)

    const result = await signInGoogle()
    setIsSubmitting(false)

    if (result.error) {
      setAuthError(result.error)
      return
    }

    navigate(from, { replace: true })
  }

  const onForgotPassword = async () => {
    setAuthError(null)
    setResetSent(false)

    const email = getValues('email')
    if (!email) {
      setAuthError('Please enter your email address first, then click reset.')
      return
    }

    const result = await resetPassword(email)
    if (result.error) {
      setAuthError(result.error)
      return
    }

    setResetSent(true)
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-semibold text-forest">
            Welcome back
          </CardTitle>
          <CardDescription>
            Sign in to your BiteWise account to access your saved data.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {resetSent ? (
            <div
              className="rounded-lg border border-success/30 bg-success-bg p-3 text-body-sm text-success"
              role="status"
            >
              Password reset email sent. Check your inbox.
            </div>
          ) : null}

          {authError ? (
            <div
              className="rounded-lg border border-danger/30 bg-danger-bg p-3 text-body-sm text-danger"
              role="alert"
            >
              {authError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register('email')}
              />
              {errors.email ? (
                <p className="text-body-sm text-danger" role="alert">
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button
                  type="button"
                  onClick={onForgotPassword}
                  className="text-caption font-medium text-primary-600 underline-offset-4 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                placeholder="••••••••"
                {...register('password')}
              />
              {errors.password ? (
                <p className="text-body-sm text-danger" role="alert">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || !firebaseConfigured}
              className="w-full rounded-full bg-forest hover:bg-primary-800"
            >
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-border-soft" />
            <span className="text-caption text-subtle">or</span>
            <span className="h-px flex-1 bg-border-soft" />
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={onGoogleSignIn}
            disabled={isSubmitting || !firebaseConfigured}
            className="w-full rounded-full"
          >
            <Chrome className="size-4" aria-hidden="true" />
            Continue with Google
          </Button>

          {!firebaseConfigured ? (
            <p className="text-center text-caption text-warning">
              Firebase is not configured. Set VITE_FIREBASE_* variables.
            </p>
          ) : null}

          <p className="text-center text-body-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link to={ROUTES.signup} className="font-medium text-primary-600 hover:underline">
              Create one
            </Link>
          </p>

          {/* Enter the app as a guest immediately — no detour back to
              the welcome page (2026-12-03 product decision). */}
          <Button
            type="button"
            variant="ghost"
            disabled={isSubmitting}
            onClick={() => {
              enterGuestMode()
              navigate(from, { replace: true })
            }}
            className="w-full rounded-full text-muted-foreground hover:bg-primary-50"
          >
            Continue as guest
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
