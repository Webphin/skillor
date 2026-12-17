<script setup lang="ts">
import {sections} from '~~/shared/site/navigation'
const {data,status,error,refresh}=await useFetch('/api/v1/discovery',{query:{page:1}})
const config=useRuntimeConfig()
const examples=computed(()=>data.value?.status==='ready'?data.value.items.slice(0,6):[])
</script>
<template>
  <SkContainer><SkSection title="Discover Skillor" heading-id="discover-skillor" description="Choose a learning destination or explore available content.">
    <nav class="discovery-grid" aria-label="Learning destinations"><SkCard v-for="s in sections" :key="s.key"><h3><NuxtLink :to="s.path">{{s.label}}</NuxtLink></h3><p>{{s.description}}</p></SkCard></nav>
    <p v-if="config.public.reviewAuth||config.public.reviewPublicOnly" class="sk-caption">Development reference content</p>
    <p v-if="status==='pending'" role="status">Loading available content…</p>
    <p v-else-if="error" role="alert">Content could not be loaded. <SkButton @click="refresh()">Retry</SkButton></p>
    <div v-else-if="examples.length"><h3>Explore available content</h3><ul><li v-for="item in examples" :key="item.url"><NuxtLink :to="item.url">{{item.title}}</NuxtLink></li></ul></div>
    <p v-else-if="data?.status==='unavailable'" role="status">Published content discovery is not connected in this environment. You can still browse the learning destinations above.</p>
    <p v-else-if="data?.status==='ready'">No published content is available in this selection yet.</p>
    <p v-else role="status">Content discovery is temporarily unavailable.</p>
    <NuxtLink to="/search">Search all content</NuxtLink>
  </SkSection></SkContainer>
</template>
<style scoped>.discovery-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:var(--sk-space-4)}.discovery-grid h3{margin-block-start:0}.discovery-grid p{margin-block-end:0}</style>
