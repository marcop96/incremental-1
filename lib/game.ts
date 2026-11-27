import rawItems from '~/data/items.json'
import rawLevels from '~/data/levels.json'
import rawMonsters from '~/data/monsters.json'
import rawResources from '~/data/resources.json'
import type { Item, ItemRarity, Monster, Resource, Skill, SkillName } from '~/types'

export const MAX_LEVEL = 99
const TICK_MS = 100

export const ITEMS = rawItems as unknown as Item[]
export const RESOURCES = rawResources as unknown as Resource[]
export const MONSTERS = rawMonsters as unknown as Monster[]
export const LEVELS = rawLevels as unknown as Array<{ level: number, requiredXP: number }>

const itemById = new Map<number, Item>(ITEMS.map(item => [item.id, item]))
const itemByName = new Map<string, Item>(ITEMS.map(item => [item.name.toLowerCase(), item]))
const resourceById = new Map<number, Resource>(RESOURCES.map(resource => [resource.id, resource]))
const monsterById = new Map<number, Monster>(MONSTERS.map(monster => [monster.id, monster]))

export function getItem(idOrName: number | string | null | undefined): Item | null {
  if (idOrName === null || idOrName === undefined) return null
  if (typeof idOrName === 'number') return itemById.get(idOrName) ?? null
  return itemByName.get(idOrName.toLowerCase()) ?? null
}

export function getItemById(id: number | null | undefined): Item | null {
  return id === null || id === undefined ? null : itemById.get(id) ?? null
}

export function getItemByName(name: string): Item | null {
  return itemByName.get(name.toLowerCase()) ?? null
}

export function getResource(id: number | null | undefined): Resource | null {
  return id === null || id === undefined ? null : resourceById.get(id) ?? null
}

export function getMonster(id: number | null | undefined): Monster | null {
  return id === null || id === undefined ? null : monsterById.get(id) ?? null
}

export function xpForLevel(level: number): number {
  if (level <= 1) return 0
  if (level > MAX_LEVEL) return Number.POSITIVE_INFINITY
  return LEVELS.find(entry => entry.level === level)?.requiredXP ?? Number.POSITIVE_INFINITY
}

export function levelFromXp(xp: number): number {
  let level = 1
  for (const entry of LEVELS) {
    if (xp >= entry.requiredXP) level = entry.level
    else break
  }
  return level
}

export function xpToNextLevel(skill: Pick<Skill, 'level' | 'xp'>): number {
  if (skill.level >= MAX_LEVEL) return 0
  return Math.max(0, xpForLevel(skill.level + 1) - skill.xp)
}

export function levelProgress(skill: Pick<Skill, 'level' | 'xp'>): number {
  if (skill.level >= MAX_LEVEL) return 100
  const current = xpForLevel(skill.level)
  const next = xpForLevel(skill.level + 1)
  if (!Number.isFinite(next) || next <= current) return 100
  return clamp(((skill.xp - current) / (next - current)) * 100, 0, 100)
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function maxHit(attack: number, strength: number): number {
  return Math.max(2, Math.floor(2 + strength * 0.35 + attack * 0.15))
}

export function hitChance(attack: number, defense: number): number {
  return clamp(0.65 + (attack - defense) * 0.01, 0.35, 0.95)
}

/**
 * Accuracy + max-hit based combat roll.
 * Defense reduces the chance to land; strength raises the damage ceiling.
 * Returns 0 for a miss.
 */
export function rollDamage(attack: number, strength: number, defense: number): number {
  if (Math.random() > hitChance(attack, defense)) return 0
  return Math.max(1, Math.floor(Math.random() * maxHit(attack, strength)) + 1)
}

export function itemStatLines(stats: Item['stats'] | undefined): string[] {
  if (!stats) return []
  const lines: string[] = []
  if (stats.attack) lines.push(`+${stats.attack} Attack`)
  if (stats.strength) lines.push(`+${stats.strength} Strength`)
  if (stats.defense) lines.push(`+${stats.defense} Defense`)
  if (stats.hitpoints) lines.push(`+${stats.hitpoints} HP`)
  if (stats.crit) lines.push(`+${stats.crit}% Crit`)
  if (stats.goldBonus) lines.push(`+${stats.goldBonus}% Gold`)
  return lines
}

const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const compactFormat = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '∞'
  return numberFormat.format(Math.round(value * 10) / 10)
}

export function formatCompact(value: number): string {
  return value < 10000 ? formatNumber(value) : compactFormat.format(value)
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  if (total < 60) return `${total}s`
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  if (minutes < 60) return `${minutes}m ${rest}s`
  const hours = Math.floor(minutes / 60)
  return `${hours}h ${minutes % 60}m`
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return count === 1 ? singular : pluralForm
}

export const SKILL_ORDER: SkillName[] = [
  'woodcutting',
  'fishing',
  'mining',
  'firemaking',
  'cooking',
  'attack',
  'strength',
  'defense',
  'hitpoints',
]

export const GATHERING_SKILLS: SkillName[] = ['woodcutting', 'fishing', 'mining']
export const ARTISAN_SKILLS: SkillName[] = ['firemaking', 'cooking']
export const COMBAT_SKILLS: SkillName[] = ['attack', 'strength', 'defense', 'hitpoints']

export function skillsByGroup(group: 'gathering' | 'artisan' | 'combat'): SkillName[] {
  if (group === 'gathering') return GATHERING_SKILLS
  if (group === 'artisan') return ARTISAN_SKILLS
  return COMBAT_SKILLS
}

export interface SkillMeta {
  name: SkillName
  label: string
  icon: string
  color: string
  description: string
  group: 'gathering' | 'artisan' | 'combat'
}

export const SKILL_META: Record<SkillName, SkillMeta> = {
  woodcutting: {
    name: 'woodcutting',
    label: 'Woodcutting',
    icon: '🪓',
    color: 'emerald',
    description: 'Fell ancient trees for logs to burn and build with.',
    group: 'gathering',
  },
  fishing: {
    name: 'fishing',
    label: 'Fishing',
    icon: '🎣',
    color: 'sky',
    description: 'Catch fish to cook into health-restoring meals.',
    group: 'gathering',
  },
  mining: {
    name: 'mining',
    label: 'Mining',
    icon: '⛏️',
    color: 'amber',
    description: 'Delve into the earth for ore and precious metals.',
    group: 'gathering',
  },
  firemaking: {
    name: 'firemaking',
    label: 'Firemaking',
    icon: '🔥',
    color: 'orange',
    description: 'Burn logs for experience and a pile of ash.',
    group: 'artisan',
  },
  cooking: {
    name: 'cooking',
    label: 'Cooking',
    icon: '🍳',
    color: 'rose',
    description: 'Turn raw fish into meals that restore health.',
    group: 'artisan',
  },
  attack: {
    name: 'attack',
    label: 'Attack',
    icon: '⚔️',
    color: 'red',
    description: 'Improves your accuracy and damage in combat.',
    group: 'combat',
  },
  strength: {
    name: 'strength',
    label: 'Strength',
    icon: '💪',
    color: 'orange',
    description: 'Raises the maximum damage you can deal.',
    group: 'combat',
  },
  defense: {
    name: 'defense',
    label: 'Defense',
    icon: '🛡️',
    color: 'blue',
    description: 'Makes enemies less likely to land a hit.',
    group: 'combat',
  },
  hitpoints: {
    name: 'hitpoints',
    label: 'Hitpoints',
    icon: '❤️',
    color: 'rose',
    description: 'Your life force. Every level adds 10 maximum health.',
    group: 'combat',
  },
}

export const RARITY_STYLES: Record<ItemRarity, { label: string, text: string, border: string, glow: string }> = {
  common: { label: 'Common', text: 'text-stone-300', border: 'border-white/10', glow: 'shadow-none' },
  uncommon: { label: 'Uncommon', text: 'text-emerald-300', border: 'border-emerald-400/40', glow: 'shadow-lg shadow-emerald-500/10' },
  rare: { label: 'Rare', text: 'text-sky-300', border: 'border-sky-400/50', glow: 'shadow-lg shadow-sky-500/20' },
  epic: { label: 'Epic', text: 'text-amber-300', border: 'border-amber-400/60', glow: 'shadow-lg shadow-amber-500/20' },
}

export function rarityOf(item: Item | null): ItemRarity {
  return item?.rarity ?? 'common'
}

export const TICK_INTERVAL = TICK_MS

export function skillLabel(name: string): string {
  return SKILL_META[name as SkillName]?.label ?? name
}
