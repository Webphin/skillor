<script setup lang="ts">
import type { IconButtonProps } from '../../types/ui'
defineProps<IconButtonProps>()
</script>
<template>
  <SkButton variant="neutral" class="sk-icon-button" :aria-label="label" :pressed="pressed">
    <SkillorIcon :name="name" :size="24" />
  </SkButton>
</template>
<style scoped>
.sk-icon-button { min-inline-size: var(--sk-control-standard); padding: var(--sk-space-2); }
</style>
