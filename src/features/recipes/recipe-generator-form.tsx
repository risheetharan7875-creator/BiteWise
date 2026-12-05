import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle, Sparkles } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import {
  ALLERGENS,
  COOKING_TIME_OPTIONS,
  CUISINES,
  CUSTOM_ALLERGIES_MAX,
  CUSTOM_ALLERGY_NAME_MAX_LENGTH,
  DISH_NAME_MAX_LENGTH,
  DIETARY_PREFERENCES,
  FITNESS_GOALS,
  RECIPE_COUNT_MAX,
  RECIPE_COUNT_MIN,
  RECIPE_COUNT_OPTIONS,
} from '@shared/registries'
import { COMMON_INGREDIENT_IDS } from '@shared/ingredient-data'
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
import { cn } from '@/lib/utils'

import type { RecipeGenerationInput } from '@/services/recipe-api'

const ingredientName = z
  .string()
  .trim()
  .min(1)
  .max(60, 'Ingredient names must be 60 characters or fewer.')

const customAllergyName = z
  .string()
  .trim()
  .min(1, 'Custom allergy cannot be empty.')
  .max(CUSTOM_ALLERGY_NAME_MAX_LENGTH, 'Custom allergies must be 40 characters or fewer.')
  .refine((value) => /^[a-zA-Z\s\-']+$/.test(value), {
    message: 'Custom allergies may only contain letters, spaces, hyphens and apostrophes.',
  })

/** Optional specific-dish steering (2026-12-05). Empty means "any dish". */
const dishName = z
  .string()
  .trim()
  .max(DISH_NAME_MAX_LENGTH, `Dish name must be ${DISH_NAME_MAX_LENGTH} characters or fewer.`)
  .refine((value) => value === '' || /^[a-zA-Z0-9\s\-'(),.]+$/.test(value), {
    message: 'Dish name may only contain letters, numbers, spaces and simple punctuation.',
  })

const formSchema = z
  .object({
    availableIngredients: z
      .array(ingredientName)
      .min(1, 'Add at least one ingredient you already have.'),
    purchasableIngredients: z.array(ingredientName).max(30),
    allergies: z.array(z.enum(ALLERGENS.map((a) => a.id) as [AllergenId, ...AllergenId[]])),
    customAllergies: z
      .array(customAllergyName)
      .max(CUSTOM_ALLERGIES_MAX, `At most ${CUSTOM_ALLERGIES_MAX} custom allergies.`),
    dietaryPreferences: z.array(
      z.enum(DIETARY_PREFERENCES.map((d) => d.id) as [DietaryPreferenceId, ...DietaryPreferenceId[]]),
    ),
    cuisine: z.enum(CUISINES.map((c) => c.id) as [CuisineId, ...CuisineId[]]),
    fitnessGoal: z.enum(FITNESS_GOALS.map((g) => g.id) as [FitnessGoalId, ...FitnessGoalId[]]),
    maxCookingMinutes: z.coerce
      .number()
      .int()
      .refine((value) => COOKING_TIME_OPTIONS.includes(value), 'Choose a cooking time option.'),
    servings: z.coerce
      .number()
      .int('Servings must be a whole number.')
      .min(1, 'At least 1 serving.')
      .max(12, 'At most 12 servings.'),
    dishName,
    /** Preset choice, or "custom" to type an exact number (2026-12-05). */
    recipeCountChoice: z.string().refine(
      (value) => value === 'custom' || RECIPE_COUNT_OPTIONS.some((count) => String(count) === value),
      'Choose a suggestion count option.',
    ),
    customRecipeCount: z.string().trim(),
  })
  .superRefine((values, ctx) => {
    if (values.recipeCountChoice !== 'custom') {
      return
    }
    const parsed = Number(values.customRecipeCount)
    if (
      values.customRecipeCount === '' ||
      !Number.isInteger(parsed) ||
      parsed < RECIPE_COUNT_MIN ||
      parsed > RECIPE_COUNT_MAX
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customRecipeCount'],
        message: `Enter a whole number between ${RECIPE_COUNT_MIN} and ${RECIPE_COUNT_MAX}.`,
      })
    }
  })

type FormValues = z.output<typeof formSchema>
type FormInput = z.input<typeof formSchema>

interface RecipeGeneratorFormProps {
  onSubmit: (input: RecipeGenerationInput) => void
  isGenerating: boolean
}

const SUGGESTIONS = COMMON_INGREDIENT_IDS.map((id) =>
  id.replace(/\b\w/g, (c) => c.toUpperCase()),
)

export function RecipeGeneratorForm({ onSubmit, isGenerating }: RecipeGeneratorFormProps) {
  const {
    setValue,
    watch,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      availableIngredients: [],
      purchasableIngredients: [],
      allergies: [],
      customAllergies: [],
      dietaryPreferences: [],
      cuisine: 'any',
      fitnessGoal: 'balanced_eating',
      maxCookingMinutes: 30,
      servings: 2,
      dishName: '',
      recipeCountChoice: '3',
      customRecipeCount: '',
    },
  })

  const availableIngredients = watch('availableIngredients')
  const purchasableIngredients = watch('purchasableIngredients')
  const allergies = watch('allergies')
  const customAllergies = watch('customAllergies')
  const dietaryPreferences = watch('dietaryPreferences')
  const recipeCountChoice = watch('recipeCountChoice')

  const submit = handleSubmit((values) => {
    const recipeCount =
      values.recipeCountChoice === 'custom'
        ? Number(values.customRecipeCount)
        : Number(values.recipeCountChoice)
    onSubmit({
      availableIngredients: values.availableIngredients.map((v) => v.trim()),
      purchasableIngredients: values.purchasableIngredients.map((v) => v.trim()),
      allergies: values.allergies,
      customAllergies: values.customAllergies,
      dietaryPreferences: values.dietaryPreferences,
      cuisine: values.cuisine,
      fitnessGoal: values.fitnessGoal,
      maxCookingMinutes: values.maxCookingMinutes,
      servings: values.servings,
      ...(values.dishName.trim() !== '' ? { dishName: values.dishName.trim() } : {}),
      recipeCount,
    })
  })

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="h-5 w-1.5 rounded-full bg-turmeric-600" />
          <CardTitle>What do you have and what do you want?</CardTitle>
        </div>
        <p className="text-body-sm text-muted-foreground">
          Everything here is optional except your available ingredients. The
          more you tell us, the better the suggestion.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-6" noValidate>
          <div className="grid gap-6 md:grid-cols-2">
            <ChipInput
              id="available-ingredients"
              label="Ingredients you have"
              description="Press Enter to add. Click suggestions to add them quickly."
              values={availableIngredients}
              onChange={(values) =>
                setValue('availableIngredients', values, { shouldValidate: true })
              }
              suggestions={SUGGESTIONS}
              placeholder="e.g. egg, rice, tofu"
              error={errors.availableIngredients?.message}
              errorId="available-ingredients-error"
            />
            <ChipInput
              id="purchasable-ingredients"
              label="Willing to purchase"
              description="Ingredients you would buy if the recipe needs them."
              values={purchasableIngredients}
              onChange={(values) => setValue('purchasableIngredients', values)}
              suggestions={SUGGESTIONS}
              placeholder="e.g. prawns, broccoli"
              error={errors.purchasableIngredients?.message}
              errorId="purchasable-ingredients-error"
            />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <OptionChipGroup
              label="Allergies"
              description="Recipes containing these are filtered out deterministically."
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
            id="custom-allergies"
            label="Other allergies"
            values={customAllergies}
            onChange={(values) =>
              setValue('customAllergies', values, { shouldValidate: true })
            }
            placeholder="e.g. banana, avocado"
            error={errors.customAllergies?.message}
            errorId="custom-allergies-error"
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <label htmlFor="cuisine" className="block text-label text-ink">
                Cuisine
              </label>
              <select
                id="cuisine"
                {...register('cuisine')}
                className="h-10 w-full rounded-md border border-input bg-surface px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {CUISINES.map((cuisine) => (
                  <option key={cuisine.id} value={cuisine.id}>
                    {cuisine.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="fitness-goal" className="block text-label text-ink">
                Food / fitness goal
              </label>
              <select
                id="fitness-goal"
                {...register('fitnessGoal')}
                className="h-10 w-full rounded-md border border-input bg-surface px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {FITNESS_GOALS.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="cooking-time" className="block text-label text-ink">
                Max cooking time
              </label>
              <select
                id="cooking-time"
                {...register('maxCookingMinutes')}
                className="h-10 w-full rounded-md border border-input bg-surface px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {COOKING_TIME_OPTIONS.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} minutes
                  </option>
                ))}
              </select>
              {errors.maxCookingMinutes ? (
                <p role="alert" className="text-body-sm text-danger">
                  {errors.maxCookingMinutes.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label htmlFor="servings" className="block text-label text-ink">
                Servings
              </label>
              <Input
                id="servings"
                type="number"
                min={1}
                max={12}
                {...register('servings')}
                aria-invalid={errors.servings ? 'true' : undefined}
              />
              {errors.servings ? (
                <p role="alert" className="text-body-sm text-danger">
                  {errors.servings.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="dish-name" className="block text-label text-ink">
                Specific dish <span className="text-subtle">(optional)</span>
              </label>
              <Input
                id="dish-name"
                type="text"
                maxLength={DISH_NAME_MAX_LENGTH}
                placeholder="e.g. nasi lemak, aglio e olio"
                {...register('dishName')}
                aria-invalid={errors.dishName ? 'true' : undefined}
              />
              {errors.dishName ? (
                <p role="alert" className="text-body-sm text-danger">
                  {errors.dishName.message}
                </p>
              ) : (
                <p className="text-caption text-subtle">
                  Know what you want to cook? Name it and every suggestion will be
                  that dish, fitted to your ingredients.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="recipe-count" className="block text-label text-ink">
                Recipe suggestions
              </label>
              <select
                id="recipe-count"
                {...register('recipeCountChoice')}
                aria-invalid={errors.recipeCountChoice ? 'true' : undefined}
                className="h-10 w-full rounded-md border border-input bg-surface px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {RECIPE_COUNT_OPTIONS.map((count) => (
                  <option key={count} value={count}>
                    {count} choices
                  </option>
                ))}
                <option value="custom">Custom number</option>
              </select>
              {recipeCountChoice === 'custom' ? (
                <div className="space-y-1.5">
                  <label htmlFor="custom-recipe-count" className="block text-label text-ink">
                    How many suggestions?
                  </label>
                  <Input
                    id="custom-recipe-count"
                    type="number"
                    min={RECIPE_COUNT_MIN}
                    max={RECIPE_COUNT_MAX}
                    placeholder={`1 to ${RECIPE_COUNT_MAX}`}
                    {...register('customRecipeCount')}
                    aria-invalid={errors.customRecipeCount ? 'true' : undefined}
                  />
                  {errors.customRecipeCount ? (
                    <p role="alert" className="text-body-sm text-danger">
                      {errors.customRecipeCount.message}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-caption text-subtle">
                  Each generate gives you several distinct recipes to pick from.
                </p>
              )}
            </div>
          </div>

          <Button
            type="submit"
            variant="chilli"
            size="lg"
            disabled={isGenerating}
            className={cn('w-full gap-2 sm:w-auto')}
          >
            {isGenerating ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                Generating recipes…
              </>
            ) : (
              <>
                <Sparkles aria-hidden="true" />
                Generate recipes
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
