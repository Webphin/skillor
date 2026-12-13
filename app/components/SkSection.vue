<script setup lang="ts">
defineProps<{ headingId: string; title: string; description?: string; headingLevel?: 'h1' | 'h2' }>()
</script>
<template>
  <section class="sk-section" :aria-labelledby="headingId">
    <div class="sk-section-heading">
      <component :is="headingLevel || 'h2'" :id="headingId">{{ title }}</component>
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
