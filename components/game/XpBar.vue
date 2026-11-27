<script setup lang="ts">
import { computed } from 'vue'
import { clamp } from '~/lib/game'

const props = withDefaults(defineProps<{
  value: number
  color?: 'ember' | 'moss' | 'sky' | 'rose' | 'red' | 'orange' | 'amber' | 'blue' | 'emerald' | 'stone'
  size?: 'xs' | 'sm' | 'md'
  sheen?: boolean
  track?: boolean
}>(), {
  color: 'moss',
  size: 'sm',
  sheen: false,
  track: true,
})

const colors: Record<string, string> = {
  ember: 'from-ember-300 via-ember-400 to-ember-600',
  moss: 'from-moss-300 via-moss-400 to-moss-600',
  sky: 'from-sky-300 via-sky-400 to-sky-600',
  rose: 'from-rose-300 via-rose-400 to-rose-600',
  red: 'from-red-400 via-red-500 to-red-700',
  orange: 'from-orange-300 via-orange-400 to-orange-600',
  amber: 'from-amber-300 via-amber-400 to-amber-600',
  blue: 'from-blue-300 via-blue-400 to-blue-600',
  emerald: 'from-emerald-300 via-emerald-400 to-emerald-600',
  stone: 'from-stone-300 via-stone-400 to-stone-600',
}

const sizes: Record<string, string> = {
  xs: 'h-1',
  sm: 'h-2',
  md: 'h-3',
}

const width = computed(() => `${clamp(Number(props.value) || 0, 0, 100)}%`)
const fill = computed(() => colors[props.color] ?? colors.moss)
const height = computed(() => sizes[props.size] ?? sizes.sm)
</script>

<template>
  <div
    class="relative w-full overflow-hidden rounded-full"
    :class="[height, track ? 'bg-black/55 ring-1 ring-inset ring-white/[0.06]' : '']"
  >
    <div
      class="h-full rounded-full bg-gradient-to-r transition-[width] duration-300 ease-out"
      :class="[fill, sheen ? 'progress-sheen' : '']"
      :style="{ width }"
    />
  </div>
</template>
