import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { toast } from '@/components/ui/toast/use-toast'
import { formatDuration, formatNumber } from '~/lib/game'
import { useBountyStore } from '~/composable/useBounties'
import { useCampStore } from '~/composable/useCamp'
import { useCombatStore } from '~/composable/useCombat'
import { useEquipmentStore } from '~/composable/useEquipment'
import { useGatherStore } from '~/composable/useGather'
import { useInventoryStore } from '~/composable/useInventory'
import { usePlayerStore } from '~/composable/usePlayer'
import { useSkillStore } from '~/composable/useSkills'
import type { AttackStyle } from '~/composable/useCombat'
import type { Bounty, EquipmentSlot, Skill } from '~/types'

const SAVE_KEY = 'emberfall.save.v1'
const SAVE_VERSION = 1
const SAVE_DEBOUNCE = 1000
const OFFLINE_CAP_MS = 8 * 60 * 60 * 1000

interface SaveData {
  version: number
  savedAt: number
  skills: Array<Pick<Skill, 'name' | 'level' | 'xp'>>
  activeSkillId: number | null
  inventory: Array<{ id: number, quantity: number }>
  player: { gold: number, currentHealth: number, kills: number }
  gather: { resourceId: number | null, elapsed: number, totalActions?: number }
  combat: { monsterId: number, attackStyle: AttackStyle, autoEat: boolean }
  equipment: Record<EquipmentSlot, number | null>
  camp: Record<string, number>
  bounties: { active: Bounty[], completed: number }
}

export type SaveStatus = 'idle' | 'saving' | 'saved'

export interface OfflineReport {
  seconds: number
  actions: number
  resourceName: string
  itemName: string
  icon: string
  xp: number
}

export const useSaveStore = defineStore('save', () => {
  const skillStore = useSkillStore()
  const playerStore = usePlayerStore()
  const inventoryStore = useInventoryStore()
  const gatherStore = useGatherStore()
  const combatStore = useCombatStore()
  const campStore = useCampStore()
  const equipmentStore = useEquipmentStore()
  const bountyStore = useBountyStore()

  const isReady = ref(false)
  const saveStatus = ref<SaveStatus>('idle')
  const lastSavedAt = ref(0)
  const offlineReport = ref<OfflineReport | null>(null)

  let started = false
  let saveTimer: ReturnType<typeof setTimeout> | null = null
  let idleTimer: ReturnType<typeof setTimeout> | null = null

  function snapshot(): SaveData {
    return {
      version: SAVE_VERSION,
      savedAt: Date.now(),
      skills: skillStore.skills.map(skill => ({ name: skill.name, level: skill.level, xp: skill.xp })),
      activeSkillId: skillStore.activeSkillId,
      inventory: inventoryStore.inventory.map(item => ({ id: item.id, quantity: item.quantity ?? 0 })),
      player: {
        gold: playerStore.gold,
        currentHealth: playerStore.currentHealth,
        kills: playerStore.kills,
      },
      gather: {
        resourceId: gatherStore.activeResourceId,
        elapsed: gatherStore.elapsed,
        totalActions: gatherStore.totalActions,
      },
      combat: {
        monsterId: combatStore.selectedMonsterId,
        attackStyle: combatStore.attackStyle,
        autoEat: combatStore.autoEat,
      },
      equipment: equipmentStore.serialize(),
      camp: campStore.serialize(),
      bounties: bountyStore.serialize(),
    }
  }

  function saveNow(): void {
    if (!import.meta.client || !isReady.value) return
    try {
      const data = snapshot()
      localStorage.setItem(SAVE_KEY, JSON.stringify(data))
      lastSavedAt.value = data.savedAt
      saveStatus.value = 'saved'
      if (idleTimer) clearTimeout(idleTimer)
      idleTimer = setTimeout(() => {
        saveStatus.value = 'idle'
      }, 2000)
    }
    catch (error) {
      console.warn('[save] could not persist game', error)
    }
  }

  function scheduleSave(): void {
    if (!import.meta.client || !isReady.value) return
    // Throttle rather than debounce: gathering changes state every 100ms,
    // which would otherwise reset a debounce timer forever.
    if (saveTimer) return
    saveStatus.value = 'saving'
    saveTimer = setTimeout(() => {
      saveTimer = null
      saveNow()
    }, SAVE_DEBOUNCE)
  }

  function readLegacy(): Partial<SaveData> | null {
    try {
      const rawSkills = localStorage.getItem('playerSkills')
      const rawInventory = localStorage.getItem('playerInventory')
      const rawActive = localStorage.getItem('activeSkill')
      if (!rawSkills && !rawInventory) return null

      const skills = rawSkills ? JSON.parse(rawSkills) : []
      const active = rawActive ? JSON.parse(rawActive) : null
      const activeName = typeof active?.name === 'string' ? active.name : null
      const activeId = activeName
        ? skillStore.skills.find(skill => skill.name === activeName)?.id ?? null
        : null

      return {
        skills,
        activeSkillId: activeId,
        inventory: rawInventory ? JSON.parse(rawInventory) : [],
      }
    }
    catch {
      return null
    }
  }

  function load(): void {
    if (!import.meta.client) return
    let data: Partial<SaveData> | null = null
    try {
      const raw = localStorage.getItem(SAVE_KEY)
      data = raw ? JSON.parse(raw) : readLegacy()
    }
    catch (error) {
      console.warn('[save] save file was corrupt, starting fresh', error)
    }

    if (!data) return

    if (Array.isArray(data.skills)) skillStore.replaceSkills(data.skills)
    if (data.activeSkillId !== undefined) skillStore.setActiveSkill(data.activeSkillId)
    campStore.hydrate(data.camp)
    equipmentStore.hydrate(data.equipment)
    if (Array.isArray(data.inventory)) inventoryStore.hydrate(data.inventory)
    if (data.player) playerStore.hydrate(data.player)
    combatStore.hydrate(data.combat)
    bountyStore.hydrate(data.bounties)

    const savedAt = Number(data.savedAt) || Date.now()
    lastSavedAt.value = savedAt
    const away = Math.min(Math.max(0, Date.now() - savedAt), OFFLINE_CAP_MS)
    const gather = data.gather
    if (gather?.totalActions) gatherStore.totalActions = gather.totalActions

    if (gather?.resourceId && away > 5000) {
      gatherStore.restore(gather.resourceId, gather.elapsed ?? 0)
      const report = gatherStore.applyOffline(away)
      if (report) {
        offlineReport.value = report
        toast({
          title: 'Welcome back!',
          description: `${formatNumber(report.actions)}× ${report.itemName} gathered while you were away (${formatDuration(report.seconds)}, +${formatNumber(report.xp)} XP).`,
        })
      }
      else {
        gatherStore.stopGathering()
      }
    }
    else if (gather?.resourceId) {
      gatherStore.restore(gather.resourceId, gather.elapsed ?? 0)
    }

    if (!offlineReport.value && away > 60_000) {
      toast({
        title: 'Welcome back!',
        description: `You were away for ${formatDuration(away / 1000)}.`,
      })
      offlineReport.value = {
        seconds: Math.floor(away / 1000),
        actions: 0,
        resourceName: '',
        itemName: '',
        icon: '🌙',
        xp: 0,
      }
    }
  }

  function start(): void {
    if (!import.meta.client || started) return
    started = true

    load()
    bountyStore.ensure()
    isReady.value = true

    watch(snapshot, scheduleSave, { deep: true })

    // Campfire recovery: only outside combat, so it cannot trivialize a fight.
    setInterval(() => {
      if (!combatStore.isActive && !playerStore.isDead && campStore.bonuses.regen > 0) {
        playerStore.heal(campStore.bonuses.regen)
      }
    }, 5000)

    window.addEventListener('beforeunload', saveNow)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveNow()
    })

    // Periodic safety net in case a mutation slips past the watcher.
    setInterval(saveNow, 20000)
    saveNow()
  }

  function dismissOfflineReport(): void {
    offlineReport.value = null
  }

  function resetGame(): void {
    if (!import.meta.client) return
    localStorage.removeItem(SAVE_KEY)
    localStorage.removeItem('playerSkills')
    localStorage.removeItem('playerInventory')
    localStorage.removeItem('activeSkill')
    window.location.reload()
  }

  return {
    isReady,
    saveStatus,
    lastSavedAt,
    offlineReport,
    start,
    saveNow,
    dismissOfflineReport,
    resetGame,
  }
})
