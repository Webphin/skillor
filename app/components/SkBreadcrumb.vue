<script setup lang="ts">
import type { BreadcrumbProps } from '../../types/ui'
defineProps<BreadcrumbProps>()
</script>
<template>
  <nav aria-label="Breadcrumb"><ol class="breadcrumb"><li v-for="(item,index) in items" :key="index"><NuxtLink v-if="item.to && index<items.length-1" :to="item.to">{{item.label}}</NuxtLink><span v-else :aria-current="index===items.length-1?'page':undefined">{{item.label}}</span></li></ol></nav>
</template>
<style scoped>
.breadcrumb { display:flex; flex-wrap:wrap; gap:var(--sk-space-2); list-style:none; padding:0; color:var(--sk-text-muted); font-size:var(--sk-type-secondary); }
.breadcrumb li + li::before { content:'/'; margin-inline-end:var(--sk-space-2); }
</style>
