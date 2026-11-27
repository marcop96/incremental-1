import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { toast } from '@/components/ui/toast/use-toast'
import { getItem, getItemById, getItemByName } from '~/lib/game'
import { useCampStore } from '~/composable/useCamp'
import { usePlayerStore } from '~/composable/usePlayer'
import type { Item } from '~/types'

const STARTER_ITEMS: Array<{ id: number, quantity: number }> = [
  { id: 2101, quantity: 5 }, // Cooked Shrimp — a little food to start the journey
]

export const useInventoryStore = defineStore('inventory', () => {
  const playerStore = usePlayerStore()
  const campStore = useCampStore()

  const starterInventory: Item[] = []
  for (const { id, quantity } of STARTER_ITEMS) {
    const item = getItemById(id)
    if (item) starterInventory.push({ ...item, quantity })
  }
  const inventory = ref<Item[]>(starterInventory)

  const totalItems = computed(() => inventory.value.reduce((total, item) => total + (item.quantity ?? 0), 0))
  const totalValue = computed(() => inventory.value.reduce((total, item) => total + item.value * (item.quantity ?? 0), 0))
  const foodItems = computed(() => inventory.value.filter(item => (item.heal ?? 0) > 0))

  function quantityOf(id: number): number {
    return inventory.value.find(item => item.id === id)?.quantity ?? 0
  }

  function hasItem(id: number, quantity = 1): boolean {
    return quantityOf(id) >= quantity
  }

  function addItem(itemOrId: Item | number | string, quantity = 1): Item | null {
    if (quantity <= 0) return null
    const item = typeof itemOrId === 'object'
      ? itemOrId
      : typeof itemOrId === 'number'
        ? getItemById(itemOrId)
        : getItemByName(itemOrId)

    if (!item) {
      console.warn('[inventory] unknown item:', itemOrId)
      return null
    }

    const existing = inventory.value.find(entry => entry.id === item.id)
    if (existing) {
      existing.quantity = (existing.quantity ?? 0) + quantity
      return existing
    }

    const entry: Item = { ...item, quantity }
    inventory.value.push(entry)
    return entry
  }

  function removeItem(idOrName: number | string, quantity = 1): boolean {
    const item = typeof idOrName === 'number' ? getItemById(idOrName) : getItemByName(idOrName)
    if (!item) return false
    const index = inventory.value.findIndex(entry => entry.id === item.id)
    if (index === -1) return false
    const entry = inventory.value[index]!
    const remaining = (entry.quantity ?? 0) - quantity
    if (remaining > 0) {
      entry.quantity = remaining
    }
    else {
      inventory.value.splice(index, 1)
    }
    return true
  }

  function healValue(idOrName: number | string): number {
    const item = typeof idOrName === 'number' ? getItemById(idOrName) : getItemByName(idOrName)
    if (!item) return 0
    return Math.round((item.heal ?? 0) * campStore.bonuses.foodMultiplier)
  }

  function useItem(idOrName: number | string, silent = false): boolean {
    const item = typeof idOrName === 'number' ? getItemById(idOrName) : getItemByName(idOrName)
    if (!item) return false
    if (!item.heal) {
      if (!silent) toast({ title: 'Not edible', description: `${item.name} cannot be eaten.`, variant: 'destructive' })
      return false
    }
    if (!hasItem(item.id)) return false
    if (playerStore.currentHealth >= playerStore.maxHealth) {
      if (!silent) toast({ title: 'Already at full health', description: 'Save that meal for later.' })
      return false
    }

    const healed = playerStore.heal(healValue(item.id))
    removeItem(item.id, 1)
    if (!silent) {
      toast({ title: `Ate ${item.name}`, description: `Restored ${healed} health.` })
    }
    return true
  }

  function priceOf(idOrName: number | string): number {
    const item = typeof idOrName === 'number' ? getItemById(idOrName) : getItemByName(idOrName)
    if (!item) return 0
    return Math.max(5, Math.round(item.value))
  }

  function buyItem(idOrName: number | string, quantity = 1): boolean {
    const item = typeof idOrName === 'number' ? getItemById(idOrName) : getItemByName(idOrName)
    if (!item) return false
    const price = priceOf(item.id) * quantity
    if (!playerStore.spendGold(price)) {
      toast({ title: 'Not enough gold', description: `${item.name} costs ${price} gold.`, variant: 'destructive' })
      return false
    }
    addItem(item, quantity)
    toast({ title: `Bought ${quantity}× ${item.name}`, description: `-${price} gold` })
    return true
  }

  function sellItem(idOrName: number | string, quantity = 1): number {
    const item = typeof idOrName === 'number' ? getItemById(idOrName) : getItemByName(idOrName)
    if (!item) return 0
    const owned = quantityOf(item.id)
    if (owned <= 0) return 0
    const amount = Math.min(quantity, owned)
    const coins = Math.max(1, Math.floor(item.value * amount * 0.6))
    removeItem(item.id, amount)
    playerStore.addGold(coins)
    toast({ title: `Sold ${amount}× ${item.name}`, description: `+${coins} gold` })
    return coins
  }

  /** Pick the best food in the bag, preferring the smallest useful heal. */
  function bestFood(): Item | null {
    const missing = playerStore.maxHealth - playerStore.currentHealth
    if (missing <= 0) return null
    const candidates = inventory.value
      .filter(item => (item.heal ?? 0) > 0 && (item.quantity ?? 0) > 0)
      .sort((a, b) => (a.heal ?? 0) - (b.heal ?? 0))
    return candidates.find(item => (item.heal ?? 0) >= missing) ?? candidates.at(-1) ?? null
  }

  function hydrate(saved: Array<Partial<Item> & { id?: number }> | undefined): void {
    if (!Array.isArray(saved)) return
    const restored: Item[] = []
    for (const entry of saved) {
      const item = getItem(entry?.id)
      const quantity = Math.max(0, Math.floor(Number(entry?.quantity) || 0))
      if (!item || quantity <= 0) continue
      const existing = restored.find(existing => existing.id === item.id)
      if (existing) existing.quantity = (existing.quantity ?? 0) + quantity
      else restored.push({ ...item, quantity })
    }
    inventory.value = restored
  }

  /** Old name kept for compatibility. */
  const findItemInDataBase = (name?: string, id?: number): Item | null =>
    getItem(name ?? id ?? null)
  const findItemById = (id: number) => inventory.value.find(item => item.id === id) ?? null
  const findItemByName = (name: string) => inventory.value.find(item => item.name === name) ?? null

  return {
    inventory,
    totalItems,
    totalValue,
    foodItems,
    quantityOf,
    hasItem,
    addItem,
    removeItem,
    useItem,
    healValue,
    sellItem,
    buyItem,
    priceOf,
    bestFood,
    hydrate,
    findItemInDataBase,
    findItemById,
    findItemByName,
  }
})
