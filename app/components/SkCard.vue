<script setup lang="ts">
withDefaults(defineProps<{ highlight?: boolean; compact?: boolean }>(), { highlight: false, compact: false })
</script>
<template>
  <article :class="['sk-card', { 'sk-card--highlight': highlight, 'sk-compact': compact }]">
    <slot />
  </article>
</template>
