import { computed } from 'vue'
import { toast } from '@/components/ui/toast/use-toast'
import { itemStatLines } from '~/lib/game'
import { useEquipmentStore, EQUIPMENT_SLOTS } from '~/composable/useEquipment'
import { useInventoryStore } from '~/composable/useInventory'
import type { EquipmentSlot, Item } from '~/types'

export function gearPower(item: Item | null): number {
  if (!item?.stats) return 0
  const stats = item.stats
  return (stats.attack ?? 0) * 2
    + (stats.strength ?? 0) * 2
    + (stats.defense ?? 0) * 1.5
    + (stats.hitpoints ?? 0) * 0.3
    + (stats.crit ?? 0) * 3
    + (stats.goldBonus ?? 0) * 0.5
}

export function useGear() {
  const equipment = useEquipmentStore()
  const inventory = useInventoryStore()

  function equip(item: Item, silent = false): boolean {
    if (!item.slot) return false
    if (!inventory.hasItem(item.id)) {
      toast({ title: 'Not in your bag', description: item.name, variant: 'destructive' })
      return false
    }

    const previous = equipment.equip(item)
    inventory.removeItem(item.id, 1)
    if (previous) inventory.addItem(previous, 1)

    if (!silent) {
      toast({
        title: `Equipped ${item.name}`,
        description: itemStatLines(item.stats).join(' · '),
      })
    }
    return true
  }

  function unequip(slot: EquipmentSlot): boolean {
    const item = equipment.unequip(slot)
    if (!item) return false
    inventory.addItem(item, 1)
    toast({ title: `Unequipped ${item.name}` })
    return true
  }

  /** Equip the strongest item in the bag for every slot. */
  function autoEquip(): number {
    let changed = 0
    for (const slot of EQUIPMENT_SLOTS) {
      const current = equipment.equipped[slot.id]
      const candidates = inventory.inventory
        .filter(item => item.slot === slot.id && (item.quantity ?? 0) > 0)
        .sort((a, b) => gearPower(b) - gearPower(a))
      const best = candidates[0]
      if (best && gearPower(best) > gearPower(current)) {
        if (equip(best, true)) changed++
      }
    }
    if (changed > 0) {
      toast({ title: 'Loadout updated', description: `Equipped ${changed} better piece${changed === 1 ? '' : 's'}.` })
    }
    else {
      toast({ title: 'Nothing better in your bag' })
    }
    return changed
  }

  const hasUpgrades = computed(() =>
    EQUIPMENT_SLOTS.some((slot) => {
      const current = equipment.equipped[slot.id]
      return inventory.inventory.some(item => item.slot === slot.id && gearPower(item) > gearPower(current))
    }),
  )

  return { equipment, equip, unequip, autoEquip, hasUpgrades }
}
