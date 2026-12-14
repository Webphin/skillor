<script setup lang="ts">
import { boundedQuery, searchTypes, sections, supporting } from '~~/shared/site/navigation'
import { normalizeSearch } from '~~/shared/site/discovery'
const route = useRoute()
const query = ref(boundedQuery(route.query.q))
const validType = (value: unknown) => normalizeSearch({type:value}).type
const type = ref<string>(validType(route.query.type))
watch(() => route.fullPath, () => {query.value=boundedQuery(route.query.q);type.value=validType(route.query.type)})
const submitted = computed(() => normalizeSearch(route.query).q)
const request = computed(() => normalizeSearch(route.query))
const {data:results,status,error,refresh} = await useFetch('/api/v1/discovery',{query:request})
const navigationMatches = computed(() => {
  const q = submitted.value.toLowerCase()
  if (!q || validType(route.query.type)) return []
  return [...sections,...supporting].filter(s=>[s.label,s.description].some(text=>text.toLowerCase().includes(q)))
})
async function submit() {
  const q=boundedQuery(query.value)
  await navigateTo({path:'/search',query:{...(q?{q}:{}),...(validType(type.value)?{type:type.value}:{})}})
}
async function reset() { query.value=''; type.value=''; await navigateTo('/search') }
useHead({title:'Search | Skillor'})
</script>
<template>
  <SkContainer width="focused">
    <SkSection heading-level="h1" heading-id="search-title" title="Search Skillor" description="Search across learning, articles, careers, projects, webinars and resources.">
      <form role="search" class="sk-stack search-form" @submit.prevent="submit">
        <div class="sk-field"><label for="search-q">Search query</label><input id="search-q" v-model="query" type="search" maxlength="120" placeholder="Search Skillor"/></div>
        <div class="sk-field"><label for="search-type">Content type</label><select id="search-type" v-model="type"><option value="">All content types</option><option v-for="item in searchTypes" :key="item" :value="item">{{item.charAt(0).toUpperCase()+item.slice(1)}}</option></select></div>
        <div class="search-actions"><SkButton type="submit">Search</SkButton><SkButton variant="neutral" @click="reset">Clear</SkButton></div>
      </form>
      <div class="search-results" aria-live="polite">
        <p v-if="submitted">Search: <strong>{{submitted}}</strong></p>
        <p v-if="status==='pending'" role="status">Searching published content…</p>
        <template v-else-if="error"><p role="alert">Search is temporarily unavailable.</p><SkButton @click="refresh()">Retry</SkButton></template>
        <template v-else-if="results?.status==='ready'"><p v-if="!results.items.length">No matching published content.</p><ul v-else><li v-for="item in results.items" :key="item.url"><NuxtLink :to="item.url">{{item.title}}</NuxtLink><p class="sk-caption">{{item.type.charAt(0).toUpperCase()+item.type.slice(1)}}</p><p>{{item.summary}}</p></li></ul></template>
        <p v-else class="search-unavailable" role="status">Published content search is not connected yet. Site destinations are shown separately below.</p>
        <nav v-if="results?.status==='ready'&&results.total>results.pageSize" aria-label="Search result pages"><NuxtLink v-if="results.page>1" :to="{path:'/search',query:{...route.query,page:results.page-1}}">Previous</NuxtLink> <span>Page {{results.page}} of {{Math.ceil(results.total/results.pageSize)}}</span> <NuxtLink v-if="results.page*results.pageSize<results.total" :to="{path:'/search',query:{...route.query,page:results.page+1}}">Next</NuxtLink></nav>
        <section v-if="navigationMatches.length" aria-labelledby="navigation-matches"><h2 id="navigation-matches">Matching site destinations</h2><ul class="sk-stack"><li v-for="item in navigationMatches" :key="item.path"><NuxtLink :to="item.path">{{item.label}}</NuxtLink><p>{{item.description}}</p></li></ul></section>
        <NuxtLink to="/learn">Browse Learn</NuxtLink>
      </div>
    </SkSection>
  </SkContainer>
</template>
<style scoped>
.search-form { max-inline-size:36rem; }
.search-actions { display:flex; flex-wrap:wrap; gap:var(--sk-space-2); }
.search-unavailable { background:var(--sk-info-bg); padding:var(--sk-space-4); border-radius:var(--sk-radius-control); }
.search-results { margin-block-start:var(--sk-space-8); }
.search-results ul { list-style:none; padding:0; }
.search-results li { padding:var(--sk-space-4); border:1px solid var(--sk-border); border-radius:var(--sk-radius-card); }
.search-results li p { margin:var(--sk-space-2) 0 0; }
</style>
