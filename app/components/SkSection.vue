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
.sk-section-heading { margin-block-end: clamp(1.5rem,3vw,2.7rem); }
.sk-section-heading :is(h1,h2) { margin: 0; }
.sk-section-heading p { margin-block: .9rem 0; max-inline-size: 65ch; font-size: 1.08rem; line-height: 1.7; }
</style>
