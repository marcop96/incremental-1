<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight, Clock, Lock, Sparkles } from 'lucide-vue-next'
import { formatNumber, getItemById } from '~/lib/game'
import { useCampStore } from '~/composable/useCamp'
import { useInventoryStore } from '~/composable/useInventory'
import { useSkillStore } from '~/composable/useSkills'
import type { Resource } from '~/types'
import XpBar from '~/components/game/XpBar.vue'

const props = defineProps<{
  resource: Resource
  progress?: number
  active?: boolean
}>()

const emit = defineEmits<{ select: [resource: Resource] }>()

const skillStore = useSkillStore()
const inventoryStore = useInventoryStore()
const campStore = useCampStore()

const outputItem = computed(() => getItemById(props.resource.outputItemId))
const inputItem = computed(() => (props.resource.inputItemId ? getItemById(props.resource.inputItemId) : null))
const skill = computed(() => skillStore.byName(props.resource.skillName))
const level = computed(() => skill.value?.level ?? 1)
const locked = computed(() => level.value < props.resource.requiredLevel)
const missingInput = computed(() =>
  Boolean(props.resource.inputItemId) && inventoryStore.quantityOf(props.resource.inputItemId!) < 1,
)
const ownedOutput = computed(() => inventoryStore.quantityOf(props.resource.outputItemId))
const effectiveTime = computed(() => props.resource.timeToGather / campStore.bonuses.gatherSpeed)
const perHour = computed(() => Math.round(3600 / Math.max(0.1, effectiveTime.value)))

const tints: Record<string, string> = {
  woodcutting: 'ring-emerald-400/20',
  fishing: 'ring-sky-400/20',
  mining: 'ring-amber-400/20',
  firemaking: 'ring-orange-400/20',
  cooking: 'ring-rose-400/20',
}

const iconRing = computed(() => tints[props.resource.skillName] ?? 'ring-white/10')

const surfaces: Record<string, string> = {
  woodcutting: 'from-emerald-500/[0.06]',
  fishing: 'from-sky-500/[0.06]',
  mining: 'from-amber-500/[0.06]',
  firemaking: 'from-orange-500/[0.06]',
  cooking: 'from-rose-500/[0.06]',
}

const surface = computed(() =>
  props.active ? 'from-ember-400/[0.1]' : (surfaces[props.resource.skillName] ?? 'from-white/[0.02]'),
)
</script>

<template>
  <button
    type="button"
    :disabled="locked"
    class="group panel relative flex min-h-[172px] w-full flex-col gap-3 overflow-hidden bg-gradient-to-br p-4 text-left transition-all duration-300 disabled:cursor-not-allowed"
    :class="[
      surface,
      active
        ? 'border-ember-400/50 bg-ember-400/[0.07] shadow-ember'
        : 'hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.06]',
    ]"
    @click="emit('select', resource)"
  >
    <!-- header -->
    <div class="flex items-start gap-3">
      <div
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-black/40 text-2xl ring-1 transition-transform duration-300 group-hover:scale-105"
        :class="[iconRing, locked ? 'opacity-40 grayscale' : '']"
      >
        {{ outputItem?.icon ?? '❔' }}
      </div>

      <div class="min-w-0 flex-1">
        <h3
          class="heading truncate text-sm font-semibold"
          :class="locked ? 'text-parchment-muted' : ''"
        >
          {{ resource.name }}
        </h3>
        <div class="mt-1 flex flex-wrap items-center gap-1.5">
          <span class="chip !px-2 !py-0.5 !text-[10px]">Lv {{ resource.requiredLevel }}</span>
          <span class="chip !px-2 !py-0.5 !text-[10px]">
            <Clock class="h-3 w-3" />
            {{ effectiveTime.toFixed(1) }}s
          </span>
          <span class="chip !px-2 !py-0.5 !text-[10px] text-ember-300">
            <Sparkles class="h-3 w-3" />
            {{ formatNumber(resource.experienceGiven) }} xp
          </span>
        </div>
      </div>

      <span
        v-if="active"
        class="mt-1 flex h-2 w-2 shrink-0"
      >
        <span class="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-ember-400 opacity-70" />
        <span class="relative inline-flex h-2 w-2 rounded-full bg-ember-400" />
      </span>
    </div>

    <template v-if="!locked">
      <!-- input -> output -->
      <div class="flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/20 px-2.5 py-1.5 text-[11px]">
        <div class="flex items-center gap-1.5 text-parchment-muted">
          <template v-if="inputItem">
            <span class="text-base leading-none">{{ inputItem.icon }}</span>
            <span class="truncate">{{ inputItem.name }}</span>
            <span class="text-parchment-faint">→</span>
          </template>
          <span
            v-else
            class="text-parchment-faint"
          >Gather</span>
          <span class="text-base leading-none">{{ outputItem?.icon }}</span>
          <span class="truncate text-parchment">{{ outputItem?.name }}</span>
        </div>
        <span class="shrink-0 text-parchment-faint">{{ formatNumber(perHour) }}/hr</span>
      </div>

      <!-- active progress -->
      <div
        v-if="active"
        class="space-y-1"
      >
        <XpBar
          :value="progress ?? 0"
          color="ember"
          size="sm"
          sheen
        />
        <div class="flex justify-between text-[10px] text-ember-300/80">
          <span>Gathering…</span>
          <span>{{ Math.round(progress ?? 0) }}%</span>
        </div>
      </div>
      <div
        v-else
        class="mt-auto flex items-center justify-between text-[10px] text-parchment-faint"
      >
        <span>Owned: {{ formatNumber(ownedOutput) }}</span>
        <span class="inline-flex items-center gap-1 text-parchment-muted transition-colors group-hover:text-ember-300">
          Click to gather
          <ArrowRight class="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>

      <!-- missing input warning -->
      <div
        v-if="missingInput"
        class="text-[10px] font-medium text-amber-300/90"
      >
        Needs {{ inputItem?.name }} in your bag.
      </div>
    </template>

    <div
      v-else
      class="flex flex-1 flex-col items-center justify-center gap-1 py-1 text-center"
    >
      <Lock class="h-4 w-4 text-parchment-faint" />
      <span class="text-xs font-semibold text-parchment-muted">Unlocks at level {{ resource.requiredLevel }}</span>
      <span class="text-[10px] text-parchment-faint">{{ resource.requiredLevel - level }} more levels</span>
    </div>
  </button>
</template>
