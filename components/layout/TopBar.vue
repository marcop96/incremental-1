<script setup lang="ts">
import { computed } from 'vue'
import { Coins, Heart, Menu, Sparkles } from 'lucide-vue-next'
import { SKILL_META, formatNumber } from '~/lib/game'
import { usePlayerStore } from '~/composable/usePlayer'
import { useSkillStore } from '~/composable/useSkills'

const emit = defineEmits<{ toggle: [] }>()

const route = useRoute()
const skillStore = useSkillStore()
const playerStore = usePlayerStore()

const activeSkill = computed(() => {
  if (!route.path.startsWith('/skill/')) return null
  const name = route.path.split('/')[2] ?? ''
  return skillStore.byName(name)
})

const meta = computed(() => (activeSkill.value ? SKILL_META[activeSkill.value.name] : null))

const title = computed(() => {
  if (route.path === '/') return 'Overview'
  if (route.path.startsWith('/combat')) return 'Combat'
  if (route.path.startsWith('/inventory')) return 'Inventory'
  if (route.path.startsWith('/bounties')) return 'Bounties'
  if (route.path.startsWith('/camp')) return 'Camp'
  if (activeSkill.value) return `${activeSkill.value.name.charAt(0).toUpperCase()}${activeSkill.value.name.slice(1)}`
  return 'Emberfall'
})

const subtitle = computed(() => {
  if (route.path === '/') return 'Your journey so far'
  if (route.path.startsWith('/combat')) return 'Test your steel against the wilds'
  if (route.path.startsWith('/inventory')) return 'Everything you carry'
  if (route.path.startsWith('/bounties')) return 'Small goals, real rewards'
  if (route.path.startsWith('/camp')) return 'Permanent upgrades for the road ahead'
  return meta.value?.description ?? ''
})
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-white/[0.07] bg-ink-950/80 backdrop-blur-xl">
    <div class="flex h-16 items-center gap-3 px-4 sm:px-6">
      <button
        class="rounded-lg border border-white/10 p-2 text-parchment-muted transition-colors hover:bg-white/5 hover:text-parchment lg:hidden"
        aria-label="Open menu"
        @click="emit('toggle')"
      >
        <Menu class="h-4 w-4" />
      </button>

      <div class="min-w-0 flex-1">
        <div class="flex items-baseline gap-2">
          <h1 class="heading truncate text-lg font-semibold sm:text-xl">
            {{ title }}
          </h1>
          <span
            v-if="activeSkill"
            class="hidden rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-semibold text-parchment-muted sm:inline"
          >
            Lv {{ activeSkill.level }}
          </span>
        </div>
        <p class="hidden truncate text-[11px] text-parchment-faint sm:block">
          {{ subtitle }}
        </p>
      </div>

      <div class="flex items-center gap-2">
        <div class="chip !py-1.5">
          <Heart class="h-3.5 w-3.5 text-rose-400" />
          <span class="tabular-nums">{{ playerStore.currentHealth }}</span>
          <span class="hidden text-parchment-faint sm:inline">/ {{ playerStore.maxHealth }}</span>
        </div>
        <div class="chip !py-1.5">
          <Coins class="h-3.5 w-3.5 text-ember-400" />
          <span class="tabular-nums font-semibold text-ember-300">{{ formatNumber(playerStore.gold) }}</span>
        </div>
        <div class="chip hidden !py-1.5 md:flex">
          <Sparkles class="h-3.5 w-3.5 text-moss-400" />
          <span class="tabular-nums">{{ formatNumber(skillStore.totalLevel) }}</span>
        </div>
      </div>
    </div>
    <div class="h-px bg-gradient-to-r from-transparent via-ember-500/20 to-transparent" />
  </header>
</template>
