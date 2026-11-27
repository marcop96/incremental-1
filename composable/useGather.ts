import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { toast } from '@/components/ui/toast/use-toast'
import { TICK_INTERVAL, getItemById, getResource } from '~/lib/game'
import { useBountyStore } from '~/composable/useBounties'
import { useCampStore } from '~/composable/useCamp'
import { useInventoryStore } from '~/composable/useInventory'
import { usePlayerStore } from '~/composable/usePlayer'
import { useSkillStore } from '~/composable/useSkills'
import type { Resource } from '~/types'

const MAX_OFFLINE_ACTIONS = 50000

export interface GatherGain {
  key: number
  itemId: number
  name: string
  icon: string
  xp: number
  amount: number
}

export interface OfflineGatherReport {
  resourceName: string
  skillName: string
  actions: number
  xp: number
  itemName: string
  icon: string
  seconds: number
}

export const useGatherStore = defineStore('gather', () => {
  const inventoryStore = useInventoryStore()
  const playerStore = usePlayerStore()
  const skillStore = useSkillStore()
  const campStore = useCampStore()
  const bountyStore = useBountyStore()

  const activeResourceId = ref<number | null>(null)
  const elapsed = ref(0)
  const totalActions = ref(0)
  const lastGain = ref<GatherGain | null>(null)

  let timer: ReturnType<typeof setInterval> | null = null
  let lastTick = 0
  let gainKey = 0

  const activeResource = computed(() => getResource(activeResourceId.value))
  const isGathering = computed(() => activeResource.value !== null)
  const durationMs = computed(() =>
    Math.max(100, ((activeResource.value?.timeToGather ?? 1) * 1000) / campStore.bonuses.gatherSpeed),
  )
  const progress = computed(() => {
    if (!activeResource.value) return 0
    return Math.min(100, (elapsed.value / durationMs.value) * 100)
  })
  const remainingMs = computed(() => (activeResource.value ? Math.max(0, durationMs.value - elapsed.value) : 0))
  const xpPerHour = computed(() => {
    const resource = activeResource.value
    if (!resource) return 0
    return (3600 / (durationMs.value / 1000)) * resource.experienceGiven
  })
  const actionsPerHour = computed(() => {
    if (!activeResource.value) return 0
    return 3600 / (durationMs.value / 1000)
  })

  function hasRequirements(resource: Resource, notify = false): boolean {
    const skill = skillStore.byName(resource.skillName)
    if (!skill) return false
    if (skill.level < resource.requiredLevel) {
      if (notify) {
        toast({
          title: 'Level too low',
          description: `You need ${resource.skillName} level ${resource.requiredLevel}.`,
          variant: 'destructive',
        })
      }
      return false
    }
    if (resource.inputItemId && !inventoryStore.hasItem(resource.inputItemId)) {
      if (notify) {
        const input = getItemById(resource.inputItemId)
        toast({
          title: 'Missing materials',
          description: `You need ${input?.name ?? 'an item'} to do that.`,
          variant: 'destructive',
        })
      }
      return false
    }
    return true
  }

  function completeAction(resource: Resource): boolean {
    const skill = skillStore.byName(resource.skillName)
    if (!skill || skill.level < resource.requiredLevel) {
      stopGathering()
      return false
    }
    if (resource.inputItemId && !inventoryStore.hasItem(resource.inputItemId)) {
      stopGathering()
      toast({
        title: 'Out of materials',
        description: `${getItemById(resource.inputItemId)?.name ?? 'Material'} ran out.`,
        variant: 'destructive',
      })
      return false
    }

    if (resource.inputItemId) inventoryStore.removeItem(resource.inputItemId, 1)
    const double = Math.random() < campStore.bonuses.doubleDrop
    const amount = double ? 2 : 1
    inventoryStore.addItem(resource.outputItemId, amount)
    playerStore.addExperience(resource.skillName, resource.experienceGiven)
    bountyStore.recordResource(resource.id, 1)
    totalActions.value += 1

    const item = getItemById(resource.outputItemId)
    lastGain.value = {
      key: ++gainKey,
      itemId: resource.outputItemId,
      name: item?.name ?? 'Item',
      icon: item?.icon ?? '❔',
      xp: resource.experienceGiven,
      amount,
    }
    return true
  }

  function advance(milliseconds: number): void {
    const resource = activeResource.value
    if (!resource) return
    elapsed.value += milliseconds
    const duration = durationMs.value
    let guard = 0
    while (elapsed.value >= duration && guard < 200) {
      guard++
      if (!completeAction(resource)) return
      elapsed.value -= duration
    }
  }

  function ensureLoop(): void {
    if (!import.meta.client || timer) return
    lastTick = Date.now()
    timer = setInterval(() => {
      const now = Date.now()
      const delta = now - lastTick
      lastTick = now
      // A long gap means the tab slept or was suspended: fast-forward the action.
      if (delta > 120_000) applyOffline(delta)
      else advance(delta)
    }, TICK_INTERVAL)
  }

  function stopLoop(): void {
    if (timer) clearInterval(timer)
    timer = null
  }

  function stopGathering(): void {
    stopLoop()
    activeResourceId.value = null
    elapsed.value = 0
    lastGain.value = null
  }

  function startGathering(resource: Resource): void {
    if (!hasRequirements(resource, true)) return
    if (activeResourceId.value === resource.id) return
    stopGathering()
    activeResourceId.value = resource.id
    elapsed.value = 0
    ensureLoop()
  }

  function toggleGathering(resource: Resource): void {
    if (activeResourceId.value === resource.id) stopGathering()
    else startGathering(resource)
  }

  /** Restore a persisted action without running the offline simulation yet. */
  function restore(resourceId: number, elapsedMs = 0): void {
    if (!getResource(resourceId)) return
    activeResourceId.value = resourceId
    elapsed.value = Math.max(0, elapsedMs)
    if (import.meta.client) ensureLoop()
  }

  /**
   * Fast-forward an active action for `milliseconds` (used after loading a save).
   * Input-limited actions consume only what the player actually owns.
   */
  function applyOffline(milliseconds: number): OfflineGatherReport | null {
    const resource = activeResource.value
    if (!resource) return null
    const duration = durationMs.value
    const effectiveMs = milliseconds * campStore.bonuses.offlineMultiplier
    let actions = Math.floor(effectiveMs / duration)
    if (actions <= 0) return null
    actions = Math.min(actions, MAX_OFFLINE_ACTIONS)
    if (resource.inputItemId) {
      actions = Math.min(actions, inventoryStore.quantityOf(resource.inputItemId))
    }
    if (actions <= 0) {
      stopGathering()
      return null
    }

    if (resource.inputItemId) inventoryStore.removeItem(resource.inputItemId, actions)
    const bonus = Math.floor(actions * campStore.bonuses.doubleDrop)
    inventoryStore.addItem(resource.outputItemId, actions + bonus)
    playerStore.addExperience(resource.skillName, resource.experienceGiven * actions, true)
    bountyStore.recordResource(resource.id, actions, true)
    totalActions.value += actions
    elapsed.value = 0
    ensureLoop()

    const item = getItemById(resource.outputItemId)
    return {
      resourceName: resource.name,
      skillName: resource.skillName,
      actions,
      xp: resource.experienceGiven * actions,
      itemName: item?.name ?? 'items',
      icon: item?.icon ?? '❔',
      seconds: Math.floor(milliseconds / 1000),
    }
  }

  return {
    activeResourceId,
    activeResource,
    isGathering,
    elapsed,
    progress,
    remainingMs,
    durationMs,
    totalActions,
    lastGain,
    xpPerHour,
    actionsPerHour,
    hasRequirements,
    startGathering,
    stopGathering,
    toggleGathering,
    restore,
    applyOffline,
  }
})
