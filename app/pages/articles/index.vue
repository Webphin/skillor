<script setup lang="ts">
import { PhNewspaper } from '@phosphor-icons/vue'
import { normalizeSearch } from '~~/shared/site/discovery'
import { boundedQuery } from '~~/shared/site/navigation'

useHead({ title: 'Articles & insights | Skillor' })
const route = useRoute()
const request = computed(() => normalizeSearch(route.query, 'articles'))
const term = ref(request.value.q)
const subject = ref(request.value.category || '')
const order = ref<string>(request.value.order || '')
watch(request, value => {
  term.value = value.q
  subject.value = value.category || ''
  order.value = value.order || ''
})
const { data, status, refresh } = await useLazyFetch('/api/v1/discovery', {
  query: request, server: false,
})
const page = computed(() => data.value?.status === 'ready' ? data.value : null)
const featured = computed(() => {
  const filter = request.value
  if (filter.q || filter.category || filter.order || filter.page > 1 || !page.value || page.value.total < 2) return
  return page.value.items[0]
})
const collection = computed(() => page.value?.items.slice(featured.value ? 1 : 0) || [])
function submit() {
  return navigateTo({ path: '/articles', query: {
    q: boundedQuery(term.value) || undefined,
    category: subject.value || undefined,
    order: order.value || undefined,
  } })
}
</script>

<template>
  <header class="section-story">
    <SkContainer>
      <SkBreadcrumb :items="[{ label: 'Home', to: '/' }, { label: 'Articles' }]" />
      <div class="intro">
        <h1>Articles &amp; insights</h1>
        <span><PhNewspaper aria-hidden="true" :size="52" /></span>
        <p>Explore business concepts, practical knowledge, emerging ideas and professional perspectives.</p>
      </div>
    </SkContainer>
  </header>
  <SkContainer class="library">
    <div class="tools">
      <DiscoverySearchField id="section-query" v-model="term" scope="articles" mode="catalogue"
        label="Search articles" placeholder="Search articles…" :category="subject" @submit="submit" />
      <select id="section-category" v-model="subject" aria-label="Article category" @change="submit">
        <option value="">All categories</option>
        <option v-for="name in page?.categories" :key="name" :value="name">{{ name }}</option>
      </select>
    </div>
    <section v-if="featured">
      <h2>Featured article</h2>
      <ArticleTile :item="featured" :detail="page?.directoryDetails[featured.url]" lead />
    </section>
    <div class="heading">
      <h2 id="directory-title">Explore articles</h2>
      <select v-model="order" aria-label="Sort articles" @change="submit">
        <option value="">Latest first</option>
        <option value="oldest">Oldest first</option>
        <option value="az">Title A–Z</option>
      </select>
    </div>
    <p v-if="status === 'pending' || status === 'idle'" role="status">Loading articles…</p>
    <p v-else-if="!page" role="alert">Articles are unavailable. <button @click="refresh()">Retry</button></p>
    <template v-else>
      <p v-if="request.q || request.category || request.order" role="status">
        {{ page.total }} {{ page.total === 1 ? 'article' : 'articles' }}
        <NuxtLink to="/articles">Clear filters</NuxtLink>
      </p>
      <p v-if="!page.total">No articles found. Try another subject or search phrase.</p>
      <div v-else class="catalogue-grid">
        <ArticleTile v-for="item in collection" :key="item.url" :item="item" :detail="page.directoryDetails[item.url]" />
      </div>
      <nav v-if="page.total > page.pageSize" aria-label="Article pages">
        <NuxtLink v-if="page.page > 1" :to="{query:{...route.query,page:page.page-1}}">Previous</NuxtLink>
        Page {{ page.page }} of {{ Math.ceil(page.total / page.pageSize) }}
        <NuxtLink v-if="page.page * page.pageSize < page.total" :to="{query:{...route.query,page:page.page+1}}">Next</NuxtLink>
      </nav>
    </template>
    <section v-if="page?.categories.length && !request.category && !request.q" class="subjects">
      <h2>Browse by subject</h2>
      <nav aria-label="Article subjects">
        <NuxtLink v-for="name in page.categories" :key="name" :to="{query:{category:name}}">
          <SkillorIcon name="learning" :size="22" /> {{ name }}
        </NuxtLink>
      </nav>
    </section>
    <aside id="guide-title">
      <h2>How to read a business case</h2>
      <p>Start with the decision facing the business. Separate the evidence from the assumptions, then change one assumption and see whether your conclusion still holds. For example, what happens to a profitable shop if customers take an extra month to pay?</p>
      <div class="story-actions">
        <a class="sk-button sk-button--prominent" href="#directory-title">Browse articles</a>
        <a class="sk-button sk-button--secondary" href="#guide-title">Reading guide</a>
      </div>
    </aside>
  </SkContainer>
</template>

<style scoped>
.section-story { background:#fffbf5; padding:1rem 0 2.25rem }
.intro { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:.75rem 1rem }
.intro span { grid-area:1/2/3/3; display:grid; place-items:center; width:7rem; aspect-ratio:1; background:#fff2dc; color:#a04b08; border-radius:1rem }
h1,h2,p { margin:0; overflow-wrap:anywhere }
h1 { font-size:clamp(1.45rem,3vw,2.4rem); letter-spacing:-.035em }
p { color:var(--sk-text-muted); line-height:1.6 }
.library { padding-block:1.75rem 4rem }
.tools,.heading,.story-actions,nav { display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap }
.tools { display:grid; grid-template-columns:minmax(0,1fr) minmax(12rem,22%) }
select { min-height:3rem; min-width:0; max-width:100%; border:1px solid var(--sk-border); border-radius:.6rem; padding:.6rem; background:white; color:inherit; font:inherit }
.heading select { border:0; font-size:.94rem }
.heading,section,aside { margin-top:2rem }
h2 { font-size:clamp(1.18rem,2.25vw,1.65rem) }
section h2,.heading,aside h2 { margin-bottom:1.25rem }
.catalogue-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1.2rem }
.subjects nav { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr)) }
.subjects a { display:flex; gap:.7rem; align-items:center; background:#f7f8fa; padding:1rem; color:inherit; text-decoration:none; border-radius:.75rem; overflow-wrap:anywhere }
.subjects svg { color:#a04b08 }
aside { max-width:70ch }
.story-actions { justify-content:start; margin-top:1rem }
@media(max-width:60rem) { .catalogue-grid { grid-template-columns:repeat(2,minmax(0,1fr)) } }
@media(max-width:47.99rem) {
  .catalogue-grid,.tools { grid-template-columns:minmax(0,1fr) }
  .intro { grid-template-columns:auto auto; justify-content:start }
  .intro span { grid-area:1/2; width:3.5rem }
  .intro span svg { width:2rem }
  .intro p { grid-column:1/-1 }
  .heading { gap:.25rem }
  .heading select { padding-inline:0 }
}
</style>
