<script setup lang="ts">
import { computed } from 'vue'
import { useCombatStore } from '~/composable/useCombat'
import { usePlayerStore } from '~/composable/usePlayer'

const combatStore = useCombatStore()
const playerStore = usePlayerStore()

const toneClasses: Record<string, string> = {
  ember: 'border-ember-400/25 bg-ember-400/10 text-ember-300',
  sky: 'border-sky-400/25 bg-sky-400/10 text-sky-300',
  moss: 'border-moss-400/25 bg-moss-400/10 text-moss-300',
}

const activeClasses: Record<string, string> = {
  ember: 'border-ember-400/60 shadow-ember',
  sky: 'border-sky-400/60 shadow-sky-500/20',
  moss: 'border-moss-400/60 shadow-moss',
}

function cooldownProgress(id: string, cooldown: number): number {
  const remaining = combatStore.cooldowns[id as 'heavy' | 'guard' | 'wind'] ?? 0
  if (remaining <= 0) return 100
  return Math.max(0, 100 - (remaining / cooldown) * 100)
}

function isArmed(id: string): boolean {
  return (id === 'heavy' && combatStore.heavyReady) || (id === 'guard' && combatStore.guardActive)
}

const disabled = computed(() => !combatStore.isActive)
const atFullHealth = computed(() => playerStore.currentHealth >= playerStore.maxHealth)

function isDisabled(id: string): boolean {
  if (disabled.value) return true
  if (combatStore.cooldowns[id as 'heavy' | 'guard' | 'wind'] > 0) return true
  if (id === 'heavy' && combatStore.heavyReady) return true
  if (id === 'guard' && combatStore.guardActive) return true
  if (id === 'wind' && atFullHealth.value) return true
  return false
}

function stateLabel(id: string): string {
  if (id === 'heavy' && combatStore.heavyReady) return 'armed'
  if (id === 'guard' && combatStore.guardActive) return 'active'
  if (id === 'wind' && atFullHealth.value) return 'full'
  return combatStore.isActive ? 'ready' : 'idle'
}
</script>

<template>
  <div>
    <div class="mb-1.5 flex items-center justify-between">
      <span class="stat-label">Abilities</span>
      <span class="text-[9px] text-parchment-faint">tap to use</span>
    </div>
    <div class="grid grid-cols-3 gap-1.5">
      <button
        v-for="ability in combatStore.abilities"
        :key="ability.id"
        class="relative overflow-hidden rounded-xl border px-1.5 py-2 text-center transition-all disabled:opacity-60"
        :class="[
          toneClasses[ability.tone],
          isArmed(ability.id) ? activeClasses[ability.tone] : '',
          combatStore.cooldowns[ability.id] > 0 ? 'grayscale-[0.4]' : 'hover:brightness-110',
        ]"
        :disabled="isDisabled(ability.id)"
        :title="ability.description"
        @click="combatStore.useAbility(ability.id)"
      >
        <span class="block text-base leading-none">{{ ability.icon }}</span>
        <span class="mt-1 block truncate text-[9px] font-semibold">{{ ability.label }}</span>
        <span
          v-if="combatStore.cooldowns[ability.id] > 0"
          class="mt-0.5 block text-[9px] tabular-nums opacity-80"
        >
          {{ Math.ceil(combatStore.cooldowns[ability.id] / 1000) }}s
        </span>
        <span
          v-else
          class="mt-0.5 block text-[9px] opacity-60"
        >{{ stateLabel(ability.id) }}</span>
        <span class="absolute inset-x-0 bottom-0 h-0.5 bg-black/30">
          <span
            class="block h-full bg-current transition-[width] duration-150"
            :style="{ width: `${cooldownProgress(ability.id, ability.cooldown)}%` }"
          />
        </span>
      </button>
    </div>
  </div>
</template>
