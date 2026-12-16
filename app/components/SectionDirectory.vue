<script setup lang="ts">
import type { SectionDirectoryProps } from '../../types/ui'
import { sections, boundedQuery } from '~~/shared/site/navigation'
import { normalizeSearch } from '~~/shared/site/discovery'
const props = defineProps<SectionDirectoryProps>()
const route = useRoute()
const config=useRuntimeConfig()
const data = computed(() => sections.find(item => item.key === props.section)!)
const query = ref(normalizeSearch(route.query,props.section).q)
const category=ref(normalizeSearch(route.query,props.section).category||'')
const eventStatus=ref(normalizeSearch(route.query,props.section).eventStatus||'')
watch(() => route.fullPath, () => { query.value = normalizeSearch(route.query,props.section).q;category.value=normalizeSearch(route.query,props.section).category||'';eventStatus.value=normalizeSearch(route.query,props.section).eventStatus||'' })
const request = computed(() => ({...normalizeSearch(route.query,props.section),scope:props.section}))
const { data:results, status, error, refresh } = await useFetch('/api/v1/discovery',{query:request})
function formatSchedule(start?:string,zone?:string){if(!start||!zone)return '';return new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:zone}).format(new Date(start))+' ('+zone+')'}
useHead(() => ({ title: data.value.title + ' | Skillor' }))
async function search() { await navigateTo({path:data.value.path,query:{...(boundedQuery(query.value)?{q:boundedQuery(query.value)}:{}),...(category.value?{category:category.value}:{}),...(props.section==='webinars'&&eventStatus.value?{eventStatus:eventStatus.value}:{})}}) }
async function reset() { query.value=''; category.value=''; eventStatus.value=''; await navigateTo(data.value.path) }
</script>
<template>
  <SkContainer :class="'d005-section-'+section">
    <SkSection heading-level="h1" heading-id="directory-title" :title="data.title" :description="data.description">
      <form class="directory-search sk-field" role="search" @submit.prevent="search">
        <label for="section-query">Search {{ data.label }}</label>
        <div class="query-controls"><input id="section-query" v-model="query" type="search" maxlength="120" :placeholder="'Search ' + data.label.toLowerCase()"/><SkButton type="submit">Search</SkButton><SkButton variant="neutral" @click="reset">Clear</SkButton></div>
        <label v-if="results?.status==='ready'" for="section-category">Category</label><select v-if="results?.status==='ready'" id="section-category" v-model="category" @change="search"><option value="">All categories</option><option v-for="c in [...new Set([...(results.categories||[]),...(category?[category]:[])])]" :key="c">{{c}}</option></select>
        <template v-if="section==='webinars'"><label for="session-status">Session status</label><select id="session-status" v-model="eventStatus" @change="search"><option value="">All sessions</option><option value="upcoming">Upcoming</option><option value="previous">Previous</option></select></template>
      </form>
      <p v-if="config.public.reviewPublicOnly||config.public.reviewAuth" class="sk-caption">Development reference content</p>
      <SkCard class="catalogue-status">
        <h2 v-if="status==='pending'">Loading content</h2>
        <h2 v-else-if="error">Unable to load content</h2>
        <h2 v-else-if="results?.status==='ready'">{{section==='resources'?'Available resources':'Explore '+data.label.toLowerCase()}}</h2>
        <h2 v-else>Content not connected yet</h2>
        <p v-if="route.query.q">Search within {{data.label}}: <strong>{{boundedQuery(route.query.q)}}</strong></p>
        <p v-if="status==='pending'" role="status">Loading published content…</p>
        <template v-else-if="error"><p role="alert">Please try again.</p><SkButton @click="refresh()">Retry</SkButton></template>
        <template v-else-if="results?.status==='ready'"><p v-if="!results.items.length">No matching published content.</p><div v-else class="catalogue-grid"><SkCard v-for="item in results.items" :key="item.url"><p v-if="results.directoryDetails?.[item.url]?.format" class="content-kind">{{results.directoryDetails[item.url]?.format}}</p><h3><NuxtLink :to="item.url">{{item.title}}</NuxtLink></h3><p>{{item.summary}}</p><p v-if="section==='learn'&&results.directoryDetails?.[item.url]" class="sk-caption">{{results.directoryDetails[item.url]?.lessons}} lessons · {{results.directoryDetails[item.url]?.modules}} modules<span v-if="results.directoryDetails[item.url]?.level"> · {{results.directoryDetails[item.url]?.level}}</span></p><p v-if="section==='webinars'&&results.directoryDetails?.[item.url]?.startsAt" class="sk-caption">{{results.directoryDetails[item.url]?.cancelled?'Cancelled':results.directoryDetails[item.url]?.eventStatus==='upcoming'?'Upcoming':'Previous'}} · {{formatSchedule(results.directoryDetails[item.url]?.startsAt,results.directoryDetails[item.url]?.timeZone)}}</p><NuxtLink class="sk-button sk-button--secondary" :to="item.url">{{section==='resources'?'View resource':section==='learn'?'View course':section==='articles'?'Read article':section==='careers'?'Explore career':section==='projects'?'View project':'View webinar'}} <SkillorIcon name="arrow" :size="18"/></NuxtLink></SkCard></div></template>
        <p v-else>Published {{data.label.toLowerCase()}} content will appear here when its content service is connected. No sample records are represented as published content.</p>
        <nav v-if="results?.status==='ready'&&results.total>results.pageSize" aria-label="Catalogue pages"><NuxtLink v-if="results.page>1" :to="{path:data.path,query:{...route.query,page:results.page-1}}">Previous</NuxtLink><span>Page {{results.page}} of {{Math.ceil(results.total/results.pageSize)}}</span><NuxtLink v-if="results.page*results.pageSize<results.total" :to="{path:data.path,query:{...route.query,page:results.page+1}}">Next</NuxtLink></nav>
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
.catalogue-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:var(--sk-space-4);margin-block:var(--sk-space-4)}.catalogue-grid h3{margin-block-start:0}.catalogue-grid .sk-card{display:flex;flex-direction:column}.catalogue-grid .sk-button{align-self:flex-start;margin-block-start:auto;margin-inline-end:0}
.d005-section-learn{--section-accent:var(--sk-accent-teal);--section-soft:var(--sk-accent-teal-bg)}.d005-section-articles{--section-accent:var(--sk-accent-amber);--section-soft:var(--sk-accent-amber-bg)}.d005-section-careers{--section-accent:var(--sk-accent-violet);--section-soft:var(--sk-accent-violet-bg)}.d005-section-projects{--section-accent:var(--sk-accent-forest);--section-soft:var(--sk-accent-forest-bg)}.d005-section-webinars{--section-accent:var(--sk-accent-rose);--section-soft:var(--sk-accent-rose-bg)}.d005-section-resources{--section-accent:#0054DF;--section-soft:#EAF2FF}.catalogue-grid .sk-card{border-block-start:3px solid var(--section-accent)}.content-kind{align-self:flex-start;background:var(--section-soft);color:var(--sk-text);font-size:var(--sk-type-secondary);padding:.25rem .65rem;border-radius:var(--sk-radius-control);margin-block-end:.75rem}</style>
