export type SkillName =
  | 'woodcutting'
  | 'firemaking'
  | 'fishing'
  | 'cooking'
  | 'mining'
  | 'attack'
  | 'strength'
  | 'defense'
  | 'hitpoints'

export interface Skill {
  id: number
  name: SkillName
  level: number
  xp: number
  isGathering: boolean
  isCombat?: boolean
  icon: string
  color: string
  description: string
}

export type ItemType = 'log' | 'fish' | 'food' | 'ore' | 'material' | 'loot'
export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic'

export interface Item {
  id: number
  name: string
  description: string
  value: number
  icon: string
  type: ItemType
  rarity?: ItemRarity
  heal?: number
  quantity?: number
}

export interface Resource {
  id: number
  name: string
  skillName: SkillName
  requiredLevel: number
  experienceGiven: number
  timeToGather: number
  outputItemId: number
  inputItemId?: number
}

export interface Monster {
  id: number
  name: string
  icon: string
  level: number
  health: number
  attack: number
  strength: number
  defense: number
  speed: number
  gold: number
  xp: number
  drops: Drop[]
}

export interface Drop {
  name: string
  chance: number
}

export type LogType = 'player' | 'monster' | 'loot' | 'system' | 'level' | 'death'

export interface CombatLogEntry {
  id: number
  timestamp: number
  message: string
  type: LogType
  amount?: number
}

export interface FloatingDamage {
  id: number
  side: 'player' | 'monster'
  value: string
  kind: 'damage' | 'miss' | 'heal'
}
