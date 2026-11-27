<script setup lang="ts">
import { computed } from 'vue'
import { Sparkles, Wand2, X } from 'lucide-vue-next'
import { EQUIPMENT_SLOTS, useEquipmentStore } from '~/composable/useEquipment'
import { useGear } from '~/composable/useGear'
import { itemStatLines } from '~/lib/game'

const props = withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })

const equipment = useEquipmentStore()
const gear = useGear()

const statChips = computed(() => {
  const stats = equipment.stats
  const chips: Array<{ label: string, value: string }> = []
  if (stats.attack) chips.push({ label: 'ATK', value: `+${stats.attack}` })
  if (stats.strength) chips.push({ label: 'STR', value: `+${stats.strength}` })
  if (stats.defense) chips.push({ label: 'DEF', value: `+${stats.defense}` })
  if (stats.hitpoints) chips.push({ label: 'HP', value: `+${stats.hitpoints}` })
  if (stats.crit) chips.push({ label: 'CRIT', value: `+${stats.crit}%` })
  if (stats.goldBonus) chips.push({ label: 'GOLD', value: `+${stats.goldBonus}%` })
  return chips
})
</script>

<template>
  <section
    class="panel p-4"
    :class="props.compact ? 'sm:p-4' : 'sm:p-5'"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <Sparkles class="h-4 w-4 text-ember-300" />
        <h2 class="heading text-sm font-semibold">
          Loadout
        </h2>
        <span class="chip !px-2 !py-0.5 !text-[10px]">Power {{ Math.round(equipment.power) }}</span>
      </div>
      <button
        class="btn-ghost !px-2.5 !py-1.5 !text-[10px]"
        :class="gear.hasUpgrades.value ? 'border-ember-400/30 text-ember-300' : ''"
        @click="gear.autoEquip()"
      >
        <Wand2 class="h-3 w-3" />
        Auto-equip
      </button>
    </div>

    <div class="mt-3 grid gap-2 sm:grid-cols-3">
      <div
        v-for="slot in EQUIPMENT_SLOTS"
        :key="slot.id"
        class="relative flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-black/20 p-2.5"
      >
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border text-xl"
          :class="equipment.equipped[slot.id] ? 'border-white/10 bg-white/[0.04]' : 'border-dashed border-white/10 text-parchment-faint'"
        >
          {{ equipment.equipped[slot.id]?.icon ?? slot.icon }}
        </div>
        <div class="min-w-0 flex-1">
          <div class="stat-label">
            {{ slot.label }}
          </div>
          <div
            class="truncate text-xs font-medium"
            :class="equipment.equipped[slot.id] ? 'text-parchment' : 'text-parchment-faint'"
          >
            {{ equipment.equipped[slot.id]?.name ?? 'Empty slot' }}
          </div>
          <div
            v-if="equipment.equipped[slot.id]"
            class="mt-0.5 flex flex-wrap gap-x-2 text-[9px] text-moss-300"
          >
            <span
              v-for="line in itemStatLines(equipment.equipped[slot.id]?.stats)"
              :key="line"
            >{{ line }}</span>
          </div>
          <div
            v-else
            class="text-[9px] text-parchment-faint"
          >
            Loot gear from monsters.
          </div>
        </div>
        <button
          v-if="equipment.equipped[slot.id]"
          class="shrink-0 rounded-md p-1 text-parchment-faint transition-colors hover:bg-white/5 hover:text-blood-400"
          title="Unequip"
          @click="gear.unequip(slot.id)"
        >
          <X class="h-3 w-3" />
        </button>
      </div>
    </div>

    <div
      v-if="statChips.length"
      class="mt-3 flex flex-wrap gap-1.5"
    >
      <span
        v-for="chip in statChips"
        :key="chip.label"
        class="rounded-md border border-white/[0.07] bg-black/25 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-parchment-muted"
      >
        {{ chip.label }} <span class="text-moss-300">{{ chip.value }}</span>
      </span>
    </div>
  </section>
</template>
