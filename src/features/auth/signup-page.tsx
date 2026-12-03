import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Chrome } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'

import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'

const signupSchema = z
  .object({
    displayName: z.string().min(2, 'Please enter your name'),
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type SignupValues = z.infer<typeof signupSchema>

export default function SignupPage() {
  const { signUp, signInGoogle, enterGuestMode, firebaseConfigured } = useAuth()
  const navigate = useNavigate()
  const [authError, setAuthError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
  })

  const onSubmit = async (values: SignupValues) => {
    setAuthError(null)
    setIsSubmitting(true)

    const result = await signUp(values.email, values.password, values.displayName)
    setIsSubmitting(false)

    if (result.error) {
      setAuthError(result.error)
      return
    }

    navigate(ROUTES.dashboard, { replace: true })
  }

  const onGoogleSignUp = async () => {
    setAuthError(null)
    setIsSubmitting(true)

    const result = await signInGoogle()
    setIsSubmitting(false)

    if (result.error) {
      setAuthError(result.error)
      return
    }

    navigate(ROUTES.dashboard, { replace: true })
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-semibold text-forest">
            Create your account
          </CardTitle>
          <CardDescription>
            Start planning meals and tracking your budget with BiteWise.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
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
              <Label htmlFor="displayName">Full name</Label>
              <Input
                id="displayName"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                {...register('displayName')}
              />
              {errors.displayName ? (
                <p className="text-body-sm text-danger" role="alert">
                  {errors.displayName.message}
                </p>
              ) : null}
            </div>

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
              <Label htmlFor="password">Password</Label>
              <PasswordInput
                id="password"
                autoComplete="new-password"
                placeholder="At least 6 characters"
                {...register('password')}
              />
              {errors.password ? (
                <p className="text-body-sm text-danger" role="alert">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <PasswordInput
                id="confirmPassword"
                autoComplete="new-password"
                placeholder="Repeat your password"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword ? (
                <p className="text-body-sm text-danger" role="alert">
                  {errors.confirmPassword.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || !firebaseConfigured}
              className="w-full rounded-full bg-forest hover:bg-primary-800"
            >
              {isSubmitting ? 'Creating account…' : 'Create account'}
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
            onClick={onGoogleSignUp}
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
            Already have an account?{' '}
            <Link to={ROUTES.login} className="font-medium text-primary-600 hover:underline">
              Sign in
            </Link>
          </p>

          {/* Same immediate guest entry as the login page — no detour
              back to the welcome page (2026-12-03 product decision). */}
          <Button
            type="button"
            variant="ghost"
            disabled={isSubmitting}
            onClick={() => {
              enterGuestMode()
              navigate(ROUTES.dashboard, { replace: true })
            }}
            className="w-full rounded-full text-muted-foreground hover:bg-primary-50"
          >
            Continue as guest
          </Button>

          <p className="text-center text-caption text-subtle">
            By creating an account, your BiteWise data will be stored securely in Firebase.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
