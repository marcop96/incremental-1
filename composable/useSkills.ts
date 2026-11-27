import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { SKILL_META, SKILL_ORDER, clamp, levelFromXp, xpForLevel } from '~/lib/game'
import type { Skill, SkillName } from '~/types'

function createSkills(): Skill[] {
  return SKILL_ORDER.map((name, index) => {
    const meta = SKILL_META[name]
    const level = name === 'hitpoints' ? 10 : 1
    return {
      id: index + 1,
      name,
      level,
      xp: xpForLevel(level),
      isGathering: meta.group !== 'combat',
      isCombat: meta.group === 'combat',
      icon: meta.icon,
      color: meta.color,
      description: meta.description,
    }
  })
}

export const useSkillStore = defineStore('skills', () => {
  const skills = ref<Skill[]>(createSkills())
  const activeSkillId = ref<number | null>(null)

  const activeSkill = computed(() => skills.value.find(skill => skill.id === activeSkillId.value) ?? null)

  function byName(name: string): Skill | null {
    return skills.value.find(skill => skill.name === name) ?? null
  }

  function byId(id: number | null | undefined): Skill | null {
    if (id === null || id === undefined) return null
    return skills.value.find(skill => skill.id === id) ?? null
  }

  function setActiveSkill(skill: Skill | number | null): void {
    if (skill === null) {
      activeSkillId.value = null
      return
    }
    activeSkillId.value = typeof skill === 'number' ? skill : skill.id
  }

  /** Backwards-compatible alias. */
  const changeActiveSkill = setActiveSkill

  /** Merge saved progress into the canonical skill list (keeps new fields intact). */
  function replaceSkills(saved: Array<Partial<Skill> & { name?: string }>): void {
    for (const entry of saved) {
      if (!entry?.name) continue
      const skill = byName(entry.name)
      if (!skill) continue
      const xp = Math.max(0, Number(entry.xp) || 0)
      skill.xp = xp
      skill.level = clamp(Number(entry.level) || levelFromXp(xp), 1, 99)
    }
  }

  const totalLevel = computed(() => skills.value.reduce((total, skill) => total + skill.level, 0))
  const maxTotalLevel = computed(() => skills.value.length * 99)
  const maxedSkills = computed(() => skills.value.filter(skill => skill.level >= 99).length)

  const gatheringSkills = computed(() => skills.value.filter(skill => SKILL_META[skill.name].group === 'gathering'))
  const artisanSkills = computed(() => skills.value.filter(skill => SKILL_META[skill.name].group === 'artisan'))
  const combatSkills = computed(() => skills.value.filter(skill => SKILL_META[skill.name].group === 'combat'))

  return {
    skills,
    activeSkillId,
    activeSkill,
    totalLevel,
    maxTotalLevel,
    maxedSkills,
    gatheringSkills,
    artisanSkills,
    combatSkills,
    byName,
    byId,
    setActiveSkill,
    changeActiveSkill,
    replaceSkills,
  }
})

export function skillNameToHref(name: SkillName | string): string {
  return `/skill/${name}`
}
