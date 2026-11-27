<script setup lang="ts">
import { computed, ref } from 'vue'
import { Backpack, Coins, Heart, Search, Sparkles } from 'lucide-vue-next'
import { formatNumber, getItemById } from '~/lib/game'
import { useEquipmentStore } from '~/composable/useEquipment'
import { useInventoryStore } from '~/composable/useInventory'
import { usePlayerStore } from '~/composable/usePlayer'
import EquipmentPanel from '~/components/game/EquipmentPanel.vue'
import ItemCard from '~/components/game/ItemCard.vue'
import type { Item, ItemType } from '~/types'

const inventoryStore = useInventoryStore()
const playerStore = usePlayerStore()
const equipmentStore = useEquipmentStore()

  type Filter = 'all' | ItemType
const filter = ref<Filter>('all')
const search = ref('')

const filters: Array<{ value: Filter, label: string, icon: string }> = [
  { value: 'all', label: 'All', icon: '🎒' },
  { value: 'food', label: 'Food', icon: '🍤' },
  { value: 'fish', label: 'Raw fish', icon: '🐟' },
  { value: 'log', label: 'Logs', icon: '🪵' },
  { value: 'ore', label: 'Ore', icon: '⛏️' },
  { value: 'equipment', label: 'Gear', icon: '⚔️' },
  { value: 'loot', label: 'Loot', icon: '💎' },
  { value: 'material', label: 'Materials', icon: '🌫️' },
]

const rarityOrder: Record<string, number> = { epic: 0, rare: 1, uncommon: 2, common: 3 }

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return [...inventoryStore.inventory]
    .filter((item) => {
      if (filter.value !== 'all' && item.type !== filter.value) return false
      if (term && !item.name.toLowerCase().includes(term)) return false
      return (item.quantity ?? 0) > 0
    })
    .sort((a, b) => {
      const rarity = (rarityOrder[a.rarity ?? 'common'] ?? 4) - (rarityOrder[b.rarity ?? 'common'] ?? 4)
      if (rarity !== 0) return rarity
      return a.name.localeCompare(b.name)
    })
})

const foodCount = computed(() => inventoryStore.foodItems.reduce((total, item) => total + (item.quantity ?? 0), 0))
const lootCount = computed(() => inventoryStore.inventory.filter(item => item.type === 'loot').length)

const counts = computed<Record<Filter, number>>(() => ({
  all: inventoryStore.inventory.length,
  food: inventoryStore.inventory.filter(item => item.type === 'food').length,
  fish: inventoryStore.inventory.filter(item => item.type === 'fish').length,
  log: inventoryStore.inventory.filter(item => item.type === 'log').length,
  ore: inventoryStore.inventory.filter(item => item.type === 'ore').length,
  loot: inventoryStore.inventory.filter(item => item.type === 'loot').length,
  material: inventoryStore.inventory.filter(item => item.type === 'material').length,
  equipment: inventoryStore.inventory.filter(item => item.type === 'equipment').length,
}))

const merchantIds = [2101, 2106, 2111, 2113]
const merchant = computed(() =>
  merchantIds
    .map((id) => {
      const item = getItemById(id)
      return item ? { item, price: inventoryStore.priceOf(id) } : null
    })
    .filter((entry): entry is { item: Item, price: number } => entry !== null),
)

function sellAllLoot(): void {
  const loot = inventoryStore.inventory.filter(item => item.type === 'loot' && (item.quantity ?? 0) > 0)
  for (const item of [...loot]) {
    inventoryStore.sellItem(item.id, item.quantity ?? 0)
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- header -->
    <section class="panel relative overflow-hidden p-5 sm:p-6">
      <div class="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-ember-500/10 blur-3xl" />
      <div class="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-4">
          <div class="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-black/35">
            <Backpack class="h-6 w-6 text-ember-300" />
          </div>
          <div>
            <h1 class="heading text-2xl font-semibold">
              Inventory
            </h1>
            <p class="mt-1 text-xs text-parchment-faint">
              {{ formatNumber(inventoryStore.totalItems) }} items · worth
              <span class="text-ember-300">{{ formatNumber(inventoryStore.totalValue) }}</span> gold
            </p>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div class="rounded-xl border border-white/[0.07] bg-black/25 px-4 py-2 text-center">
            <div class="heading text-base font-semibold tabular-nums">
              {{ inventoryStore.inventory.length }}
            </div>
            <div class="stat-label">
              stacks
            </div>
          </div>
          <div class="rounded-xl border border-white/[0.07] bg-black/25 px-4 py-2 text-center">
            <div class="heading text-base font-semibold tabular-nums text-rose-300">
              {{ foodCount }}
            </div>
            <div class="stat-label">
              food
            </div>
          </div>
          <div class="rounded-xl border border-white/[0.07] bg-black/25 px-4 py-2 text-center">
            <div class="heading text-base font-semibold tabular-nums text-moss-300">
              {{ Math.round(equipmentStore.power) }}
            </div>
            <div class="stat-label">
              power
            </div>
          </div>
          <div class="rounded-xl border border-white/[0.07] bg-black/25 px-4 py-2 text-center">
            <div class="heading text-base font-semibold tabular-nums text-ember-300">
              {{ formatNumber(playerStore.gold) }}
            </div>
            <div class="stat-label">
              gold
            </div>
          </div>
        </div>
      </div>
    </section>

    <EquipmentPanel compact />

    <!-- provisioner -->
    <section class="panel p-4 sm:p-5">
      <div class="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 class="heading text-sm font-semibold">
            Trail provisioner
          </h2>
          <p class="mt-0.5 text-[11px] text-parchment-faint">
            Spend gold on meals. Eat them in combat to survive longer.
          </p>
        </div>
        <span class="inline-flex items-center gap-1 text-[10px] font-semibold text-ember-300">
          <Coins class="h-3 w-3" />{{ formatNumber(playerStore.gold) }} gold
        </span>
      </div>
      <div class="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <div
          v-for="entry in merchant"
          :key="entry.item.id"
          class="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-black/20 p-2.5"
        >
          <span class="text-2xl">{{ entry.item.icon }}</span>
          <div class="min-w-0 flex-1">
            <div class="truncate text-xs font-medium text-parchment">
              {{ entry.item.name }}
            </div>
            <div class="mt-0.5 inline-flex items-center gap-1 text-[10px] text-rose-300">
              <Heart class="h-3 w-3" /> +{{ inventoryStore.healValue(entry.item.id) }} HP
            </div>
          </div>
          <button
            class="btn-ghost shrink-0 !px-2.5 !py-1.5 !text-[10px]"
            :class="playerStore.gold < entry.price ? 'opacity-40' : ''"
            :disabled="playerStore.gold < entry.price"
            @click="inventoryStore.buyItem(entry.item.id)"
          >
            <Coins class="h-3 w-3 text-ember-400" />
            {{ entry.price }}
          </button>
        </div>
      </div>
    </section>

    <!-- toolbar -->
    <section class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div class="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        <button
          v-for="entry in filters"
          :key="entry.value"
          class="inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors"
          :class="filter === entry.value
            ? 'border-ember-400/30 bg-ember-400/10 text-ember-300'
            : 'border-white/[0.07] bg-white/[0.02] text-parchment-muted hover:border-white/15 hover:text-parchment'"
          @click="filter = entry.value"
        >
          <span>{{ entry.icon }}</span>
          {{ entry.label }}
          <span class="text-[10px] text-parchment-faint">{{ counts[entry.value] }}</span>
        </button>
      </div>

      <div class="flex items-center gap-2">
        <div class="relative flex-1 lg:w-56">
          <Search class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-parchment-faint" />
          <input
            v-model="search"
            type="search"
            placeholder="Search items…"
            class="w-full rounded-xl border border-white/[0.08] bg-black/25 py-2 pl-9 pr-3 text-xs text-parchment placeholder:text-parchment-faint focus:border-ember-400/40 focus:outline-none focus:ring-1 focus:ring-ember-400/30"
          >
        </div>
        <button
          v-if="lootCount > 0"
          class="btn-ghost shrink-0 !py-2 !text-xs"
          @click="sellAllLoot"
        >
          <Coins class="h-3.5 w-3.5 text-ember-400" />
          Sell loot
        </button>
      </div>
    </section>

    <!-- items -->
    <section
      v-if="filtered.length > 0"
      class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
    >
      <ItemCard
        v-for="item in filtered"
        :key="item.id"
        :item="item"
      />
    </section>

    <section
      v-else
      class="panel flex flex-col items-center justify-center gap-3 px-6 py-16 text-center"
    >
      <div class="text-4xl">
        🧺
      </div>
      <h2 class="heading text-lg font-semibold">
        {{ search ? 'Nothing matches that search' : 'Nothing here yet' }}
      </h2>
      <p class="max-w-sm text-xs leading-relaxed text-parchment-faint">
        {{ search
          ? 'Try a different name or clear the search.'
          : 'Gather some resources, cook a meal, or slay a monster. Your spoils will appear here.' }}
      </p>
      <div class="mt-2 flex gap-2">
        <NuxtLink
          to="/skill/woodcutting"
          class="btn-primary !text-xs"
        >
          <Sparkles class="h-3.5 w-3.5" />
          Start gathering
        </NuxtLink>
        <NuxtLink
          to="/combat"
          class="btn-ghost !text-xs"
        >
          <Heart class="h-3.5 w-3.5" />
          Find a fight
        </NuxtLink>
      </div>
    </section>

    <p class="text-center text-[10px] text-parchment-faint">
      Hover an item to equip gear, eat food, or sell it for gold.
    </p>
  </div>
</template>
