<script setup lang="ts">
withDefaults(defineProps<{ width?: 'standard' | 'full' | 'focused' | 'reading' | 'classroom' | 'dialog' }>(), { width: 'standard' })
</script>
<template>
  <div :class="['sk-container', 'sk-container--' + width]"><slot /></div>
</template>
