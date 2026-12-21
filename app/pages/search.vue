<script setup lang="ts">
import { boundedQuery, searchTypes, sections, supporting } from '~~/shared/site/navigation'
import { normalizeSearch } from '~~/shared/site/discovery'
const route = useRoute()
const resultActions = {
  course: 'View course',
  lesson: 'View lesson',
  article: 'Read article',
  career: 'Explore career',
  project: 'View project',
  webinar: 'View session',
  resource: 'View resource',
} as const
const config = useRuntimeConfig()
const query = ref(boundedQuery(route.query.q))
const validType = (value: unknown) => normalizeSearch({type:value}).type
const type = ref(validType(route.query.type))
const category = ref(normalizeSearch(route.query).category || '')
watch(() => route.fullPath, () => {query.value=boundedQuery(route.query.q);type.value=validType(route.query.type);category.value=normalizeSearch(route.query).category||''})
const submitted = computed(() => normalizeSearch(route.query).q)
const request = computed(() => normalizeSearch(route.query))
const {data:results,status,error,refresh} = await useLazyFetch('/api/v1/discovery', { query: request, server: false })
const loading = computed(() => status.value === 'idle' || status.value === 'pending')
const categories = computed(() => [...new Set([...(results.value?.status === 'ready' ? results.value.categories : []), ...(category.value ? [category.value] : [])])])
const navigationMatches = computed(() => {
  const q = submitted.value.toLowerCase()
  if (!q || validType(route.query.type) || request.value.category) return []
  return [...sections,...supporting].filter(s=>[s.label,s.description].some(text=>text.toLowerCase().includes(q)))
})
async function submit() {
  const q=boundedQuery(query.value)
  await navigateTo({path:'/search',query:{...(q?{q}:{}),...(validType(type.value)?{type:type.value}:{}),...(category.value?{category:category.value}:{})}})
}
async function reset() { query.value=''; type.value=''; category.value=''; await navigateTo('/search') }
useHead({title:'Search | Skillor'})
</script>
<template>
  <div class="discovery-search">
    <SkContainer>
      <header class="search-heading"><h1 id="search-title">What would you like to explore?</h1><p>Search courses, articles, careers, projects, webinars and resources in one place.</p></header>
      <DiscoverySearchField
        id="search-q"
        v-model="query"
        mode="catalogue"
        label="Search all content"
        placeholder="Search topics, skills, careers and more"
        :content-type="type"
        :category="category"
        @submit="submit"
      />
      <nav class="type-filters" aria-label="Filter search results by content type">
        <button type="button" :aria-pressed="!type" :class="{selected:!type}" @click="type='';category='';submit()">All</button>
        <button v-for="item in searchTypes" :key="item" type="button" :aria-pressed="type===item" :class="{selected:type===item}" @click="type=item;category='';submit()">{{item.charAt(0).toUpperCase()+item.slice(1)}}s</button>
      </nav>
      <label v-if="categories.length" class="results-filter">
        <span>Category</span>
        <select id="search-category" v-model="category" @change="submit()">
          <option value="">All categories</option>
          <option v-for="item in categories" :key="item" :value="item">{{ item }}</option>
        </select>
      </label>
      <div class="results-toolbar"><div><h2>{{submitted?'Results for “'+submitted+'”':'Explore published content'}}</h2><p v-if="!loading && results?.status==='ready'">{{results.total}} matching {{results.total===1?'result':'results'}}</p></div><button v-if="submitted||type||category" type="button" class="clear-filters" @click="reset">Clear filters</button></div>
      <p v-if="config.public.reviewPublicOnly || config.public.reviewAuth" class="reference-notice">Development reference records for review; not production content or live events.</p>
      <div class="search-results" aria-live="polite" :aria-busy="loading">
        <p v-if="loading" role="status">Finding published content…</p>
        <div v-else-if="error" class="empty-state" role="alert"><h3>Search is unavailable</h3><p>Please try again.</p><button class="search-submit" type="button" @click="refresh()">Retry</button></div>
        <template v-else-if="results?.status==='ready'"><div v-if="results.items.length" class="result-grid"><NuxtLink v-for="item in results.items" :key="item.url" :to="item.url" class="result-card"><span class="result-type">{{item.type}}</span><h3>{{item.title}}</h3><p>{{item.summary}}</p><span class="result-cta">{{resultActions[item.type] ?? 'View content'}} <SkillorIcon name="arrow" :size="17"/></span></NuxtLink></div><div v-else class="empty-state"><h3>No matching content yet</h3><p>Try a different phrase or choose another content type.</p><div class="sk-cta-actions"><button type="button" class="sk-button" @click="reset">Show all content</button><NuxtLink class="sk-button sk-button--secondary" to="/courses">Browse courses</NuxtLink></div></div></template>
        <div v-else class="empty-state"><h3>Content search is not connected yet</h3><p>You can still explore the learning destinations.</p><div class="sk-cta-actions"><NuxtLink class="sk-button" to="/courses">Browse courses</NuxtLink><NuxtLink class="sk-button sk-button--secondary" to="/articles">Explore articles</NuxtLink></div></div>
        <nav v-if="results?.status==='ready'&&results.total>results.pageSize" class="pagination" aria-label="Search result pages"><NuxtLink v-if="results.page>1" :to="{path:'/search',query:{...route.query,page:results.page-1}}">Previous</NuxtLink><span>Page {{results.page}} of {{Math.ceil(results.total/results.pageSize)}}</span><NuxtLink v-if="results.page*results.pageSize<results.total" :to="{path:'/search',query:{...route.query,page:results.page+1}}">Next</NuxtLink></nav>
        <section v-if="navigationMatches.length" class="matching-destinations" aria-labelledby="navigation-matches"><h2 id="navigation-matches">Related destinations</h2><div class="destination-grid"><NuxtLink v-for="item in navigationMatches" :key="item.path" :to="item.path"><strong>{{item.label}}</strong><span>{{item.description}}</span></NuxtLink></div></section>
      </div>

      <section class="search-guide" aria-labelledby="search-guide-title">
        <h2 id="search-guide-title">Find the learning material that fits your question</h2>
        <p>Skillor's search covers the published material across its independent learning systems. Use it when you have a topic in mind but have not decided whether an article, a course, a career guide or another format will be most useful. The results give you a title, a summary and a way to open the individual content page.</p>
        <div class="search-guide-grid">
          <div>
            <h3>Begin with a subject or question</h3>
            <p>Try a short phrase such as cash flow, customer segments or business operations. If the results are too broad, replace the phrase with a more specific concept. If no result matches, try a related term or explore a relevant section directly.</p>
          </div>
          <div>
            <h3>Choose the type of material</h3>
            <p>Use the content-type filters to narrow results to the format you want. A course can support structured study; an article can explain a specific idea; a career guide can describe professional work. Projects, sessions and resources provide other ways to explore and apply knowledge.</p>
          </div>
          <div>
            <h3>Use category filters thoughtfully</h3>
            <p>Categories group material by subject or classification within the available results. Choose a category when you know the area you want to investigate. If you are exploring unfamiliar topics, leave the category open and compare the titles and descriptions across areas.</p>
          </div>
          <div>
            <h3>Check the individual content page</h3>
            <p>Open a result to read its full details, learning scope and any stated access conditions. Search does not replace the content itself, and the absence of a matching result does not mean that a subject is unimportant. Refine your search, clear the filters or use the educational guide in the relevant section.</p>
          </div>
        </div>
      </section>
    </SkContainer>
  </div>
</template>
<style scoped>
.discovery-search { padding-block:clamp(3rem,6vw,5rem) 5rem; min-height:70vh; }
.search-heading { max-width:48rem; margin-bottom:2rem; }
.search-heading h1 { font-family:var(--sk-font-editorial); font-size:clamp(2.6rem,5.4vw,4.5rem); font-weight:550; line-height:1.05; letter-spacing:-.05em; margin:.6rem 0 1rem; }
.search-heading > p:last-child { color:var(--sk-text-muted); font-size:1.1rem; line-height:1.7; }
.search-submit { background:var(--sk-action); color:white; border:0; border-radius:var(--sk-radius-control); padding:.8rem 1.5rem; min-height:44px; font:inherit; font-weight:650; cursor:pointer; }
.type-filters { display:flex; gap:.55rem; overflow-x:auto; padding-block:1.3rem; scrollbar-width:thin; }
.type-filters button { flex:none; min-height:44px; border:1px solid var(--sk-border); border-radius:var(--sk-radius-control); background:var(--sk-canvas); color:var(--sk-heading); padding:.6rem 1rem; font:inherit; font-size:.9rem; cursor:pointer; }
.type-filters button:hover { background:var(--sk-surface); }
.type-filters button.selected { background:var(--sk-surface-selected); color:var(--sk-action); border-color:var(--sk-action); font-weight:600; }
.results-filter { display:grid; gap:.45rem; width:fit-content; max-width:100%; margin:0 0 1.25rem; font-size:.85rem; color:var(--sk-heading); font-weight:600; }
.results-filter select { min-height:44px; min-width:min(12rem,100%); max-width:100%; font:inherit; border:1px solid var(--sk-control-border); border-radius:var(--sk-radius-control); padding-block:.55rem; padding-inline-start:.85rem; background-color:var(--sk-canvas); color:var(--sk-heading); }
.results-toolbar { display:flex; justify-content:space-between; align-items:end; gap:1rem; flex-wrap:wrap; border-top:1px solid var(--sk-border); padding:1.75rem 0 1.2rem; }
.results-toolbar h2 { font-size:clamp(1.5rem,2.5vw,2.2rem); margin:0; }
.results-toolbar p { color:var(--sk-text-muted); margin:.4rem 0 0; }
.clear-filters { background:transparent; color:var(--sk-action); border:0; font:inherit; font-weight:600; cursor:pointer; padding:.6rem; }
.result-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,18rem),1fr)); gap:1.3rem; }
.result-card { display:flex; flex-direction:column; padding:1.5rem; border:1px solid var(--sk-border); border-radius:var(--sk-radius-card); text-decoration:none; color:var(--sk-heading); background:var(--sk-canvas); transition:transform var(--sk-motion-card) var(--sk-ease),box-shadow var(--sk-motion-card),border-color var(--sk-motion-card); }
.result-card:hover { border-color:var(--sk-action); box-shadow:var(--sk-shadow-raised); transform:translateY(-3px); }
.result-type { color:var(--sk-text-muted); font-size:.82rem; text-transform:capitalize; font-weight:600; }
.result-card h3 { font-size:1.25rem; line-height:1.32; margin:.65rem 0 .5rem; letter-spacing:-.025em; }
.result-card p { color:var(--sk-text-muted); line-height:1.65; flex:1; margin:0; }
.result-cta { display:flex; align-items:center; gap:.45rem; color:var(--sk-action); font-weight:600; margin-top:1.2rem; }
.result-cta svg { flex:none; transition:transform var(--sk-motion-card) var(--sk-ease); }
.result-card:hover .result-cta svg { transform:translateX(3px); }
.reference-notice { color:var(--sk-text-muted); font-size:.85rem; margin:0 0 1rem; }
.empty-state { padding:clamp(1.5rem,4vw,3rem); background:var(--sk-surface-warm); border-radius:var(--sk-radius-feature); max-width:55rem; }
.pagination { display:flex; gap:1rem; flex-wrap:wrap; align-items:center; padding-block:2rem; }
.matching-destinations { margin-top:3rem; }
.destination-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,14rem),1fr)); gap:1rem; }
.destination-grid a { display:grid; gap:.55rem; padding:1.4rem; border:1px solid var(--sk-border); border-radius:var(--sk-radius-card); text-decoration:none; }
.destination-grid a:hover { background:var(--sk-surface-selected); }
.destination-grid span { color:var(--sk-text-muted); }
.search-guide { margin-top:3.5rem; padding-top:2.5rem; border-top:1px solid var(--sk-border); }
.search-guide > p { max-width:75ch; color:var(--sk-text-muted); line-height:1.8; }
.search-guide h2 { margin:0 0 .9rem; }
.search-guide-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1.75rem 2.5rem; margin-top:2rem; }
.search-guide-grid > div { border-top:1px solid var(--sk-border); padding-top:1.1rem; }
.search-guide-grid h3 { margin:0 0 .65rem; font-size:1.15rem; }
.search-guide-grid p { margin:0; color:var(--sk-text-muted); line-height:1.75; }
@media(max-width:47.99rem) { .search-guide-grid { grid-template-columns:minmax(0,1fr); } }
</style>
