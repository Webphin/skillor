<script setup lang="ts">
import type { CardProps } from '../../types/ui'
withDefaults(defineProps<CardProps>(), { highlight: false, compact: false })
</script>
<template>
  <article :class="['sk-card', { 'sk-card--highlight': highlight, 'sk-compact': compact }]">
    <slot />
  </article>
</template>
