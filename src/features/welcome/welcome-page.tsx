import {
  ArrowDownRight,
  ArrowRight,
  CalendarDays,
  ChefHat,
  Leaf,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { ROUTES } from '@/app/routes'
import { useAuth } from '@/auth/auth-context'
import { Button } from '@/components/ui/button'
import { BRAND_TAGLINE } from '@/lib/brand'
import { EditorialFeature } from './editorial-feature'
import { HeroVisual } from './hero-visual'
import { BudgetPreview, MealPlanPreview } from './landing-visuals'

const WORKFLOW_STEPS = [
  {
    icon: ChefHat,
    title: 'Cook',
    description: 'Start with what is already in your kitchen.',
  },
  {
    icon: CalendarDays,
    title: 'Plan',
    description: 'Shape a week around real time and servings.',
  },
  {
    icon: Wallet,
    title: 'Budget',
    description: 'Keep estimates and actual spending apart.',
  },
  {
    icon: Leaf,
    title: 'Track',
    description: 'Understand nutrition from confirmed food logs.',
  },
] as const

export default function WelcomePage() {
  const { enterGuestMode, user, isGuest } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="overflow-hidden bg-ivory text-charcoal">
      <section className="relative">
        {/* Subtle background gradient and shapes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-ivory via-sage-light/20 to-ivory"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-48 top-16 size-[32rem] rounded-organic bg-sage-light/60 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[-10rem] top-[28rem] size-[28rem] rounded-organic-alt bg-peach/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[10%] top-[5%] size-20 rounded-organic bg-sage-light/50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[10%] left-[5%] size-14 rounded-organic-alt bg-terracotta/10"
        />

        <div className="relative mx-auto grid w-full max-w-[1400px] items-center gap-12 px-5 pb-16 pt-10 sm:px-8 lg:min-h-[720px] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-8 lg:pb-24 lg:pt-16">
          <div className="relative z-10 max-w-2xl lg:pb-12">
            <div className="inline-flex items-center gap-2 rounded-full border border-forest/10 bg-white/75 px-3 py-1.5 text-caption font-semibold uppercase tracking-[0.18em] text-forest shadow-sm backdrop-blur">
              <span className="size-2 rounded-full bg-terracotta" aria-hidden="true" />
              Gently picked · BiteWise
            </div>

            <h1 className="mt-8 font-display text-[clamp(3rem,7vw,6rem)] font-semibold leading-[0.95] tracking-[-0.03em] text-forest">
              Eat smart.
              <span className="block italic leading-[1.05] text-terracotta">Spend less.</span>
            </h1>

            <p className="mt-6 max-w-xl text-body leading-relaxed text-charcoal/75 sm:text-lg sm:leading-8">
              BiteWise brings recipes, a weekly plan, grocery estimates and nutrition awareness into
              one calm place — built around the food you already have and the budget you actually
              live with.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {/* CTAs match the session: a fresh visitor can start as a
                  guest or create an account; an active guest is offered
                  the sign-in (which also migrates their guest data);
                  a signed-in account sees neither — the header's
                  workspace menu takes them straight to any page. */}
              {user ? null : isGuest ? (
                <Button
                  asChild
                  size="lg"
                  className="h-[3.25rem] rounded-full bg-forest px-8 text-white shadow-raised hover:bg-primary-800"
                >
                  <Link to={ROUTES.login}>
                    Sign in
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    enterGuestMode()
                    navigate(ROUTES.dashboard)
                  }}
                  size="lg"
                  className="h-[3.25rem] rounded-full bg-forest px-8 text-white shadow-raised hover:bg-primary-800"
                >
                  Continue as guest
                  <ArrowRight aria-hidden="true" />
                </Button>
              )}
              {user ? null : (
                <Button
                  asChild
                  size="lg"
                  className="h-[3.25rem] rounded-full border-forest/20 bg-white/70 px-8 text-forest hover:bg-white"
                >
                  <Link to={ROUTES.signup}>Create account</Link>
                </Button>
              )}
              <Button
                asChild
                variant="ghost"
                size="lg"
                className="h-[3.25rem] rounded-full px-6 text-forest hover:bg-forest/5"
              >
                <a href="#workflow">
                  See how it connects
                  <ArrowDownRight aria-hidden="true" />
                </a>
              </Button>
            </div>
          </div>

          <HeroVisual />
        </div>

        {/* Visual highlight strip */}
        <div className="relative mx-auto w-full max-w-[1400px] px-5 pb-12 sm:px-8">
          <div className="grid gap-4 rounded-[1.75rem] border border-forest/10 bg-white/80 p-5 shadow-card backdrop-blur sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-forest/10 sm:p-6">
            <div className="flex items-center gap-4 sm:px-4 sm:first:pl-0 sm:last:pr-0">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-forest text-white shadow-sm">
                <ChefHat className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-body-sm font-semibold text-forest">Pantry-first ideas</p>
                <p className="text-caption text-charcoal/55">Cook with what you have</p>
              </div>
            </div>
            <div className="flex items-center gap-4 sm:px-4 sm:first:pl-0 sm:last:pr-0">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-forest text-white shadow-sm">
                <CalendarDays className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-body-sm font-semibold text-forest">Seven-day planning</p>
                <p className="text-caption text-charcoal/55">One clear weekly view</p>
              </div>
            </div>
            <div className="flex items-center gap-4 sm:px-4 sm:first:pl-0 sm:last:pr-0">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-forest text-white shadow-sm">
                <Wallet className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-body-sm font-semibold text-forest">Honest budgeting</p>
                <p className="text-caption text-charcoal/55">Estimates stay estimates</p>
              </div>
            </div>
          </div>
          <p className="mt-4 text-center text-caption text-charcoal/45">
            Phase 1 foundation preview — these capabilities are planned, not yet active.
          </p>
        </div>
      </section>

      <section
        aria-labelledby="features-heading"
        className="mx-auto w-full max-w-[1400px] px-5 py-16 sm:px-8 lg:py-24"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-caption font-semibold uppercase tracking-[0.2em] text-terracotta-deep">
              01 / The BiteWise difference
            </p>
            <h2
              id="features-heading"
              className="mt-4 max-w-2xl font-display text-section font-semibold text-forest"
            >
              A calmer way to make everyday food decisions.
            </h2>
          </div>
          <p className="max-w-md text-body-sm leading-relaxed text-charcoal/70">
            Three connected ideas, designed to work together: make something useful, plan it well,
            and understand what it really costs.
          </p>
        </div>

        <div className="mt-12 space-y-8 lg:mt-14 lg:space-y-12">
          <EditorialFeature
            index="01"
            eyebrow="Cook from what you have"
            title="Dinner starts in your kitchen."
            description="BiteWise is designed to turn the ingredients you already own into practical meal ideas, with allergies and preferences respected from the start."
            points={[
              'Ingredient-led ideas instead of rigid recipe shopping',
              'Clear source labels for generated and fallback recipes',
              'Cost and nutrition recalculated by application logic',
            ]}
            imageSrc="/images/fresh-ingredients.jpg"
            imageAlt="Fresh vegetables and ingredients arranged on a kitchen table"
          />

          <EditorialFeature
            index="02"
            eyebrow="Plan a full week"
            title="Seven days, one clear view."
            description="Move from a single meal to a complete week of breakfast, lunch, dinner and snacks — with servings and quantities handled consistently."
            points={[
              'A simple seven-day grid with four meal slots',
              'Recipes referenced once instead of duplicated',
              'One combined grocery list derived from planned meals',
            ]}
            imageSrc="/images/meal-prep.jpg"
            imageAlt="Healthy meal preparation bowls and ingredients"
            visual={<MealPlanPreview />}
            reverse
          />

          <EditorialFeature
            index="03"
            eyebrow="Keep spending honest"
            title="Know the difference between planned and paid."
            description="Grocery estimates help you plan, while actual purchases show what happened. BiteWise keeps those two stories separate so the numbers stay trustworthy."
            points={[
              'Daily, weekly and monthly budget targets',
              'User-entered expenses kept apart from estimates',
              'Clear near-limit and over-budget signals',
            ]}
            imageSrc="/images/groceries.jpg"
            imageAlt="Fresh groceries and produce in a market setting"
            visual={<BudgetPreview />}
          />
        </div>
      </section>

      <section className="px-5 pb-16 sm:px-8 lg:pb-24">
        <div className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[2.5rem] bg-charcoal px-6 py-14 text-white shadow-editorial sm:px-10 lg:px-14 lg:py-16">
          <div
            aria-hidden="true"
            className="absolute -right-24 -top-28 size-96 rounded-organic bg-forest/10"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-32 left-1/4 size-80 rounded-organic-alt bg-sage/10"
          />

          <div className="relative z-10 grid gap-6 md:gap-8 lg:grid-cols-3 lg:gap-12">
            <div>
              <p className="text-caption font-semibold uppercase tracking-[0.2em] text-terracotta">
                Colour contrast
              </p>
              <h2 className="mt-4 max-w-md font-display text-section font-semibold text-white">
                Forest, charcoal, cream.
              </h2>
              <p className="mt-4 text-body-sm leading-relaxed text-white/70">
                A deliberate palette that keeps food photography centre stage.
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <span className="flex size-12 shrink-0 rounded-full bg-forest" aria-label="Forest green" />
              <span className="flex size-12 shrink-0 rounded-full bg-charcoal" aria-label="Charcoal" />
              <span className="flex size-12 shrink-0 rounded-full bg-ivory" aria-label="Ivory" />
              <span className="flex size-12 shrink-0 rounded-full bg-terracotta" aria-label="Terracotta" />
            </div>
          </div>
        </div>
      </section>

      <section id="workflow" className="px-5 pb-16 sm:px-8 lg:pb-24">
        <div className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[2.5rem] bg-forest px-6 py-14 text-white shadow-editorial sm:px-10 lg:px-14 lg:py-16">
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-24 size-80 rounded-organic bg-white/5"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-28 left-1/3 size-72 rounded-organic-alt bg-sage/10"
          />

          <div className="relative">
            <p className="text-caption font-semibold uppercase tracking-[0.2em] text-sage-light">
              02 / Connected by design
            </p>
            <h2 className="mt-4 max-w-3xl font-display text-section font-semibold">
              From what is in your fridge to what you actually know.
            </h2>
            <p className="mt-4 max-w-2xl text-body-sm leading-relaxed text-white/70">
              Every part of BiteWise is intended to feed the next — without inventing data or
              quietly turning a plan into a consumed meal.
            </p>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map(({ icon: Icon, title, description }, index) => (
                <div
                  key={title}
                  className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition-colors hover:bg-white/10"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-sage-light/15 text-sage-light">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-sm text-white/40">0{index + 1}</span>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold">{title}</h3>
                  <p className="mt-2 text-body-sm leading-relaxed text-white/70">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1400px] px-5 pb-16 sm:px-8 lg:pb-24">
        <div className="grid items-center gap-8 rounded-[2.5rem] border border-forest/10 bg-sage-light/70 p-8 sm:p-12 lg:grid-cols-[1fr_auto] lg:gap-12">
          <div>
            <p className="inline-flex items-center gap-2 text-caption font-semibold uppercase tracking-[0.18em] text-terracotta-deep">
              <Sparkles className="size-4" aria-hidden="true" />
              Your kitchen, your budget, your call
            </p>
            <h2 className="mt-4 max-w-2xl font-display text-section font-semibold text-forest">
              A smarter food routine starts with a clearer view.
            </h2>
            <p className="mt-4 max-w-xl text-body-sm leading-relaxed text-charcoal/70">
              Explore the navigation shell today. Real records, accounts and calculations arrive as
              the product moves beyond its foundation phase.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="h-12 rounded-full bg-forest px-6 text-white hover:bg-primary-800"
            >
              <Link to={ROUTES.dashboard}>
                Open dashboard
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-12 rounded-full border-forest/20 bg-white/70 px-6 text-forest hover:bg-white"
            >
              <Link to={ROUTES.signup}>Account preview</Link>
            </Button>
          </div>
        </div>
        <p className="mt-6 text-center text-caption text-charcoal/50">
          {BRAND_TAGLINE} · Foundation preview with no data persistence yet.
        </p>
      </section>
    </div>
  )
}
