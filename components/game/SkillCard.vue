<script setup lang="ts">
import { computed } from 'vue'
import { levelProgress, xpForLevel, xpToNextLevel, formatNumber } from '~/lib/game'
import { useGatherStore } from '~/composable/useGather'
import type { Skill } from '~/types'
import XpBar from '~/components/game/XpBar.vue'

const props = defineProps<{ skill: Skill }>()

const gatherStore = useGatherStore()

const progress = computed(() => levelProgress(props.skill))
const toNext = computed(() => xpToNextLevel(props.skill))
const isMaxed = computed(() => props.skill.level >= 99)
const isActive = computed(() =>
  gatherStore.isGathering && gatherStore.activeResource?.skillName === props.skill.name,
)

const tints: Record<string, { glow: string, ring: string, text: string }> = {
  woodcutting: { glow: 'from-emerald-400/25', ring: 'ring-emerald-400/25', text: 'text-emerald-300' },
  fishing: { glow: 'from-sky-400/25', ring: 'ring-sky-400/25', text: 'text-sky-300' },
  mining: { glow: 'from-amber-400/25', ring: 'ring-amber-400/25', text: 'text-amber-300' },
  firemaking: { glow: 'from-orange-400/25', ring: 'ring-orange-400/25', text: 'text-orange-300' },
  cooking: { glow: 'from-rose-400/25', ring: 'ring-rose-400/25', text: 'text-rose-300' },
  attack: { glow: 'from-red-400/25', ring: 'ring-red-400/25', text: 'text-red-300' },
  strength: { glow: 'from-orange-400/25', ring: 'ring-orange-400/25', text: 'text-orange-300' },
  defense: { glow: 'from-blue-400/25', ring: 'ring-blue-400/25', text: 'text-blue-300' },
  hitpoints: { glow: 'from-rose-400/25', ring: 'ring-rose-400/25', text: 'text-rose-300' },
}

const tint = computed(() => tints[props.skill.name] ?? tints.woodcutting)

const barColor = computed(() => {
  const map: Record<string, 'emerald' | 'sky' | 'amber' | 'orange' | 'rose' | 'red' | 'blue'> = {
    woodcutting: 'emerald',
    fishing: 'sky',
    mining: 'amber',
    firemaking: 'orange',
    cooking: 'rose',
    attack: 'red',
    strength: 'orange',
    defense: 'blue',
    hitpoints: 'rose',
  }
  return map[props.skill.name] ?? 'moss'
})

const xpAtLevel = computed(() => xpForLevel(props.skill.level))
</script>

<template>
  <NuxtLink
    :to="`/skill/${skill.name}`"
    class="group panel relative flex flex-col gap-4 overflow-hidden p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.055]"
  >
    <div
      class="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br to-transparent opacity-70 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
      :class="tint.glow"
    />

    <div class="relative flex items-start gap-3">
      <div
        class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black/35 text-2xl ring-1 transition-transform duration-300 group-hover:scale-105"
        :class="tint.ring"
      >
        {{ skill.icon }}
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <h3 class="heading truncate text-sm font-semibold">
            {{ skill.name }}
          </h3>
          <span
            v-if="isActive"
            class="inline-block h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-ember-400 shadow-[0_0_8px_rgba(230,178,118,0.9)]"
          />
        </div>
        <p class="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-parchment-faint">
          {{ skill.description }}
        </p>
      </div>
      <span
        class="shrink-0 rounded-md border border-white/10 bg-black/30 px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
        :class="tint.text"
      >
        Lv {{ skill.level }}
      </span>
    </div>

    <div class="relative mt-auto space-y-1.5">
      <XpBar
        :value="progress"
        :color="barColor"
        size="xs"
      />
      <div class="flex items-center justify-between text-[10px] text-parchment-faint">
        <span>{{ isMaxed ? 'Maxed' : `${formatNumber(skill.xp - xpAtLevel)} XP this level` }}</span>
        <span v-if="!isMaxed">{{ formatNumber(toNext) }} to {{ skill.level + 1 }}</span>
      </div>
    </div>
  </NuxtLink>
</template>
