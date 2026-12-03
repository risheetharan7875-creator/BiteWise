/**
 * Student Survival Mode profile form (Phase 6).
 *
 * The profile is a LENS over the existing modules: budget presets seed the
 * meal-plan request, equipment restricts which recipes are ever suggested,
 * experience and maximum time shape ranking. Everything maps onto existing
 * downstream state. No parallel budget or planner.
 */

import { zodResolver } from '@hookform/resolvers/zod'
import {
  Check,
  CookingPot,
  Flame,
  Gauge,
  Microwave,
  Save,
  Thermometer,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react'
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
import { cn } from '@/lib/utils'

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
    .min(1, 'Select at least one item you own. It powers the filters.'),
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

/** Decorative icon per registry equipment option (visual only). */
const EQUIPMENT_ICONS: Record<EquipmentId, LucideIcon> = {
  'rice-cooker': CookingPot,
  microwave: Microwave,
  stove: Flame,
  'electric-kettle': Zap,
  'air-fryer': Wind,
  'pressure-cooker': Gauge,
  oven: Thermometer,
}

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

  const toggleEquipment = (id: EquipmentId) => {
    if (equipment.includes(id)) {
      setValue(
        'equipment',
        equipment.filter((item) => item !== id),
      )
    } else {
      setValue('equipment', [...equipment, id])
    }
  }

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
    <Card className="rounded-2xl">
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
          <fieldset className="space-y-2">
            <legend className="block text-label text-ink">Weekly budget</legend>
            <div
              role="radiogroup"
              aria-label="Weekly budget"
              className="flex flex-wrap gap-2"
            >
              {STUDENT_BUDGET_PRESETS.map((option) => {
                const isSelected = preset === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() =>
                      setValue('preset', option.id, { shouldValidate: true })
                    }
                    className={cn(
                      'rounded-full border px-4 py-2 text-body-sm font-semibold transition-colors',
                      isSelected
                        ? 'border-transparent bg-chilli-600 text-white shadow-card hover:bg-chilli-700'
                        : 'border-border-soft bg-primary-50 text-primary-900 hover:bg-primary-100',
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                  step={1}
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

          <fieldset className="space-y-2">
            <legend className="block text-label text-ink">
              Equipment you own
            </legend>
            <div
              role="group"
              aria-label="Equipment you own"
              className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"
            >
              {EQUIPMENT_OPTIONS.map((option) => {
                const isSelected = equipment.includes(option.id)
                const Icon = EQUIPMENT_ICONS[option.id]
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    aria-invalid={errors.equipment?.message ? 'true' : undefined}
                    aria-describedby={
                      errors.equipment?.message ? 'student-equipment-error' : undefined
                    }
                    onClick={() => toggleEquipment(option.id)}
                    className={cn(
                      'flex min-h-16 flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-colors',
                      isSelected
                        ? 'border-primary-700 bg-primary-100 text-primary-900'
                        : 'border-border-soft bg-surface text-ink hover:bg-canvas',
                    )}
                  >
                    <span className="flex w-full items-center justify-between">
                      <Icon className="size-5" aria-hidden="true" />
                      {isSelected ? (
                        <Check
                          className="size-4 text-primary-700"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    <span className="text-caption font-semibold">
                      {option.label}
                    </span>
                  </button>
                )
              })}
            </div>
            {errors.equipment?.message ? (
              <p
                id="student-equipment-error"
                role="alert"
                className="text-body-sm text-danger"
              >
                {errors.equipment.message}
              </p>
            ) : null}
          </fieldset>

          <ChipInput
            id="student-custom-equipment"
            label="Other equipment you own"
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
            options={ALLERGENS}
            selected={allergies}
            onChange={(selected) => setValue('allergies', selected)}
          />

          <ChipInput
            id="student-custom-allergies"
            label="Other allergies"
            values={customAllergies}
            onChange={(values) =>
              setValue('customAllergies', values, { shouldValidate: true })
            }
            placeholder="e.g. banana, avocado"
            error={errors.customAllergies?.message}
            errorId="student-custom-allergies-error"
          />

          <div className="flex justify-end">
            <Button type="submit" variant="chilli" disabled={isSaving}>
              <Save aria-hidden="true" />
              {isSaving ? 'Saving…' : 'Save student profile'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
