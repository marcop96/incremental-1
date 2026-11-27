import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { toast } from '@/components/ui/toast/use-toast'
import { SKILL_META, clamp, levelFromXp } from '~/lib/game'
import { useSkillStore } from '~/composable/useSkills'
import type { SkillName } from '~/types'

export const usePlayerStore = defineStore('player', () => {
  const skillStore = useSkillStore()

  const gold = ref(0)
  const kills = ref(0)

  const maxHealth = computed(() => (skillStore.byName('hitpoints')?.level ?? 10) * 10)
  const currentHealth = ref(maxHealth.value)

  const healthPercentage = computed(() => clamp((currentHealth.value / maxHealth.value) * 100, 0, 100))
  const isDead = computed(() => currentHealth.value <= 0)

  const totalLevel = computed(() => skillStore.totalLevel)
  const combatLevel = computed(() => {
    const attack = skillStore.byName('attack')?.level ?? 1
    const strength = skillStore.byName('strength')?.level ?? 1
    const defense = skillStore.byName('defense')?.level ?? 1
    const hitpoints = skillStore.byName('hitpoints')?.level ?? 1
    return Math.floor((attack + strength + defense + hitpoints / 2) / 2)
  })

  const stats = computed(() => ({
    attack: skillStore.byName('attack')?.level ?? 1,
    strength: skillStore.byName('strength')?.level ?? 1,
    defense: skillStore.byName('defense')?.level ?? 1,
    hitpoints: skillStore.byName('hitpoints')?.level ?? 1,
    maxHealth: maxHealth.value,
  }))

  /**
   * Add experience and apply any resulting level-ups.
   * Returns the number of levels gained.
   */
  function addExperience(skillName: SkillName | string, amount: number, silent = false): number {
    const skill = skillStore.byName(skillName)
    if (!skill || amount <= 0) return 0

    const previousLevel = skill.level
    skill.xp += amount
    skill.level = clamp(levelFromXp(skill.xp), 1, 99)
    const gained = skill.level - previousLevel

    if (gained > 0) {
      if (skill.name === 'hitpoints') {
        currentHealth.value = Math.min(maxHealth.value, currentHealth.value + gained * 10)
      }
      if (!silent) {
        toast({
          title: `${SKILL_META[skill.name].label} level ${skill.level}!`,
          description: gained > 1 ? `You gained ${gained} levels.` : 'Keep it going.',
        })
      }
    }

    return gained
  }

  function heal(amount: number): number {
    const before = currentHealth.value
    currentHealth.value = clamp(currentHealth.value + Math.max(0, Math.round(amount)), 0, maxHealth.value)
    return currentHealth.value - before
  }

  function takeDamage(amount: number): number {
    const dealt = Math.max(0, Math.round(amount))
    currentHealth.value = clamp(currentHealth.value - dealt, 0, maxHealth.value)
    return dealt
  }

  function respawn(): void {
    currentHealth.value = maxHealth.value
  }

  function addGold(amount: number): void {
    gold.value = Math.max(0, gold.value + Math.round(amount))
  }

  function spendGold(amount: number): boolean {
    if (gold.value < amount) return false
    gold.value -= amount
    return true
  }

  function registerKill(): void {
    kills.value++
  }

  /** Restore persisted values after a save is loaded. */
  function hydrate(saved: { gold?: number, currentHealth?: number, kills?: number }): void {
    gold.value = Math.max(0, Number(saved.gold) || 0)
    kills.value = Math.max(0, Number(saved.kills) || 0)
    const hp = Number(saved.currentHealth)
    currentHealth.value = Number.isFinite(hp) ? clamp(hp, 0, maxHealth.value) : maxHealth.value
  }

  return {
    gold,
    kills,
    currentHealth,
    maxHealth,
    healthPercentage,
    isDead,
    totalLevel,
    combatLevel,
    stats,
    addExperience,
    heal,
    takeDamage,
    respawn,
    addGold,
    spendGold,
    registerKill,
    hydrate,
  }
})
