<script setup lang="ts">
import type { ContainerProps } from '../../types/ui'
withDefaults(defineProps<ContainerProps>(), { width: 'standard' })
</script>
<template>
  <div :class="['sk-container', 'sk-container--' + width]"><slot /></div>
</template>
