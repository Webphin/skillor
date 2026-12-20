<script setup lang="ts">
import type { SectionProps } from '../../types/ui'
defineProps<SectionProps>()
</script>
<template>
  <section class="sk-section" :aria-labelledby="headingId">
    <div class="sk-section-heading">
      <slot name="before-heading" />
      <component :is="headingLevel || 'h2'" :id="headingId" tabindex="-1">{{ title }}</component>
      <p v-if="description" class="sk-secondary">{{ description }}</p>
    </div>
    <slot />
  </section>
</template>
<style scoped>
.sk-section-heading { margin-block-end: var(--sk-space-6); }
.sk-section-heading :is(h1,h2) { margin: 0; }
.sk-section-heading p { margin-block: var(--sk-space-2) 0; max-inline-size: 65ch; }
</style>
