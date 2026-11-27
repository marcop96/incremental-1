import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { toast } from '@/components/ui/toast/use-toast'
import { usePlayerStore } from '~/composable/usePlayer'

export type CampUpgradeId =
  | 'tools'
  | 'lucky'
  | 'nightwatch'
  | 'might'
  | 'plating'
  | 'vitality'
  | 'keen'
  | 'prospector'
  | 'feast'
  | 'campfire'

export type CampCategory = 'gathering' | 'combat' | 'survival'

export interface CampUpgradeDef {
  id: CampUpgradeId
  name: string
  icon: string
  category: CampCategory
  description: string
  maxLevel: number
  baseCost: number
  costScale: number
  effect: (level: number) => string
}

export const CAMP_UPGRADES: CampUpgradeDef[] = [
  {
    id: 'tools',
    name: 'Sharpened Tools',
    icon: '🪓',
    category: 'gathering',
    description: 'Better axes, picks, and rods. Every action completes faster.',
    maxLevel: 10,
    baseCost: 60,
    costScale: 1.7,
    effect: level => `+${level * 6}% gathering speed`,
  },
  {
    id: 'lucky',
    name: 'Lucky Charm',
    icon: '🍀',
    category: 'gathering',
    description: 'A rabbit’s foot and a four-leaf clover. Sometimes you get two.',
    maxLevel: 10,
    baseCost: 150,
    costScale: 1.8,
    effect: level => `+${level * 2}% double-gather chance`,
  },
  {
    id: 'nightwatch',
    name: 'Night Watch',
    icon: '🌙',
    category: 'gathering',
    description: 'Someone keeps the fires burning while you rest.',
    maxLevel: 5,
    baseCost: 240,
    costScale: 2,
    effect: level => `+${level * 8}% offline efficiency`,
  },
  {
    id: 'might',
    name: 'Training Dummy',
    icon: '🥊',
    category: 'combat',
    description: 'A straw man that has taken more hits than you ever will.',
    maxLevel: 15,
    baseCost: 90,
    costScale: 1.55,
    effect: level => `+${level} Attack & Strength`,
  },
  {
    id: 'plating',
    name: 'Reinforced Plating',
    icon: '🛡️',
    category: 'combat',
    description: 'Extra layers where it counts. You take fewer hits.',
    maxLevel: 15,
    baseCost: 90,
    costScale: 1.55,
    effect: level => `+${level} Defense`,
  },
  {
    id: 'keen',
    name: 'Keen Eye',
    icon: '🎯',
    category: 'combat',
    description: 'Find the gap in any guard. Critical strikes hit harder.',
    maxLevel: 10,
    baseCost: 180,
    costScale: 1.8,
    effect: level => `+${level}% critical chance`,
  },
  {
    id: 'vitality',
    name: 'Iron Constitution',
    icon: '❤️',
    category: 'survival',
    description: 'Hard living makes a hard body. More maximum health.',
    maxLevel: 20,
    baseCost: 110,
    costScale: 1.5,
    effect: level => `+${level * 10} max health`,
  },
  {
    id: 'prospector',
    name: 'Prospector’s Kit',
    icon: '💰',
    category: 'survival',
    description: 'A keen nose for coin. Monsters drop more gold.',
    maxLevel: 10,
    baseCost: 130,
    costScale: 1.7,
    effect: level => `+${level * 8}% gold`,
  },
  {
    id: 'feast',
    name: 'Hearty Meals',
    icon: '🍲',
    category: 'survival',
    description: 'Season everything twice. Food restores more health.',
    maxLevel: 10,
    baseCost: 90,
    costScale: 1.6,
    effect: level => `+${level * 8}% food healing`,
  },
  {
    id: 'campfire',
    name: 'Campfire',
    icon: '🔥',
    category: 'survival',
    description: 'A warm fire and a quiet moment. Slowly recover outside combat.',
    maxLevel: 10,
    baseCost: 140,
    costScale: 1.7,
    effect: level => `+${level} HP regenerated every 5s`,
  },
]

const emptyLevels = (): Record<CampUpgradeId, number> => ({
  tools: 0,
  lucky: 0,
  nightwatch: 0,
  might: 0,
  plating: 0,
  vitality: 0,
  keen: 0,
  prospector: 0,
  feast: 0,
  campfire: 0,
})

export const useCampStore = defineStore('camp', () => {
  const levels = ref<Record<CampUpgradeId, number>>(emptyLevels())

  const definitions = CAMP_UPGRADES
  const totalLevels = computed(() => Object.values(levels.value).reduce((sum, level) => sum + level, 0))

  function defOf(id: CampUpgradeId): CampUpgradeDef {
    return CAMP_UPGRADES.find(def => def.id === id)!
  }

  function levelOf(id: CampUpgradeId): number {
    return levels.value[id] ?? 0
  }

  function costOf(id: CampUpgradeId): number {
    const def = defOf(id)
    return Math.round(def.baseCost * Math.pow(def.costScale, levelOf(id)))
  }

  function isMaxed(id: CampUpgradeId): boolean {
    return levelOf(id) >= defOf(id).maxLevel
  }

  const bonuses = computed(() => ({
    gatherSpeed: 1 + levelOf('tools') * 0.06,
    doubleDrop: levelOf('lucky') * 0.02,
    offlineMultiplier: 1 + levelOf('nightwatch') * 0.08,
    attack: levelOf('might'),
    strength: levelOf('might'),
    defense: levelOf('plating'),
    maxHealth: levelOf('vitality') * 10,
    crit: levelOf('keen') * 0.01,
    goldMultiplier: 1 + levelOf('prospector') * 0.08,
    foodMultiplier: 1 + levelOf('feast') * 0.08,
    regen: levelOf('campfire'),
  }))

  function buy(id: CampUpgradeId): boolean {
    const def = defOf(id)
    const level = levelOf(id)
    if (level >= def.maxLevel) return false
    const cost = costOf(id)
    const playerStore = usePlayerStore()
    if (!playerStore.spendGold(cost)) {
      toast({
        title: 'Not enough gold',
        description: `${def.name} costs ${cost} gold.`,
        variant: 'destructive',
      })
      return false
    }
    levels.value[id] = level + 1
    toast({
      title: `${def.name} upgraded`,
      description: def.effect(level + 1),
    })
    return true
  }

  function hydrate(saved: Partial<Record<CampUpgradeId, number>> | undefined): void {
    const next = emptyLevels()
    if (saved) {
      for (const def of CAMP_UPGRADES) {
        next[def.id] = Math.max(0, Math.min(def.maxLevel, Math.floor(Number(saved[def.id]) || 0)))
      }
    }
    levels.value = next
  }

  function serialize(): Record<CampUpgradeId, number> {
    return { ...levels.value }
  }

  return {
    levels,
    definitions,
    totalLevels,
    bonuses,
    levelOf,
    costOf,
    isMaxed,
    buy,
    hydrate,
    serialize,
  }
})
