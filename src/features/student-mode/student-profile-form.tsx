/**
 * Student Survival Mode profile form (Phase 6).
 *
 * The profile is a LENS over the existing modules: budget presets seed the
 * meal-plan request, equipment restricts which recipes are ever suggested,
 * experience and maximum time shape ranking. Everything maps onto existing
 * downstream state — no parallel budget or planner.
 */

import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import {
  ALLERGENS,
  CUISINES,
  CUSTOM_ALLERGIES_MAX,
  CUSTOM_ALLERGY_NAME_MAX_LENGTH,
  CUSTOM_EQUIPMENT_MAX,
  CUSTOM_EQUIPMENT_NAME_MAX_LENGTH,
  EQUIPMENT_OPTIONS,
} from '@shared/registries'
import {
  STUDENT_BUDGET_PRESETS,
  STUDENT_EXPERIENCE_LEVELS,
  STUDENT_MAX_COOK_TIME_OPTIONS,
} from '@shared/student-mode'
import type {
  AllergenId,
  CuisineId,
  EquipmentId,
  StudentBudgetPresetId,
  StudentExperienceLevel,
} from '@shared/types'

import { ChipInput } from '@/components/common/chip-input'
import { OptionChipGroup } from '@/components/common/option-chip-group'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

import type { StudentProfile } from '@shared/student-mode'

const EQUIPMENT_ENUM = EQUIPMENT_OPTIONS.map((item) => item.id) as [
  EquipmentId,
  ...EquipmentId[],
]

const EXPERIENCE_ENUM = STUDENT_EXPERIENCE_LEVELS as [
  StudentExperienceLevel,
  ...StudentExperienceLevel[],
]

const PRESET_ENUM = STUDENT_BUDGET_PRESETS.map((preset) => preset.id) as [
  StudentBudgetPresetId,
  ...StudentBudgetPresetId[],
]

const CUISINE_ENUM = CUISINES.map((cuisine) => cuisine.id) as [
  CuisineId,
  ...CuisineId[],
]

const customAllergyName = z
  .string()
  .trim()
  .min(1, 'Custom allergy cannot be empty.')
  .max(CUSTOM_ALLERGY_NAME_MAX_LENGTH, 'Custom allergies must be 40 characters or fewer.')
  .refine((value) => /^[a-zA-Z\s\-']+$/.test(value), {
    message: 'Custom allergies may only contain letters, spaces, hyphens and apostrophes.',
  })

const customEquipmentName = z
  .string()
  .trim()
  .min(1, 'Custom equipment cannot be empty.')
  .max(CUSTOM_EQUIPMENT_NAME_MAX_LENGTH, 'Custom equipment must be 40 characters or fewer.')
  .refine((value) => /^[a-zA-Z0-9\s\-'()]+$/.test(value), {
    message: 'Custom equipment contains unsupported characters.',
  })

const formSchema = z.object({
  preset: z.enum(PRESET_ENUM),
  customWeeklyBudget: z.coerce
    .number()
    .min(1, 'A custom budget must be at least RM 1.')
    .max(1000, 'A custom budget must be at most RM 1000.'),
  equipment: z
    .array(z.enum(EQUIPMENT_ENUM))
    .min(1, 'Select at least one item you own — it powers the filters.'),
  customEquipment: z
    .array(customEquipmentName)
    .max(CUSTOM_EQUIPMENT_MAX, `At most ${CUSTOM_EQUIPMENT_MAX} custom items.`),
  experience: z.enum(EXPERIENCE_ENUM),
  maxCookTimeMinutes: z.coerce
    .number()
    .refine((value) => STUDENT_MAX_COOK_TIME_OPTIONS.includes(value), {
      message: 'Choose one of the offered times.',
    }),
  allergies: z.array(
    z.enum(ALLERGENS.map((a) => a.id) as [AllergenId, ...AllergenId[]]),
  ),
  customAllergies: z
    .array(customAllergyName)
    .max(CUSTOM_ALLERGIES_MAX, `At most ${CUSTOM_ALLERGIES_MAX} custom allergies.`),
  cuisine: z.enum(CUISINE_ENUM),
})

type FormValues = z.output<typeof formSchema>
type FormInput = z.input<typeof formSchema>

interface StudentProfileFormProps {
  initial: StudentProfile
  onSave: (profile: StudentProfile) => void
  isSaving: boolean
}

export function StudentProfileForm({
  initial,
  onSave,
  isSaving,
}: StudentProfileFormProps) {
  const {
    register,
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      preset: initial.preset,
      customWeeklyBudget: initial.customWeeklyBudget,
      equipment: initial.equipment,
      customEquipment: initial.customEquipment ?? [],
      experience: initial.experience,
      maxCookTimeMinutes: initial.maxCookTimeMinutes,
      allergies: initial.allergies,
      customAllergies: initial.customAllergies ?? [],
      cuisine: initial.cuisine ?? 'any',
    },
  })

  const preset = watch('preset')
  const equipment = watch('equipment')
  const customEquipment = watch('customEquipment')
  const allergies = watch('allergies')
  const customAllergies = watch('customAllergies')

  const submit = handleSubmit((values) => {
    onSave({
      preset: values.preset,
      customWeeklyBudget: values.customWeeklyBudget,
      equipment: values.equipment,
      customEquipment: values.customEquipment,
      experience: values.experience,
      maxCookTimeMinutes: values.maxCookTimeMinutes,
      allergies: values.allergies,
      customAllergies: values.customAllergies,
      cuisine: values.cuisine,
    })
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your student profile</CardTitle>
        <p className="text-body-sm text-muted-foreground">
          Budgets are BiteWise estimates in MYR, not live supermarket prices.
          BiteWise never suggests a recipe that needs equipment you have not
          selected.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-6" noValidate>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <label htmlFor="student-preset" className="block text-label text-ink">
                Weekly budget
              </label>
              <select
                id="student-preset"
                {...register('preset')}
                className="h-10 w-full rounded-lg border border-input bg-white px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
              >
                {STUDENT_BUDGET_PRESETS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {preset === 'custom' ? (
              <div className="space-y-2">
                <label
                  htmlFor="student-custom-budget"
                  className="block text-label text-ink"
                >
                  Custom amount (MYR / week)
                </label>
                <Input
                  id="student-custom-budget"
                  type="number"
                  min={1}
                  max={1000}
                  step="1"
                  {...register('customWeeklyBudget')}
                  aria-invalid={errors.customWeeklyBudget ? 'true' : undefined}
                />
                {errors.customWeeklyBudget ? (
                  <p role="alert" className="text-body-sm text-danger">
                    {errors.customWeeklyBudget.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-2">
              <label htmlFor="student-experience" className="block text-label text-ink">
                Cooking experience
              </label>
              <select
                id="student-experience"
                {...register('experience')}
                className="h-10 w-full rounded-lg border border-input bg-white px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
              >
                <option value="beginner">Beginner</option>
                <option value="some-experience">Some experience</option>
                <option value="confident">Confident</option>
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="student-max-time" className="block text-label text-ink">
                Max cooking time (prep + cook)
              </label>
              <select
                id="student-max-time"
                {...register('maxCookTimeMinutes')}
                className="h-10 w-full rounded-lg border border-input bg-white px-3 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
              >
                {STUDENT_MAX_COOK_TIME_OPTIONS.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} minutes
                  </option>
                ))}
              </select>
              {errors.maxCookTimeMinutes ? (
                <p role="alert" className="text-body-sm text-danger">
                  {errors.maxCookTimeMinutes.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label htmlFor="student-cuisine" className="block text-label text-ink">
                Preferred cuisine
              </label>
              <select
                id="student-cuisine"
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
          </div>

          <OptionChipGroup
            label="Equipment you own"
            description="Recipes needing anything else are never suggested. Recipes without an equipment tag are assumed to need a stove."
            options={EQUIPMENT_OPTIONS}
            selected={equipment}
            onChange={(selected) => setValue('equipment', selected)}
            error={errors.equipment?.message}
            errorId="student-equipment-error"
          />

          <ChipInput
            id="student-custom-equipment"
            label="Other equipment you own"
            description="Add appliances that are not in the list above (e.g. toaster oven, blender). They are shared with the AI when your student week is generated; library suggestions still filter on the tagged equipment only."
            values={customEquipment}
            onChange={(values) =>
              setValue('customEquipment', values, { shouldValidate: true })
            }
            placeholder="e.g. toaster oven, blender"
            error={errors.customEquipment?.message}
            errorId="student-custom-equipment-error"
          />

          <OptionChipGroup
            label="Allergies"
            description="Hard filter: recipes containing these are never suggested."
            options={ALLERGENS}
            selected={allergies}
            onChange={(selected) => setValue('allergies', selected)}
          />

          <ChipInput
            id="student-custom-allergies"
            label="Other allergies"
            description="Add allergies that are not in the list above (e.g. banana, avocado, corn). Recipes containing them are filtered out by ingredient name."
            values={customAllergies}
            onChange={(values) =>
              setValue('customAllergies', values, { shouldValidate: true })
            }
            placeholder="e.g. banana, avocado"
            error={errors.customAllergies?.message}
            errorId="student-custom-allergies-error"
          />

          <div className="flex justify-end">
            <Button type="submit" disabled={isSaving}>
              <Save aria-hidden="true" />
              {isSaving ? 'Saving…' : 'Save student profile'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
