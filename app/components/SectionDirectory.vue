<script setup lang="ts">
import { sections, boundedQuery, type SectionKey } from '~~/shared/site/navigation'
import { normalizeSearch } from '~~/shared/site/discovery'
const props = defineProps<{ section: SectionKey }>()
const route = useRoute()
const data = computed(() => sections.find(item => item.key === props.section)!)
const query = ref(normalizeSearch(route.query,props.section).q)
watch(() => route.query.q, () => { query.value = normalizeSearch(route.query,props.section).q })
const request = computed(() => ({...normalizeSearch(route.query,props.section),scope:props.section}))
const { data:results, status, error, refresh } = await useFetch('/api/v1/discovery',{query:request})
useHead(() => ({ title: data.value.title + ' | Skillor' }))
async function search() { await navigateTo({path:data.value.path,query:boundedQuery(query.value)?{q:boundedQuery(query.value)}:{}}) }
async function reset() { query.value=''; await navigateTo(data.value.path) }
</script>
<template>
  <SkContainer>
    <SkSection heading-level="h1" heading-id="directory-title" :title="data.title" :description="data.description">
      <form class="directory-search sk-field" role="search" @submit.prevent="search">
        <label for="section-query">Search {{ data.label }}</label>
        <div class="query-controls"><input id="section-query" v-model="query" type="search" maxlength="120" :placeholder="'Search ' + data.label.toLowerCase()"/><SkButton type="submit">Search</SkButton><SkButton variant="neutral" @click="reset">Clear</SkButton></div>
      </form>
      <SkCard class="catalogue-status">
        <h2 v-if="status==='pending'">Loading content</h2>
        <h2 v-else-if="error">Unable to load content</h2>
        <h2 v-else-if="results?.status==='ready'">Search results</h2>
        <h2 v-else>Content not connected yet</h2>
        <p v-if="route.query.q">Search within {{data.label}}: <strong>{{boundedQuery(route.query.q)}}</strong></p>
        <p v-if="status==='pending'" role="status">Loading published content…</p>
        <template v-else-if="error"><p role="alert">Please try again.</p><SkButton @click="refresh()">Retry</SkButton></template>
        <template v-else-if="results?.status==='ready'"><p v-if="!results.items.length">No matching published content.</p><ul v-else><li v-for="item in results.items" :key="item.url"><NuxtLink :to="item.url">{{item.title}}</NuxtLink><p>{{item.summary}}</p></li></ul></template>
        <p v-else>Published {{data.label.toLowerCase()}} content will appear here when its content service is connected. No sample records are represented as published content.</p>
        <NuxtLink v-if="section==='learn'" class="sk-button sk-button--secondary" to="/resources">Explore resources</NuxtLink>
        <NuxtLink v-if="route.query.q" :to="{path:'/search',query:{q:boundedQuery(route.query.q)}}">Search everywhere</NuxtLink>
      </SkCard>
    </SkSection>
  </SkContainer>
</template>
<style scoped>
.directory-search { max-inline-size:var(--sk-container-focused); margin-block-end:var(--sk-space-6); }
.query-controls { display:flex; flex-wrap:wrap; gap:var(--sk-space-2); }
.query-controls input { flex:1 1 14rem; min-inline-size:0; }
.catalogue-status { margin-block-end:var(--sk-space-8); }
.catalogue-status h2 { margin-block-start:0; }
.catalogue-status a { margin-inline-end:var(--sk-space-3); }
</style>
