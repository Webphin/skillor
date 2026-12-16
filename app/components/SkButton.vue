<script setup lang="ts">
import type { ButtonProps } from '../../types/ui'
withDefaults(defineProps<ButtonProps>(), { variant: 'primary', size: 'standard', type: 'button' })
</script>
<template>
  <button
    :type="type"
    :class="['sk-button', 'sk-button--' + variant, 'sk-button--' + size]"
    :disabled="disabled||loading"
    :aria-busy="loading || undefined"
    :aria-pressed="pressed"
  >
    <slot />
    <span v-if="loading" class="sk-caption" aria-hidden="true">Loading…</span>
  </button>
</template>
