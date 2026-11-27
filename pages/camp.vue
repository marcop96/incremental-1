<script setup lang="ts">
import { computed } from 'vue'
import { Coins, Flame, Tent } from 'lucide-vue-next'
import { CAMP_UPGRADES, useCampStore } from '~/composable/useCamp'
import { usePlayerStore } from '~/composable/usePlayer'
import { formatNumber } from '~/lib/game'
import AmbientScene from '~/components/game/AmbientScene.vue'
import EquipmentPanel from '~/components/game/EquipmentPanel.vue'

const campStore = useCampStore()
const playerStore = usePlayerStore()

const categories = [
  {
    id: 'gathering',
    label: 'Gathering',
    icon: '⛏️',
    description: 'Sharper tools, luckier finds, and a watch that keeps working while you sleep.',
  },
  {
    id: 'combat',
    label: 'Combat',
    icon: '⚔️',
    description: 'Training, armor, and technique. Hit harder and get hit less.',
  },
  {
    id: 'survival',
    label: 'Survival',
    icon: '🔥',
    description: 'A hardier body, richer spoils, and a fire that mends you between fights.',
  },
]

const summary = computed(() => [
  { label: 'Gather speed', value: `+${Math.round((campStore.bonuses.gatherSpeed - 1) * 100)}%`, tone: 'text-emerald-300' },
  { label: 'Double drop', value: `+${Math.round(campStore.bonuses.doubleDrop * 100)}%`, tone: 'text-moss-300' },
  { label: 'Max health', value: `+${campStore.bonuses.maxHealth}`, tone: 'text-rose-300' },
  { label: 'Crit chance', value: `+${Math.round(campStore.bonuses.crit * 100)}%`, tone: 'text-amber-300' },
  { label: 'Gold find', value: `+${Math.round((campStore.bonuses.goldMultiplier - 1) * 100)}%`, tone: 'text-ember-300' },
  { label: 'Regen / 5s', value: `+${campStore.bonuses.regen}`, tone: 'text-sky-300' },
])

function upgradesFor(category: string) {
  return CAMP_UPGRADES.filter(def => def.category === category)
}

function costOf(id: typeof CAMP_UPGRADES[number]['id']) {
  return campStore.costOf(id)
}

function levelOf(id: typeof CAMP_UPGRADES[number]['id']) {
  return campStore.levelOf(id)
}
</script>

<template>
  <div class="space-y-6">
    <!-- banner -->
    <section class="panel relative overflow-hidden">
      <AmbientScene
        uid="camp"
        class="absolute inset-0 h-full w-full scale-105 opacity-80"
      />
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/20" />
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-transparent" />

      <div class="relative grid min-h-[280px] gap-6 p-6 sm:p-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div>
          <div class="flex items-center gap-2 text-ember-400/90">
            <Tent class="h-4 w-4" />
            <p class="text-[10px] font-semibold uppercase tracking-[0.32em]">
              Base camp
            </p>
          </div>
          <h1 class="heading mt-3 text-3xl leading-tight text-glow sm:text-4xl">
            Build a life worth defending.
          </h1>
          <p class="mt-3 max-w-xl text-sm leading-relaxed text-parchment-muted">
            Spend the gold you earn on permanent improvements. Every upgrade is a small promise
            that tomorrow will be a little easier than today.
          </p>
          <div class="mt-5 flex flex-wrap items-center gap-2">
            <span class="chip !py-1.5">
              <Coins class="h-3.5 w-3.5 text-ember-400" />
              <span class="font-semibold text-ember-300">{{ formatNumber(playerStore.gold) }}</span> gold
            </span>
            <span class="chip !py-1.5">
              <Flame class="h-3.5 w-3.5 text-amber-400" />
              {{ campStore.totalLevels }} upgrades built
            </span>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <div
            v-for="entry in summary"
            :key="entry.label"
            class="rounded-xl border border-white/10 bg-ink-950/65 p-2.5 text-center backdrop-blur-md"
          >
            <div
              class="text-sm font-semibold tabular-nums"
              :class="entry.tone"
            >
              {{ entry.value }}
            </div>
            <div class="stat-label mt-0.5">
              {{ entry.label }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- upgrade groups -->
    <section
      v-for="category in categories"
      :key="category.id"
      class="space-y-3"
    >
      <div class="flex items-end justify-between gap-3">
        <div>
          <h2 class="heading flex items-center gap-2 text-lg font-semibold">
            <span>{{ category.icon }}</span>{{ category.label }}
          </h2>
          <p class="mt-1 max-w-2xl text-[11px] text-parchment-faint">
            {{ category.description }}
          </p>
        </div>
      </div>

      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <article
          v-for="def in upgradesFor(category.id)"
          :key="def.id"
          class="panel flex flex-col gap-3 p-4 transition-colors hover:border-white/15"
          :class="levelOf(def.id) > 0 ? 'bg-white/[0.045]' : ''"
        >
          <div class="flex items-start gap-3">
            <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-black/30 text-2xl">
              {{ def.icon }}
            </div>
            <div class="min-w-0 flex-1">
              <h3 class="heading text-sm font-semibold">
                {{ def.name }}
              </h3>
              <p class="mt-1 text-[11px] leading-relaxed text-parchment-faint">
                {{ def.description }}
              </p>
            </div>
            <span class="chip !px-2 !py-0.5 !text-[10px]">{{ levelOf(def.id) }}/{{ def.maxLevel }}</span>
          </div>

          <div class="space-y-1 rounded-lg border border-white/[0.05] bg-black/20 px-2.5 py-2 text-[10px]">
            <div class="flex items-center justify-between gap-2">
              <span class="text-parchment-faint">Current</span>
              <span class="text-moss-300">{{ def.effect(levelOf(def.id)) }}</span>
            </div>
            <div
              v-if="!campStore.isMaxed(def.id)"
              class="flex items-center justify-between gap-2"
            >
              <span class="text-parchment-faint">Next</span>
              <span class="text-ember-300">{{ def.effect(levelOf(def.id) + 1) }}</span>
            </div>
          </div>

          <div class="flex gap-0.5">
            <span
              v-for="pip in def.maxLevel"
              :key="pip"
              class="h-1 flex-1 rounded-full"
              :class="pip <= levelOf(def.id) ? 'bg-gradient-to-r from-moss-400 to-moss-600' : 'bg-white/[0.07]'"
            />
          </div>

          <div class="mt-auto flex items-center justify-between gap-2 pt-1">
            <span
              v-if="!campStore.isMaxed(def.id)"
              class="inline-flex items-center gap-1 text-[11px] font-semibold text-ember-300"
            >
              <Coins class="h-3 w-3" />{{ formatNumber(costOf(def.id)) }}
            </span>
            <span
              v-else
              class="text-[11px] font-semibold text-amber-300"
            >Fully built</span>

            <button
              v-if="!campStore.isMaxed(def.id)"
              class="btn-primary !px-3 !py-1.5 !text-[10px]"
              :disabled="playerStore.gold < costOf(def.id)"
              @click="campStore.buy(def.id)"
            >
              Upgrade
            </button>
          </div>
        </article>
      </div>
    </section>

    <EquipmentPanel />
  </div>
</template>
