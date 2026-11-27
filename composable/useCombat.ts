import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { toast } from '@/components/ui/toast/use-toast'
import {
  MONSTERS,
  TICK_INTERVAL,
  clamp,
  getItemByName,
  getMonster,
  maxHit,
  rollDamage,
} from '~/lib/game'
import { useBountyStore } from '~/composable/useBounties'
import { useGatherStore } from '~/composable/useGather'
import { useInventoryStore } from '~/composable/useInventory'
import { usePlayerStore } from '~/composable/usePlayer'
import type { CombatLogEntry, FloatingDamage, LogType, Monster } from '~/types'

const PLAYER_ATTACK_SPEED = 1500
const MONSTER_RESPAWN_DELAY = 1500
const MAX_LOG_ENTRIES = 40
const AUTO_EAT_THRESHOLD = 0.4
const AUTO_EAT_COOLDOWN = 1200

export type AttackStyle = 'attack' | 'strength' | 'defense'
export type AbilityId = 'heavy' | 'guard' | 'wind'

export interface AbilityDef {
  id: AbilityId
  label: string
  icon: string
  cooldown: number
  description: string
  tone: string
}

export interface LootEntry {
  itemId: number
  name: string
  icon: string
  count: number
  rare: boolean
}

export const ABILITIES: AbilityDef[] = [
  {
    id: 'heavy',
    label: 'Heavy Blow',
    icon: '💥',
    cooldown: 12_000,
    description: 'Your next strike is a guaranteed 3× damage critical.',
    tone: 'ember',
  },
  {
    id: 'guard',
    label: 'Guard',
    icon: '🛡️',
    cooldown: 15_000,
    description: 'Take 60% less damage for 6 seconds.',
    tone: 'sky',
  },
  {
    id: 'wind',
    label: 'Second Wind',
    icon: '🌿',
    cooldown: 30_000,
    description: 'Instantly restore 30% of your maximum health.',
    tone: 'moss',
  },
]

const emptyCooldowns = (): Record<AbilityId, number> => ({ heavy: 0, guard: 0, wind: 0 })

export const useCombatStore = defineStore('combat', () => {
  const playerStore = usePlayerStore()
  const inventoryStore = useInventoryStore()
  const gatherStore = useGatherStore()
  const bountyStore = useBountyStore()

  const selectedMonsterId = ref<number>(MONSTERS[0]!.id)
  const monsterHp = ref<number>(MONSTERS[0]!.health)
  const isActive = ref(false)
  const isRespawning = ref(false)
  const attackStyle = ref<AttackStyle>('attack')
  const autoEat = ref(true)

  const log = ref<CombatLogEntry[]>([])
  const loot = ref<LootEntry[]>([])
  const floaters = ref<FloatingDamage[]>([])
  const kills = ref(0)
  const goldEarned = ref(0)
  const monsterHitKey = ref(0)
  const playerHitKey = ref(0)
  const monsterHitCrit = ref(false)

  const cooldowns = reactive<Record<AbilityId, number>>(emptyCooldowns())
  const heavyReady = ref(false)
  const guardRemaining = ref(0)

  const playerCooldown = ref(0)
  const monsterCooldown = ref(0)

  let timer: ReturnType<typeof setInterval> | null = null
  let respawnTimer: ReturnType<typeof setTimeout> | null = null
  let lastTick = 0
  let lastEatAt = 0
  let entryId = 0
  let floaterId = 0

  const selectedMonster = computed<Monster>(() => getMonster(selectedMonsterId.value) ?? MONSTERS[0]!)
  const sortedMonsters = computed(() => [...MONSTERS].sort((a, b) => a.level - b.level))
  const monsterHealthPercentage = computed(() => clamp((monsterHp.value / selectedMonster.value.health) * 100, 0, 100))
  const guardActive = computed(() => guardRemaining.value > 0)
  const playerAttackProgress = computed(() =>
    isActive.value ? clamp((1 - playerCooldown.value / PLAYER_ATTACK_SPEED) * 100, 0, 100) : 0,
  )
  const monsterAttackProgress = computed(() =>
    isActive.value
      ? clamp((1 - monsterCooldown.value / (selectedMonster.value.speed * 1000)) * 100, 0, 100)
      : 0,
  )
  const recentLog = computed(() => [...log.value].reverse())

  function pushLog(message: string, type: LogType = 'system', amount?: number): void {
    log.value.push({ id: ++entryId, timestamp: Date.now(), message, type, amount })
    if (log.value.length > MAX_LOG_ENTRIES) log.value.shift()
  }

  function addFloater(side: FloatingDamage['side'], value: string, kind: FloatingDamage['kind']): void {
    if (!import.meta.client) return
    const id = ++floaterId
    floaters.value.push({ id, side, value, kind })
    setTimeout(() => {
      floaters.value = floaters.value.filter(floater => floater.id !== id)
    }, 900)
  }

  function addLoot(itemId: number, name: string, icon: string, rare: boolean): void {
    const existing = loot.value.find(entry => entry.itemId === itemId)
    if (existing) existing.count++
    else loot.value.push({ itemId, name, icon, count: 1, rare })
  }

  function resetAbilities(): void {
    cooldowns.heavy = 0
    cooldowns.guard = 0
    cooldowns.wind = 0
    heavyReady.value = false
    guardRemaining.value = 0
  }

  function useAbility(id: AbilityId): void {
    const def = ABILITIES.find(ability => ability.id === id)
    if (!def || !isActive.value || playerStore.isDead) return
    if (cooldowns[id] > 0) return
    if (id === 'heavy' && heavyReady.value) return
    if (id === 'guard' && guardRemaining.value > 0) return
    if (id === 'wind' && playerStore.currentHealth >= playerStore.maxHealth) {
      toast({ title: 'Already at full health' })
      return
    }

    if (id === 'heavy') {
      heavyReady.value = true
      cooldowns.heavy = def.cooldown
      addFloater('player', 'POWER', 'crit')
      pushLog('You wind up a Heavy Blow.', 'player')
    }
    else if (id === 'guard') {
      guardRemaining.value = 6_000
      cooldowns.guard = def.cooldown
      addFloater('player', 'GUARD', 'heal')
      pushLog('You raise your guard.', 'player')
    }
    else {
      const healed = playerStore.heal(playerStore.maxHealth * 0.3)
      cooldowns.wind = def.cooldown
      addFloater('player', `+${healed}`, 'heal')
      pushLog(`Second Wind restores ${healed} health.`, 'system')
    }
  }

  function playerAttack(): void {
    const monster = selectedMonster.value
    const stats = playerStore.stats
    let damage = rollDamage(stats.attack, stats.strength, monster.defense)
    let critical = false
    let heavy = false

    if (heavyReady.value) {
      damage = maxHit(stats.attack, stats.strength) * 3
      critical = true
      heavy = true
      heavyReady.value = false
    }
    else if (damage > 0 && Math.random() < playerStore.critChance) {
      damage = Math.round(damage * 1.8)
      critical = true
    }

    if (damage === 0) {
      addFloater('monster', 'MISS', 'miss')
      pushLog(`You swing at the ${monster.name} and miss.`, 'player')
    }
    else {
      monsterHp.value = Math.max(0, monsterHp.value - damage)
      monsterHitKey.value++
      monsterHitCrit.value = critical
      addFloater('monster', critical ? `CRIT -${damage}` : `-${damage}`, critical ? 'crit' : 'damage')
      pushLog(
        heavy
          ? `Heavy blow! You deal ${damage} damage to the ${monster.name}.`
          : critical
            ? `Critical hit! You deal ${damage} damage to the ${monster.name}.`
            : `You hit the ${monster.name} for ${damage}.`,
        'player',
        damage,
      )
    }

    playerCooldown.value = PLAYER_ATTACK_SPEED
    if (monsterHp.value <= 0) onKill()
  }

  function monsterAttack(): void {
    const monster = selectedMonster.value
    let damage = rollDamage(monster.attack, monster.strength, playerStore.stats.defense)

    if (damage > 0 && guardRemaining.value > 0) {
      damage = Math.max(1, Math.round(damage * 0.4))
    }

    if (damage === 0) {
      addFloater('player', 'MISS', 'miss')
      pushLog(`The ${monster.name} misses you.`, 'monster')
    }
    else {
      playerStore.takeDamage(damage)
      playerHitKey.value++
      addFloater('player', guardRemaining.value > 0 ? `BLOCK -${damage}` : `-${damage}`, 'damage')
      pushLog(
        guardRemaining.value > 0
          ? `You block most of the ${monster.name}'s attack (${damage} damage).`
          : `The ${monster.name} hits you for ${damage}.`,
        'monster',
        damage,
      )
    }

    monsterCooldown.value = monster.speed * 1000
    if (playerStore.isDead) onDeath()
  }

  function tryAutoEat(): void {
    if (!autoEat.value || playerStore.isDead || isRespawning.value) return
    if (playerStore.currentHealth > playerStore.maxHealth * AUTO_EAT_THRESHOLD) return
    const now = Date.now()
    if (now - lastEatAt < AUTO_EAT_COOLDOWN) return
    const food = inventoryStore.bestFood()
    if (!food) return
    const healed = playerStore.heal(inventoryStore.healValue(food.id))
    inventoryStore.removeItem(food.id, 1)
    lastEatAt = now
    addFloater('player', `+${healed}`, 'heal')
    pushLog(`You eat ${food.name} and recover ${healed} health.`, 'system')
  }

  function onKill(): void {
    const monster = selectedMonster.value
    kills.value++
    playerStore.registerKill()
    const gold = Math.round(monster.gold * playerStore.goldMultiplier)
    playerStore.addGold(gold)
    goldEarned.value += gold

    const attackXp = Math.floor(monster.xp * 0.66)
    const hitpointsXp = monster.xp - attackXp
    playerStore.addExperience(attackStyle.value, attackXp)
    playerStore.addExperience('hitpoints', hitpointsXp)
    bountyStore.recordKill(monster.id)

    pushLog(`You defeated the ${monster.name}! +${gold} gold.`, 'level')

    for (const drop of monster.drops) {
      if (Math.random() * 100 > drop.chance) continue
      const item = getItemByName(drop.name)
      if (!item) continue
      inventoryStore.addItem(item, 1)
      const rare = item.rarity === 'rare' || item.rarity === 'epic'
      addLoot(item.id, item.name, item.icon, rare)
      pushLog(`Loot: ${item.name}`, 'loot')
      if (rare) {
        toast({ title: `${item.rarity === 'epic' ? 'Epic' : 'Rare'} drop!`, description: item.name })
      }
    }

    isRespawning.value = true
    playerCooldown.value = PLAYER_ATTACK_SPEED
    monsterCooldown.value = 0
    if (respawnTimer) clearTimeout(respawnTimer)
    respawnTimer = setTimeout(() => {
      monsterHp.value = monster.health
      isRespawning.value = false
      monsterCooldown.value = monster.speed * 1000
    }, MONSTER_RESPAWN_DELAY)
  }

  function onDeath(): void {
    isActive.value = false
    stopLoop()
    if (respawnTimer) clearTimeout(respawnTimer)
    respawnTimer = null
    heavyReady.value = false
    guardRemaining.value = 0
    pushLog('You have died. The world goes dark...', 'death')
    toast({
      title: 'You died',
      description: `The ${selectedMonster.value.name} was too much. Respawn to try again.`,
      variant: 'destructive',
    })
  }

  function tick(): void {
    if (!isActive.value) return
    const now = Date.now()
    const delta = Math.min(now - lastTick, 1500)
    lastTick = now

    playerCooldown.value = Math.max(0, playerCooldown.value - delta)
    monsterCooldown.value = Math.max(0, monsterCooldown.value - delta)
    guardRemaining.value = Math.max(0, guardRemaining.value - delta)
    for (const ability of ABILITIES) {
      cooldowns[ability.id] = Math.max(0, cooldowns[ability.id] - delta)
    }

    if (!isRespawning.value && monsterHp.value > 0 && playerCooldown.value <= 0) {
      playerAttack()
    }
    if (isActive.value && !isRespawning.value && monsterHp.value > 0 && monsterCooldown.value <= 0) {
      monsterAttack()
    }
    if (isActive.value) tryAutoEat()
  }

  function ensureLoop(): void {
    if (!import.meta.client || timer) return
    lastTick = Date.now()
    timer = setInterval(tick, TICK_INTERVAL)
  }

  function stopLoop(): void {
    if (timer) clearInterval(timer)
    timer = null
  }

  function start(): void {
    if (isActive.value) return
    if (playerStore.isDead) {
      toast({ title: 'You are dead', description: 'Respawn before fighting again.', variant: 'destructive' })
      return
    }
    if (isRespawning.value) return
    if (monsterHp.value <= 0) monsterHp.value = selectedMonster.value.health

    gatherStore.stopGathering()
    resetAbilities()

    isActive.value = true
    playerCooldown.value = 600
    monsterCooldown.value = 900
    pushLog(`You engage the ${selectedMonster.value.name}.`, 'system')
    ensureLoop()
  }

  function stop(message?: string): void {
    if (isActive.value) pushLog(message ?? 'You retreat from battle.', 'system')
    isActive.value = false
    playerCooldown.value = 0
    monsterCooldown.value = 0
    heavyReady.value = false
    guardRemaining.value = 0
    stopLoop()
    if (respawnTimer) clearTimeout(respawnTimer)
    respawnTimer = null
    isRespawning.value = false
  }

  function selectMonster(id: number): void {
    const monster = getMonster(id)
    if (!monster) return
    stop()
    selectedMonsterId.value = monster.id
    monsterHp.value = monster.health
    isRespawning.value = false
    log.value = []
    loot.value = []
    goldEarned.value = 0
    kills.value = 0
    resetAbilities()
    pushLog(`You approach the ${monster.name} (level ${monster.level}).`, 'system')
  }

  function respawn(): void {
    playerStore.respawn()
    monsterHp.value = selectedMonster.value.health
    log.value = []
    resetAbilities()
    pushLog('You awaken at full strength.', 'system')
  }

  function setAttackStyle(style: AttackStyle): void {
    attackStyle.value = style
  }

  function setAutoEat(value: boolean): void {
    autoEat.value = value
  }

  function hydrate(saved?: { monsterId?: number, attackStyle?: AttackStyle, autoEat?: boolean }): void {
    const monster = getMonster(saved?.monsterId)
    if (monster) {
      selectedMonsterId.value = monster.id
      monsterHp.value = monster.health
    }
    if (saved?.attackStyle && ['attack', 'strength', 'defense'].includes(saved.attackStyle)) {
      attackStyle.value = saved.attackStyle
    }
    if (typeof saved?.autoEat === 'boolean') autoEat.value = saved.autoEat
    isActive.value = false
  }

  const attackStyles: Array<{ name: AttackStyle, label: string, icon: string, description: string }> = [
    { name: 'attack', label: 'Accurate', icon: '⚔️', description: 'Trains Attack.' },
    { name: 'strength', label: 'Aggressive', icon: '💪', description: 'Trains Strength.' },
    { name: 'defense', label: 'Defensive', icon: '🛡️', description: 'Trains Defense.' },
  ]

  return {
    selectedMonsterId,
    selectedMonster,
    sortedMonsters,
    monsterHp,
    monsterHealthPercentage,
    isActive,
    isRespawning,
    attackStyle,
    attackStyles,
    autoEat,
    log,
    recentLog,
    loot,
    floaters,
    kills,
    goldEarned,
    monsterHitKey,
    playerHitKey,
    monsterHitCrit,
    playerCooldown,
    monsterCooldown,
    playerAttackProgress,
    monsterAttackProgress,
    abilities: ABILITIES,
    cooldowns,
    heavyReady,
    guardActive,
    guardRemaining,
    useAbility,
    start,
    stop,
    selectMonster,
    respawn,
    setAttackStyle,
    setAutoEat,
    hydrate,
  }
})
