import { readFileSync, readdirSync, type Dirent } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { FALLBACK_RECIPES } from '@shared/fallback-recipes'
import { stepCookingTips } from '@shared/guided-cooking'
import { STUDENT_BUDGET_PRESETS } from '@shared/student-mode'

/**
 * Em-dashes read as machine-written copy (user report 2026-12-03), so the
 * site keeps its user-visible sentences free of them: plain full stops and
 * commas instead. This guards the hand-authored copy; the AI prompts also
 * forbid em-dashes in generated text.
 */

const COMMENT_LINE = /^\s*(\/\/|\*|\/\*|\{\/\*)/

const ROOT = process.cwd()

function listFiles(dir: string, ext: RegExp): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true }) as Dirent[]) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...listFiles(full, ext))
    } else if (ext.test(entry.name)) {
      out.push(full)
    }
  }
  return out
}

const SOURCE_DIRS = ['src/features', 'src/components', 'shared/fallback-library']
const SOURCE_FILES = [
  'shared/fallback-recipes.ts',
  'shared/student-mode.ts',
  'shared/guided-cooking.ts',
  'shared/registries.ts',
  'shared/nutrition-targets.ts',
]

describe('user-visible copy keeps em-dashes out (2026-12-03)', () => {
  it('keeps every fallback recipe title, description and step em-dash free', () => {
    for (const recipe of FALLBACK_RECIPES) {
      expect(recipe.title, recipe.id).not.toContain('—')
      expect(recipe.description, recipe.id).not.toContain('—')
      for (const step of recipe.steps) {
        expect(step, `${recipe.id}: ${step.slice(0, 40)}`).not.toContain('—')
      }
    }
  })

  it('keeps the student budget preset labels and cooking tips em-dash free', () => {
    for (const preset of STUDENT_BUDGET_PRESETS) {
      expect(preset.label).not.toContain('—')
    }
    const tips = stepCookingTips('chili water knife boil steam egg rice taste garlic')
    expect(tips.length).toBeGreaterThan(0)
    for (const tip of tips) {
      expect(tip).not.toContain('—')
    }
  })

  it('keeps component and shared copy source files free of em-dashes outside comments', () => {
    const files = [
      ...SOURCE_DIRS.flatMap((dir) => listFiles(join(ROOT, dir), /\.(tsx?)$/)),
      ...SOURCE_FILES.map((file) => join(ROOT, file)),
    ]
    expect(files.length).toBeGreaterThan(30)
    for (const file of files) {
      const source = readFileSync(file, 'utf-8')
      const offenders = source
        .split('\n')
        .filter((line) => line.length > 0 && !COMMENT_LINE.test(line))
        .filter((line) => line.includes('—'))
      expect(offenders, `${file}: ${offenders.join(' | ')}`).toEqual([])
    }
  })
})
