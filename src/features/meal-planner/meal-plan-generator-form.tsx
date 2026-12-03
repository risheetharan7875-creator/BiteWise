import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle, Sparkles } from 'lucide-react'
import { useForm } from 'react-hook-form'
import type { ReactNode } from 'react'
import { z } from 'zod'

import {
  ALLERGENS,
  BUDGET_AMOUNT_MAX,
  BUDGET_AMOUNT_MIN,
  CUISINES,
  CUSTOM_ALLERGIES_MAX,
  CUSTOM_ALLERGY_NAME_MAX_LENGTH,
  DIETARY_PREFERENCES,
  FITNESS_GOALS,
  SERVINGS_MAX,
  SERVINGS_MIN,
} from '@shared/registries'
import type {
  AllergenId,
  CuisineId,
  DietaryPreferenceId,
  FitnessGoalId,
} from '@shared/types'

import { ChipInput } from '@/components/common/chip-input'
import { OptionChipGroup } from '@/components/common/option-chip-group'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

import type { MealPlanGenerationInput } from '@/services/meal-plan-api'

const customAllergyName = z
  .string()
  .trim()
  .min(1, 'Custom allergy cannot be empty.')
  .max(CUSTOM_ALLERGY_NAME_MAX_LENGTH, 'Custom allergies must be 40 characters or fewer.')
  .refine((value) => /^[a-zA-Z\s\-']+$/.test(value), {
    message: 'Custom allergies may only contain letters, spaces, hyphens and apostrophes.',
  })

const formSchema = z.object({
  budget: z.coerce
    .number()
    .min(BUDGET_AMOUNT_MIN, `Budget must be at least RM ${BUDGET_AMOUNT_MIN}.`)
    .max(BUDGET_AMOUNT_MAX, `Budget must be at most RM ${BUDGET_AMOUNT_MAX}.`),
  servings: z.coerce
    .number()
    .int('Servings must be a whole number.')
    .min(SERVINGS_MIN, `At least ${SERVINGS_MIN} serving.`)
    .max(SERVINGS_MAX, `At most ${SERVINGS_MAX} servings.`),
  goal: z.enum(FITNESS_GOALS.map((goal) => goal.id) as [FitnessGoalId, ...FitnessGoalId[]]),
  cuisine: z.enum(CUISINES.map((cuisine) => cuisine.id) as [CuisineId, ...CuisineId[]]),
  mealsPerDay: z.coerce.number().int().min(1).max(4),
  allergies: z.array(z.enum(ALLERGENS.map((a) => a.id) as [AllergenId, ...AllergenId[]])),
  customAllergies: z
    .array(customAllergyName)
    .max(CUSTOM_ALLERGIES_MAX, `At most ${CUSTOM_ALLERGIES_MAX} custom allergies.`),
  dietaryPreferences: z.array(
    z.enum(DIETARY_PREFERENCES.map((d) => d.id) as [DietaryPreferenceId, ...DietaryPreferenceId[]]),
  ),
})

type FormValues = z.output<typeof formSchema>
type FormInput = z.input<typeof formSchema>

interface MealPlanGeneratorFormProps {
  startDate: string
  onSubmit: (input: Omit<MealPlanGenerationInput, 'startDate' | 'days'>) => void
  isGenerating: boolean
}

/**
 * Small turmeric-accented heading for the generator form's sections.
 * Purely presentational: the chips and inputs keep their own labels.
 */
function FormSectionHeading({ children }: { children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-2 text-label uppercase tracking-wide text-turmeric-600">
      <span aria-hidden="true" className="size-2 rounded-full bg-turmeric-400" />
      {children}
    </h3>
  )
}

export function MealPlanGeneratorForm({
  startDate,
  onSubmit,
  isGenerating,
}: MealPlanGeneratorFormProps) {
  const {
    register,
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      budget: 150,
      servings: 2,
      goal: 'balanced_eating',
      cuisine: 'malaysian',
      mealsPerDay: 3,
      allergies: [],
      customAllergies: [],
      dietaryPreferences: [],
    },
  })

  const allergies = watch('allergies')
  const customAllergies = watch('customAllergies')
  const dietaryPreferences = watch('dietaryPreferences')

  const submit = handleSubmit((values) => {
    onSubmit({
      budget: values.budget,
      servings: values.servings,
      goal: values.goal,
      cuisine: values.cuisine,
      mealsPerDay: values.mealsPerDay,
      allergies: values.allergies,
      customAllergies: values.customAllergies,
      dietaryPreferences: values.dietaryPreferences,
    })
  })

  return (
    <Card className="rounded-2xl border-border-soft shadow-card">
      <CardHeader className="gap-2">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-turmeric-100 text-turmeric-600"
          >
            <Sparkles className="size-5" />
          </span>
          <CardTitle>Generate a seven-day plan</CardTitle>
        </div>
        <p className="text-body-sm text-muted-foreground">
          The week starting {startDate} will be replaced. Costs use BiteWise
          catalogue estimates. Never live supermarket prices.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-6" noValidate>
          <div className="space-y-4">
            <FormSectionHeading>Budget and basics</FormSectionHeading>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <label htmlFor="plan-budget" className="block text-label text-ink">
                  Week budget (MYR)
                </label>
                <Input
                  id="plan-budget"
                  type="number"
                  min={BUDGET_AMOUNT_MIN}
                  max={BUDGET_AMOUNT_MAX}
                  step="0.01"
                  {...register('budget')}
                  aria-invalid={errors.budget ? 'true' : undefined}
                />
                {errors.budget ? (
                  <p role="alert" className="text-body-sm text-danger">
                    {errors.budget.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label htmlFor="plan-servings" className="block text-label text-ink">
                  Servings per meal
                </label>
                <Input
                  id="plan-servings"
                  type="number"
                  min={SERVINGS_MIN}
                  max={SERVINGS_MAX}
                  {...register('servings')}
                  aria-invalid={errors.servings ? 'true' : undefined}
                />
                {errors.servings ? (
                  <p role="alert" className="text-body-sm text-danger">
                    {errors.servings.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label htmlFor="plan-meals" className="block text-label text-ink">
                  Meals per day
                </label>
                <select
                  id="plan-meals"
                  {...register('mealsPerDay')}
                  className="h-10 w-full rounded-lg border border-input bg-white px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                >
                  <option value={1}>1 · breakfast</option>
                  <option value={2}>2 · breakfast + lunch</option>
                  <option value={3}>3 · breakfast, lunch, dinner</option>
                  <option value={4}>4 · all slots (includes snack)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="plan-cuisine" className="block text-label text-ink">
                  Cuisine
                </label>
                <select
                  id="plan-cuisine"
                  {...register('cuisine')}
                  className="h-10 w-full rounded-lg border border-input bg-white px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                >
                  {CUISINES.map((cuisine) => (
                    <option key={cuisine.id} value={cuisine.id}>
                      {cuisine.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="plan-goal" className="block text-label text-ink">
                  Goal
                </label>
                <select
                  id="plan-goal"
                  {...register('goal')}
                  className="h-10 w-full rounded-lg border border-input bg-white px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                >
                  {FITNESS_GOALS.map((goal) => (
                    <option key={goal.id} value={goal.id}>
                      {goal.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-border-soft bg-canvas/60 p-4">
            <FormSectionHeading>Allergies and preferences</FormSectionHeading>
            <div className="grid gap-6 md:grid-cols-2">
              <OptionChipGroup
                label="Allergies"
                options={ALLERGENS}
                selected={allergies}
                onChange={(selected) => setValue('allergies', selected)}
              />
              <OptionChipGroup
                label="Dietary preferences"
                options={DIETARY_PREFERENCES}
                selected={dietaryPreferences}
                onChange={(selected) => setValue('dietaryPreferences', selected)}
              />
            </div>

            <ChipInput
              id="plan-custom-allergies"
              label="Other allergies"
              values={customAllergies}
              onChange={(values) =>
                setValue('customAllergies', values, { shouldValidate: true })
              }
              placeholder="e.g. banana, avocado"
              error={errors.customAllergies?.message}
              errorId="plan-custom-allergies-error"
            />
          </div>

          <Button
            type="submit"
            variant="chilli"
            size="lg"
            disabled={isGenerating}
            className="w-full sm:w-auto"
          >
            {isGenerating ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                Building your week…
              </>
            ) : (
              <>
                <Sparkles aria-hidden="true" />
                Generate meal plan
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
