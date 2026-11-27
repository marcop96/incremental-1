import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getItemById } from '~/lib/game'
import type { EquipmentSlot, Item, ItemStats } from '~/types'

export const EQUIPMENT_SLOTS: Array<{ id: EquipmentSlot, label: string, icon: string }> = [
  { id: 'weapon', label: 'Weapon', icon: '⚔️' },
  { id: 'armor', label: 'Armor', icon: '🥋' },
  { id: 'trinket', label: 'Trinket', icon: '💎' },
]

const emptyEquipped = (): Record<EquipmentSlot, Item | null> => ({
  weapon: null,
  armor: null,
  trinket: null,
})

const emptyStats = (): Required<ItemStats> => ({
  attack: 0,
  strength: 0,
  defense: 0,
  hitpoints: 0,
  crit: 0,
  goldBonus: 0,
})

export const useEquipmentStore = defineStore('equipment', () => {
  const equipped = ref<Record<EquipmentSlot, Item | null>>(emptyEquipped())

  const stats = computed<Required<ItemStats>>(() => {
    const total = emptyStats()
    for (const slot of EQUIPMENT_SLOTS) {
      const item = equipped.value[slot.id]
      if (!item?.stats) continue
      total.attack += item.stats.attack ?? 0
      total.strength += item.stats.strength ?? 0
      total.defense += item.stats.defense ?? 0
      total.hitpoints += item.stats.hitpoints ?? 0
      total.crit += item.stats.crit ?? 0
      total.goldBonus += item.stats.goldBonus ?? 0
    }
    return total
  })

  const critChance = computed(() => Math.min(0.6, stats.value.crit / 100))
  const goldBonus = computed(() => stats.value.goldBonus / 100)

  const power = computed(() =>
    stats.value.attack
    + stats.value.strength
    + stats.value.defense
    + stats.value.hitpoints / 2
    + stats.value.crit * 2
    + stats.value.goldBonus,
  )

  const equippedList = computed(() =>
    EQUIPMENT_SLOTS
      .map(slot => ({ slot: slot.id, item: equipped.value[slot.id] }))
      .filter((entry): entry is { slot: EquipmentSlot, item: Item } => entry.item !== null),
  )

  function isEquipped(itemId: number): boolean {
    return EQUIPMENT_SLOTS.some(slot => equipped.value[slot.id]?.id === itemId)
  }

  /** Equip an item and return whatever occupied the slot before. */
  function equip(item: Item): Item | null {
    if (!item.slot) return null
    const previous = equipped.value[item.slot]
    equipped.value[item.slot] = { ...item, quantity: 1 }
    return previous ? { ...previous } : null
  }

  function unequip(slot: EquipmentSlot): Item | null {
    const item = equipped.value[slot]
    equipped.value[slot] = null
    return item ? { ...item } : null
  }

  function clear(): void {
    equipped.value = emptyEquipped()
  }

  function hydrate(saved: Partial<Record<EquipmentSlot, number | null>> | undefined): void {
    const next = emptyEquipped()
    if (saved) {
      for (const slot of EQUIPMENT_SLOTS) {
        const item = getItemById(Number(saved[slot.id]) || 0)
        next[slot.id] = item && item.slot === slot.id ? { ...item, quantity: 1 } : null
      }
    }
    equipped.value = next
  }

  function serialize(): Record<EquipmentSlot, number | null> {
    return {
      weapon: equipped.value.weapon?.id ?? null,
      armor: equipped.value.armor?.id ?? null,
      trinket: equipped.value.trinket?.id ?? null,
    }
  }

  return {
    equipped,
    equippedList,
    stats,
    critChance,
    goldBonus,
    power,
    isEquipped,
    equip,
    unequip,
    clear,
    hydrate,
    serialize,
  }
})
