<script setup lang="ts">
import type { BreadcrumbProps } from '../../types/ui'
defineProps<BreadcrumbProps>()
</script>
<template>
  <nav aria-label="Breadcrumb"><ol class="breadcrumb"><li v-for="(item,index) in items" :key="index"><NuxtLink v-if="item.to && index<items.length-1" :to="item.to">{{item.label}}</NuxtLink><span v-else :aria-current="index===items.length-1?'page':undefined">{{item.label}}</span></li></ol></nav>
</template>
<style scoped>
.breadcrumb { display:flex; align-items:center; flex-wrap:wrap; gap:.25rem .65rem; list-style:none; padding:0; margin-block:.75rem; color:var(--sk-text-muted); font-size:var(--sk-type-secondary); }
.breadcrumb li { display:inline-flex; align-items:center; gap:.65rem; min-width:0; }
.breadcrumb li + li::before { content:''; display:inline-block; width:.36rem; height:.36rem; border-top:1px solid currentColor; border-right:1px solid currentColor; transform:rotate(45deg); flex:none; }
.breadcrumb a { text-decoration:none; color:var(--sk-text-muted); }
.breadcrumb a:hover { color:var(--sk-action); }
</style>
