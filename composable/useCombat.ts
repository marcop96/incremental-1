import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { toast } from '@/components/ui/toast/use-toast'
import {
  MONSTERS,
  TICK_INTERVAL,
  clamp,
  getItemByName,
  getMonster,
  rollDamage,
} from '~/lib/game'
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

export interface LootEntry {
  itemId: number
  name: string
  icon: string
  count: number
  rare: boolean
}

export const useCombatStore = defineStore('combat', () => {
  const playerStore = usePlayerStore()
  const inventoryStore = useInventoryStore()
  const gatherStore = useGatherStore()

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

  function playerAttack(): void {
    const monster = selectedMonster.value
    const stats = playerStore.stats
    const damage = rollDamage(stats.attack, stats.strength, monster.defense)

    if (damage === 0) {
      addFloater('monster', 'MISS', 'miss')
      pushLog(`You swing at the ${monster.name} and miss.`, 'player')
    }
    else {
      monsterHp.value = Math.max(0, monsterHp.value - damage)
      addFloater('monster', `-${damage}`, 'damage')
      pushLog(`You hit the ${monster.name} for ${damage}.`, 'player', damage)
    }

    playerCooldown.value = PLAYER_ATTACK_SPEED
    if (monsterHp.value <= 0) onKill()
  }

  function monsterAttack(): void {
    const monster = selectedMonster.value
    const damage = rollDamage(monster.attack, monster.strength, playerStore.stats.defense)

    if (damage === 0) {
      addFloater('player', 'MISS', 'miss')
      pushLog(`The ${monster.name} misses you.`, 'monster')
    }
    else {
      playerStore.takeDamage(damage)
      addFloater('player', `-${damage}`, 'damage')
      pushLog(`The ${monster.name} hits you for ${damage}.`, 'monster', damage)
    }

    monsterCooldown.value = monster.speed * 1000
    if (playerStore.isDead) onDeath()
  }

  function tryAutoEat(): void {
    if (!autoEat.value || playerStore.isDead) return
    if (playerStore.currentHealth > playerStore.maxHealth * AUTO_EAT_THRESHOLD) return
    const now = Date.now()
    if (now - lastEatAt < AUTO_EAT_COOLDOWN) return
    const food = inventoryStore.bestFood()
    if (!food) return
    const healed = playerStore.heal(food.heal ?? 0)
    inventoryStore.removeItem(food.id, 1)
    lastEatAt = now
    addFloater('player', `+${healed}`, 'heal')
    pushLog(`You eat ${food.name} and recover ${healed} health.`, 'system')
  }

  function onKill(): void {
    const monster = selectedMonster.value
    kills.value++
    playerStore.registerKill()
    playerStore.addGold(monster.gold)
    goldEarned.value += monster.gold

    const attackXp = Math.floor(monster.xp * 0.66)
    const hitpointsXp = monster.xp - attackXp
    playerStore.addExperience(attackStyle.value, attackXp)
    playerStore.addExperience('hitpoints', hitpointsXp)

    pushLog(`You defeated the ${monster.name}! +${monster.gold} gold.`, 'level')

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

    // Only one action at a time: fighting interrupts skilling.
    gatherStore.stopGathering()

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
    pushLog(`You approach the ${monster.name} (level ${monster.level}).`, 'system')
  }

  function respawn(): void {
    playerStore.respawn()
    monsterHp.value = selectedMonster.value.health
    log.value = []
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
    playerCooldown,
    monsterCooldown,
    playerAttackProgress,
    monsterAttackProgress,
    start,
    stop,
    selectMonster,
    respawn,
    setAttackStyle,
    setAutoEat,
    hydrate,
  }
})
