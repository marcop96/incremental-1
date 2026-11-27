<script setup lang="ts">
import { computed } from 'vue'
import { Heart, Coins } from 'lucide-vue-next'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '~/components/ui/hover-card'
import { RARITY_STYLES, formatNumber, rarityOf } from '~/lib/game'
import { useInventoryStore } from '~/composable/useInventory'
import type { Item } from '~/types'

const props = defineProps<{ item: Item }>()

const inventoryStore = useInventoryStore()
const rarity = computed(() => RARITY_STYLES[rarityOf(props.item)])
const quantity = computed(() => props.item.quantity ?? 0)
const canEat = computed(() => (props.item.heal ?? 0) > 0)

function eat() {
  inventoryStore.useItem(props.item.id)
}

function sellOne() {
  inventoryStore.sellItem(props.item.id, 1)
}

const gradients: Record<string, string> = {
  common: 'from-white/[0.04] to-black/10',
  uncommon: 'from-emerald-500/10 to-black/10',
  rare: 'from-sky-500/10 to-black/10',
  epic: 'from-amber-500/20 to-black/10',
}
</script>

<template>
  <HoverCard
    :open-delay="120"
    :close-delay="80"
  >
    <HoverCardTrigger as-child>
      <div
        tabindex="0"
        role="button"
        :aria-label="item.name"
        class="group relative flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border bg-gradient-to-b p-2 text-center transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember-400/50"
        :class="[rarity.border, gradients[rarityOf(item)], rarity.glow]"
      >
        <div class="pointer-events-none absolute inset-0 rounded-xl bg-[radial-gradient(circle_at_50%_30%,rgba(255,255,255,0.06),transparent_60%)]" />

        <span class="relative text-4xl drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)] transition-transform duration-300 group-hover:scale-110">
          {{ item.icon }}
        </span>
        <span class="relative line-clamp-2 text-[11px] font-medium leading-tight text-parchment-muted">
          {{ item.name }}
        </span>

        <span
          class="absolute right-1.5 top-1.5 rounded-md border border-white/10 bg-ink-950/80 px-1.5 py-0.5 text-[10px] font-bold text-parchment"
        >
          {{ formatNumber(quantity) }}
        </span>

        <span
          v-if="canEat"
          class="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-md border border-rose-400/30 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300"
        >
          <Heart class="h-2.5 w-2.5" />
          {{ item.heal }}
        </span>
      </div>
    </HoverCardTrigger>

    <HoverCardContent
      side="top"
      class="w-72 border-white/10 bg-ink-850/95 p-4 text-parchment shadow-2xl backdrop-blur-md"
    >
      <div class="flex items-start gap-3">
        <div
          class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-black/40 text-2xl ring-1"
          :class="rarity.border"
        >
          {{ item.icon }}
        </div>
        <div class="min-w-0">
          <h3
            class="heading text-sm font-semibold"
            :class="rarity.text"
          >
            {{ item.name }}
          </h3>
          <p class="mt-1 text-[11px] leading-relaxed text-parchment-muted">
            {{ item.description }}
          </p>
        </div>
      </div>

      <div class="my-3 divider" />

      <div class="grid grid-cols-3 gap-2 text-center text-[10px]">
        <div class="rounded-lg bg-black/25 py-1.5">
          <div class="stat-label">
            Owned
          </div>
          <div class="mt-0.5 font-semibold text-parchment">
            {{ formatNumber(quantity) }}
          </div>
        </div>
        <div class="rounded-lg bg-black/25 py-1.5">
          <div class="stat-label">
            Value
          </div>
          <div class="mt-0.5 inline-flex items-center gap-0.5 font-semibold text-ember-300">
            <Coins class="h-3 w-3" />{{ formatNumber(item.value) }}
          </div>
        </div>
        <div class="rounded-lg bg-black/25 py-1.5">
          <div class="stat-label">
            Rarity
          </div>
          <div
            class="mt-0.5 font-semibold"
            :class="rarity.text"
          >
            {{ rarity.label }}
          </div>
        </div>
      </div>

      <div class="mt-3 flex gap-2">
        <button
          v-if="canEat"
          class="btn-ghost flex-1 !py-1.5 !text-xs"
          @click="eat"
        >
          <Heart class="h-3.5 w-3.5" />
          Eat ({{ item.heal }})
        </button>
        <button
          class="btn-ghost flex-1 !py-1.5 !text-xs"
          :disabled="quantity <= 0"
          @click="sellOne"
        >
          <Coins class="h-3.5 w-3.5" />
          Sell 1
        </button>
      </div>
    </HoverCardContent>
  </HoverCard>
</template>
