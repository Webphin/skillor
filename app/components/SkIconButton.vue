<script setup lang="ts">
type IconName = 'search' | 'menu' | 'close' | 'arrow' | 'download' | 'play' | 'expand'
defineProps<{ name: IconName; label: string; pressed?: boolean }>()
</script>
<template>
  <SkButton variant="neutral" class="sk-icon-button" :aria-label="label" :pressed="pressed">
    <SkillorIcon :name="name" :size="24" />
  </SkButton>
</template>
<style scoped>
.sk-icon-button { min-inline-size: var(--sk-control-standard); padding: var(--sk-space-2); }
</style>
