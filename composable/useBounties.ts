import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { toast } from '@/components/ui/toast/use-toast'
import { MONSTERS, RESOURCES, clamp, getItemById } from '~/lib/game'
import { usePlayerStore } from '~/composable/usePlayer'
import { useSkillStore } from '~/composable/useSkills'
import type { Bounty, BountyKind } from '~/types'

interface StoredBounties {
  active: Bounty[]
  completed: number
}

function pickOne<T>(pool: T[]): T | null {
  if (pool.length === 0) return null
  return pool[Math.floor(Math.random() * pool.length)] ?? null
}

export const useBountyStore = defineStore('bounties', () => {
  const active = ref<Bounty[]>([])
  const completed = ref(0)
  let sequence = 0

  const readyCount = computed(() => active.value.filter(bounty => bounty.progress >= bounty.required).length)
  const cacheProgress = computed(() => completed.value % 5)
  const nextCacheReward = computed(() => 100 + Math.floor(completed.value / 5) * 50)

  function nextId(): string {
    sequence++
    return `bounty-${Date.now()}-${sequence}`
  }

  function isDuplicate(kind: BountyKind, targetId: number): boolean {
    return active.value.some(bounty => bounty.kind === kind && bounty.targetId === targetId)
  }

  function makeResourceBounty(kind: 'gather' | 'cook' | 'burn'): Bounty | null {
    const skillStore = useSkillStore()
    const skillName = kind === 'gather'
      ? null
      : kind === 'cook' ? 'cooking' : 'firemaking'

    const pool = RESOURCES
      .filter((resource) => {
        if (kind === 'gather') {
          if (!['woodcutting', 'fishing', 'mining'].includes(resource.skillName)) return false
        }
        else if (resource.skillName !== skillName) {
          return false
        }
        const skill = skillStore.byName(resource.skillName)
        return Boolean(skill && skill.level >= resource.requiredLevel)
      })
      .filter(resource => !isDuplicate(kind, resource.id))

    const resource = pickOne(pool)
    if (!resource) return null

    const output = getItemById(resource.outputItemId)
    const input = resource.inputItemId ? getItemById(resource.inputItemId) : null
    const required = clamp(8 + Math.floor(resource.requiredLevel / 10) * 2, 8, 30)

    return {
      id: nextId(),
      kind,
      targetId: resource.id,
      targetName: kind === 'gather'
        ? (output?.name ?? resource.name)
        : (input?.name ?? output?.name ?? resource.name),
      icon: kind === 'burn' ? (input?.icon ?? '🔥') : (output?.icon ?? '❔'),
      required,
      progress: 0,
      rewardGold: Math.max(12, Math.round(required * (2 + resource.requiredLevel * 0.3))),
      rewardXp: Math.max(20, Math.round(required * resource.experienceGiven * 0.6)),
      skillName: resource.skillName,
    }
  }

  function makeKillBounty(): Bounty | null {
    const playerStore = usePlayerStore()
    const pool = MONSTERS
      .filter(monster => monster.level <= Math.max(2, playerStore.combatLevel))
      .filter(monster => !isDuplicate('kill', monster.id))
    const monster = pickOne(pool)
    if (!monster) return null

    const required = clamp(2 + Math.floor(monster.level / 5), 2, 8)

    return {
      id: nextId(),
      kind: 'kill',
      targetId: monster.id,
      targetName: monster.name,
      icon: monster.icon,
      required,
      progress: 0,
      rewardGold: Math.round(required * monster.gold * 2),
      rewardXp: Math.round(required * monster.xp * 0.8),
      skillName: 'attack',
    }
  }

  function makeBounty(kind: BountyKind): Bounty | null {
    if (kind === 'kill') return makeKillBounty()
    return makeResourceBounty(kind)
  }

  /** Fill the board up to three contracts. Client-only because it uses randomness. */
  function ensure(): void {
    if (!import.meta.client) return
    const rotation: BountyKind[] = ['gather', 'cook', 'kill', 'burn']
    let attempts = 0
    while (active.value.length < 3 && attempts < 40) {
      const missingKinds = rotation.filter(kind => !active.value.some(bounty => bounty.kind === kind))
      const kind = missingKinds[attempts % Math.max(1, missingKinds.length)]
        ?? rotation[attempts % rotation.length]
        ?? 'gather'
      const bounty = makeBounty(kind) ?? makeBounty('gather') ?? makeBounty('kill')
      if (bounty) active.value.push(bounty)
      attempts++
    }
  }

  function recordResource(resourceId: number, amount = 1, silent = false): void {
    for (const bounty of active.value) {
      if (bounty.kind === 'kill' || bounty.targetId !== resourceId) continue
      if (bounty.progress >= bounty.required) continue
      bounty.progress = Math.min(bounty.required, bounty.progress + amount)
      if (bounty.progress >= bounty.required && !bounty.notified) {
        bounty.notified = true
        if (!silent) {
          toast({
            title: 'Contract complete!',
            description: `${bounty.kind === 'gather' ? 'Gather' : bounty.kind === 'cook' ? 'Cook' : 'Burn'} ${bounty.targetName} — claim your reward.`,
          })
        }
      }
    }
  }

  function recordKill(monsterId: number, amount = 1, silent = false): void {
    for (const bounty of active.value) {
      if (bounty.kind !== 'kill' || bounty.targetId !== monsterId) continue
      if (bounty.progress >= bounty.required) continue
      bounty.progress = Math.min(bounty.required, bounty.progress + amount)
      if (bounty.progress >= bounty.required && !bounty.notified) {
        bounty.notified = true
        if (!silent) {
          toast({
            title: 'Contract complete!',
            description: `Slay ${bounty.targetName} — claim your reward.`,
          })
        }
      }
    }
  }

  function claim(id: string): boolean {
    const bounty = active.value.find(entry => entry.id === id)
    if (!bounty || bounty.progress < bounty.required) return false

    const playerStore = usePlayerStore()
    const skillStore = useSkillStore()
    playerStore.addGold(bounty.rewardGold)
    playerStore.addExperience(bounty.skillName, bounty.rewardXp)

    active.value = active.value.filter(entry => entry.id !== id)
    completed.value++
    const cacheBonus = completed.value % 5 === 0 ? nextCacheReward.value : 0
    if (cacheBonus > 0) playerStore.addGold(cacheBonus)
    ensure()

    toast({
      title: cacheBonus > 0 ? 'Contract claimed — cache earned!' : 'Contract claimed',
      description: cacheBonus > 0
        ? `+${bounty.rewardGold + cacheBonus} gold (incl. ${cacheBonus} cache) · +${bounty.rewardXp} XP`
        : `+${bounty.rewardGold} gold · +${bounty.rewardXp} ${skillStore.byName(bounty.skillName)?.name ?? 'skill'} XP`,
    })
    return true
  }

  function reroll(id: string, cost = 25): boolean {
    const index = active.value.findIndex(entry => entry.id === id)
    if (index === -1) return false
    const playerStore = usePlayerStore()
    if (!playerStore.spendGold(cost)) {
      toast({ title: 'Not enough gold', description: `A new contract costs ${cost} gold.`, variant: 'destructive' })
      return false
    }
    const kind = active.value[index]!.kind
    const replacement = makeBounty(kind)
    if (replacement) {
      active.value[index] = replacement
    }
    else {
      active.value.splice(index, 1)
      ensure()
    }
    toast({ title: 'Contract replaced', description: `-${cost} gold` })
    return true
  }

  function hydrate(saved: StoredBounties | undefined): void {
    if (saved && Array.isArray(saved.active)) {
      active.value = saved.active
        .filter((bounty): bounty is Bounty => Boolean(
          bounty
          && typeof bounty.id === 'string'
          && typeof bounty.required === 'number'
          && typeof bounty.progress === 'number',
        ))
        .slice(0, 3)
        .map(bounty => ({ ...bounty, progress: clamp(bounty.progress, 0, bounty.required) }))
      completed.value = Math.max(0, Number(saved.completed) || 0)
    }
    ensure()
  }

  function serialize(): StoredBounties {
    return {
      active: active.value.map(bounty => ({ ...bounty })),
      completed: completed.value,
    }
  }

  return {
    active,
    completed,
    readyCount,
    cacheProgress,
    nextCacheReward,
    ensure,
    recordResource,
    recordKill,
    claim,
    reroll,
    hydrate,
    serialize,
  }
})
