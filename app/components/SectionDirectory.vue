<script setup lang="ts">
import type { SectionDirectoryProps } from '../../types/ui'
import type { WebinarStatus } from '../../types/discovery'
import { sectionFor, boundedQuery } from '~~/shared/site/navigation'
import { normalizeSearch } from '~~/shared/site/discovery'
const props = defineProps<SectionDirectoryProps>()
const config = useRuntimeConfig()
const editorial = {
  "learn": {
    "headline": "Study a subject. Build a skill.",
    "intro": "Courses organise a subject into modules and lessons so you can follow a coherent sequence rather than piece together disconnected information. Start from your current knowledge, work through examples and practise what you learn.",
    "exampleTitle": "What a learning path can look like",
    "example": "In business finance, a useful sequence starts with revenue and expenses, moves to the timing of cash receipts and payments, then applies both to a budget. In customer research, start with the decision, learn to frame neutral questions and interpret the evidence.",
    "criteriaTitle": "Before choosing a course",
    "criteria": [
      [
        "Check the outline",
        "Look for modules that develop the understanding you need, not only a promising title."
      ],
      [
        "Match the starting level",
        "Read the prerequisites and language. Revisit foundations if a topic is unfamiliar."
      ],
      [
        "Make time for practice",
        "Choose a concept you can explain, a problem you can solve or a decision you can justify after studying."
      ]
    ]
  },
  "articles": {
    "headline": "Ideas explained with context and examples.",
    "intro": "Explore business and professional concepts through articles that explain what an idea means, why it matters and how it might apply. Use them to investigate a question, supplement a course or begin exploring an unfamiliar subject.",
    "exampleTitle": "A question worth investigating",
    "example": "A company can report a higher profit while its bank balance falls. Revenue may be recorded before customers pay; cash might leave through expenses or asset purchases. Looking at the two measures together gives a more complete picture than either one alone.",
    "criteriaTitle": "Read critically",
    "criteria": [
      [
        "Find the central question",
        "Identify the concept or claim before getting lost in details."
      ],
      [
        "Examine the evidence",
        "Distinguish an illustrative example from real-world evidence; check assumptions and limits."
      ],
      [
        "Connect it to a decision",
        "Explain what the idea changes about your understanding or what you would investigate next."
      ]
    ]
  },
  "careers": {
    "headline": "Explore careers through the work itself.",
    "intro": "Career exploration starts with the tasks people perform, the problems they solve and the settings in which they work. Compare roles before committing to a specialisation; a job title alone does not describe an entire career.",
    "exampleTitle": "How three business roles differ",
    "example": "A financial analyst might examine profitability and prepare forecasts. A marketing specialist might research customer needs and evaluate a campaign. An operations analyst might measure waiting times and investigate bottlenecks. These are illustrative tasks; responsibilities vary by employer and industry.",
    "criteriaTitle": "Build a career exploration checklist",
    "criteria": [
      [
        "Responsibilities",
        "Which decisions, tasks and deliverables are typical? What would a working day involve?"
      ],
      [
        "Capabilities",
        "What concepts, tools, analytical skills and communication skills support the role?"
      ],
      [
        "Test your interest",
        "Try a representative exercise and investigate current employer requirements before choosing further education."
      ]
    ]
  },
  "projects": {
    "headline": "Work on problems, not just questions.",
    "intro": "Projects connect knowledge to practical work. Start with a problem, make assumptions explicit, compare possible approaches and produce something you can explain: a model, a recommendation, an analysis or another deliverable.",
    "exampleTitle": "An example of a project brief",
    "example": "Imagine a neighbourhood store expecting ₹80,000 in sales and ₹60,000 in monthly costs. Create a simple budget, compare it with a scenario where sales fall by 15%, and explain which costs and cash timings matter most. Your deliverable could be a table and a short decision memo.",
    "criteriaTitle": "What good project work includes",
    "criteria": [
      [
        "A defined problem",
        "State the context, information available, constraints and what a useful result would be."
      ],
      [
        "A reasoned approach",
        "Select a method, explain assumptions and keep calculations or evidence traceable."
      ],
      [
        "A usable outcome",
        "Present the deliverable, describe limitations and recommend what to investigate next."
      ]
    ]
  },
  "webinars": {
    "headline": "Explore learning sessions and workshops.",
    "intro": "Sessions provide a different way to encounter ideas: guided explanation, examples and discussion where the format allows. Review each session’s topic, schedule, format and participation details before deciding whether it is useful for you.",
    "exampleTitle": "How to prepare for a session",
    "example": "For a hypothetical session on customer research, bring one business decision, two things you do not yet know and a question about how to gather evidence. After the session, write down an insight and a next action. Check individual session details for availability; this is not an announcement of a live event.",
    "criteriaTitle": "Make a session useful",
    "criteria": [
      [
        "Before",
        "Check the topic, expected knowledge, time zone and registration details."
      ],
      [
        "During",
        "Capture ideas, examples and questions. Ask for clarification where participation is available."
      ],
      [
        "After",
        "Revisit any available resources, check your understanding and try applying an idea."
      ]
    ]
  },
  "resources": {
    "headline": "Find resources that help you do the work.",
    "intro": "Resources complement learning and practice by giving you formats, prompts and supporting materials. A worksheet can help organise a calculation, a template can help structure a project, and a guide can help clarify an unfamiliar process.",
    "exampleTitle": "Choose a resource for the task",
    "example": "If you need to estimate cash requirements, a worksheet with opening cash, receipts, payments and ending cash can help you track timing. If you need to investigate customers, a research guide may help you form neutral questions and record observations. Use the material as support, not as a replacement for judgement.",
    "criteriaTitle": "Use resources effectively",
    "criteria": [
      [
        "Check the purpose",
        "Choose the resource that addresses your task; check its format and any requirements."
      ],
      [
        "Adapt the material",
        "Replace sample data and assumptions with your own context. Retain the structure that helps."
      ],
      [
        "Review the result",
        "Check calculations, completeness and whether the output answers your original question."
      ]
    ]
  }
} as const
const story = computed(() => editorial[props.section])
const catalogueAction = {
  learn: 'Browse courses',
  articles: 'Find articles',
  careers: 'Explore career paths',
  projects: 'Find a project',
  webinars: 'View sessions',
  resources: 'Browse resources',
} as const
const route = useRoute()
const data = computed(() => sectionFor(props.section))
const query = ref(normalizeSearch(route.query,props.section).q)
const category=ref(normalizeSearch(route.query,props.section).category||'')
const articleSort=ref<'latest'|'title'>(normalizeSearch(route.query,props.section).sort||'latest')
const eventStatus=ref<WebinarStatus | ''>(normalizeSearch(route.query,props.section).eventStatus||'')
watch(() => route.fullPath, () => { articleSort.value=normalizeSearch(route.query,props.section).sort||'latest';query.value = normalizeSearch(route.query,props.section).q;category.value=normalizeSearch(route.query,props.section).category||'';eventStatus.value=normalizeSearch(route.query,props.section).eventStatus||'' })
const request = computed(() => ({...normalizeSearch(route.query,props.section),scope:props.section}))
const { data:results, status, error, refresh } = await useLazyFetch('/api/v1/discovery', { query: request, server: false })
const loading = computed(() => status.value === 'idle' || status.value === 'pending')
const articleFeatured = computed(() => props.section==='articles' && !request.value.q && !request.value.category && request.value.page===1 && results.value?.status==='ready' && results.value.items.length>1 ? results.value.items[0] : null)
const directoryItems = computed(() => results.value?.status==='ready' ? (articleFeatured.value ? results.value.items.slice(1) : results.value.items) : [])

const categories = computed(() => [...new Set([...(results.value?.status === 'ready' ? results.value.categories : []), ...(category.value ? [category.value] : [])])])
function formatSchedule(start?:string,zone?:string){if(!start||!zone)return '';return new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:zone}).format(new Date(start))+' ('+zone+')'}
useHead(() => ({ title: data.value.title + ' | Skillor' }))
async function search() { await navigateTo({path:data.value.path,query:{...(boundedQuery(query.value)?{q:boundedQuery(query.value)}:{}),...(category.value?{category:category.value}:{}),...(props.section==='articles'&&articleSort.value==='title'?{sort:'title'}:{}),...(props.section==='webinars'&&eventStatus.value?{eventStatus:eventStatus.value}:{})}}) }
async function reset() { query.value=''; category.value=''; eventStatus.value='';articleSort.value='latest'; await navigateTo(data.value.path) }
</script>
<template>
  <SkContainer :class="'d005-section-'+section">
    <section class="section-story" aria-labelledby="story-title">
      <div class="story-hero">
        <div>
          <h1 id="story-title">{{story.headline}}</h1>
          <p class="story-intro">{{story.intro}}</p>
          <div class="sk-cta-actions story-actions">
            <a class="sk-button sk-button--prominent" href="#directory-title">{{catalogueAction[section]}} <SkillorIcon name="arrow" :size="18"/></a>
            <a class="sk-button sk-button--secondary" href="#guide-title">How to choose</a>
          </div>
        </div>
        <aside class="story-example" aria-labelledby="example-title"><h2 id="example-title">{{story.exampleTitle}}</h2><p>{{story.example}}</p></aside>
      </div>
    </section>
    <SkSection heading-level="h2" heading-id="directory-title" :title="data.title" :description="data.description">
      <p v-if="config.public.reviewPublicOnly || config.public.reviewAuth" class="reference-notice">Development reference material for review, not a production catalogue<span v-if="section==='webinars'"> or live event listing</span>.</p>
      <section v-if="section==='articles'&&categories.length" class="article-category-overview" aria-label="Explore article categories"><h2>Explore by subject</h2><div class="article-category-grid"><NuxtLink v-for="c in categories" :key="c" :to="{path:data.path,query:{category:c}}" class="article-category-tile"><SkillorIcon name="learning" :size="21"/><span>{{c}} <small v-if="results?.status==='ready'">({{results.categoryCounts[c]??0}})</small></span><SkillorIcon name="arrow" :size="16"/></NuxtLink></div></section>
      <div class="directory-discovery">
        <DiscoverySearchField
          id="section-query"
          v-model="query"
          mode="catalogue"
          :label="'Search ' + data.label"
          :placeholder="'Search ' + data.label.toLowerCase() + '…'"
          :scope="section"
          :category="category"
          :event-status="eventStatus"
          @submit="search"
        />
        <div class="directory-filter-row">
          <label v-if="categories.length" class="directory-filter">
            <span>Category</span>
            <select id="section-category" v-model="category" @change="search()">
              <option value="">All categories</option>
              <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
            </select>
          </label>
          <label v-if="section === 'webinars'" class="directory-filter">
            <span>Session status</span>
            <select id="session-status" v-model="eventStatus" @change="search()">
              <option value="">All sessions</option>
              <option value="upcoming">Upcoming</option>
              <option value="previous">Previous</option>
            </select>
          </label>
          <label v-if="section==='articles'" class="directory-filter">
            <span>Sort articles</span>
            <select id="article-sort" v-model="articleSort" @change="search()">
              <option value="latest">Latest first</option>
              <option value="title">Title A–Z</option>
            </select>
          </label>
          <button v-if="query||category||eventStatus||(section==='articles'&&articleSort!=='latest')" class="reset-filters" type="button" @click="reset">Clear filters</button>
        </div>
      </div>
      
      <div class="catalogue-status">
        <h2 v-if="loading">Loading content</h2>
        <h2 v-else-if="error">Unable to load content</h2>
        <h2 v-else-if="results?.status==='ready'">{{route.query.q ? 'Results for “' + boundedQuery(route.query.q) + '”' : section==='resources'?'Available resources':'Explore '+data.label.toLowerCase()}}</h2>
        <h2 v-else>Content not connected yet</h2>
        <p v-if="!loading && results?.status === 'ready'">{{ results.total }} matching {{ results.total === 1 ? 'result' : 'results' }}</p>
        <p v-if="loading" role="status">Loading published content…</p>
        <template v-else-if="error"><p role="alert">Please try again.</p><SkButton @click="refresh()">Retry</SkButton></template>
        <template v-else-if="results?.status==='ready'"><div v-if="!results.items.length" class="sk-cta-panel">
          <p>No matching published content. Try removing the current search and filters.</p>
          <div class="sk-cta-actions"><SkButton @click="reset">Clear filters</SkButton><NuxtLink class="sk-button sk-button--secondary" to="/search">Search all content</NuxtLink></div>
        </div><div v-else class="catalogue-collection">
          <article v-if="articleFeatured" class="article-featured" aria-label="Featured article">
            <div class="article-featured-art" aria-hidden="true"><SkillorIcon name="learning" :size="44"/></div>
            <div class="article-featured-content"><p class="content-kind">Featured article</p><h3><NuxtLink :to="articleFeatured.url">{{articleFeatured.title}}</NuxtLink></h3><p>{{articleFeatured.summary}}</p><p v-if="results.directoryDetails?.[articleFeatured.url]" class="sk-caption"><span v-if="results.directoryDetails[articleFeatured.url]?.categories?.length">{{results.directoryDetails[articleFeatured.url]?.categories?.join(' · ')}}</span><span v-if="results.directoryDetails[articleFeatured.url]?.readingMinutes"> · {{results.directoryDetails[articleFeatured.url]?.readingMinutes}} min read</span></p><NuxtLink class="sk-button sk-button--secondary" :to="articleFeatured.url">Read article <SkillorIcon name="arrow" :size="18"/></NuxtLink></div>
          </article>
          <div class="catalogue-grid"><SkCard v-for="item in directoryItems" :key="item.url"><div v-if="section==='articles'" class="article-card-art" aria-hidden="true"><SkillorIcon name="learning" :size="28"/></div><p v-if="section==='articles'&&results.directoryDetails?.[item.url]?.categories?.length" class="content-kind">{{results.directoryDetails[item.url]?.categories?.join(' · ')}}</p><p v-if="results.directoryDetails?.[item.url]?.format" class="content-kind">{{results.directoryDetails[item.url]?.format}}</p><h3><NuxtLink :to="item.url">{{item.title}}</NuxtLink></h3><p>{{item.summary}}</p><p v-if="section==='articles'&&results.directoryDetails?.[item.url]?.readingMinutes" class="sk-caption">{{results.directoryDetails[item.url]?.readingMinutes}} min read</p><p v-if="section==='learn'&&results.directoryDetails?.[item.url]" class="sk-caption">{{results.directoryDetails[item.url]?.lessons}} lessons · {{results.directoryDetails[item.url]?.modules}} modules<span v-if="results.directoryDetails[item.url]?.level"> · {{results.directoryDetails[item.url]?.level}}</span></p><p v-if="section==='webinars'&&results.directoryDetails?.[item.url]?.startsAt" class="sk-caption">{{results.directoryDetails[item.url]?.cancelled?'Cancelled':results.directoryDetails[item.url]?.eventStatus==='upcoming'?'Upcoming':'Previous'}} · {{formatSchedule(results.directoryDetails[item.url]?.startsAt,results.directoryDetails[item.url]?.timeZone)}}</p><NuxtLink class="sk-button sk-button--secondary" :to="item.url">{{section==='resources'?'View resource':section==='learn'?'View course':section==='articles'?'Read article':section==='careers'?'Explore career':section==='projects'?'View project':'View webinar'}} <SkillorIcon name="arrow" :size="18"/></NuxtLink></SkCard></div></div></template>
        <p v-else>Published {{data.label.toLowerCase()}} content will appear here when its content service is connected. No sample records are represented as published content.</p>
        <nav v-if="results?.status==='ready'&&results.total>results.pageSize" aria-label="Catalogue pages"><NuxtLink v-if="results.page>1" :to="{path:data.path,query:{...route.query,page:results.page-1}}">Previous</NuxtLink><span>Page {{results.page}} of {{Math.ceil(results.total/results.pageSize)}}</span><NuxtLink v-if="results.page*results.pageSize<results.total" :to="{path:data.path,query:{...route.query,page:results.page+1}}">Next</NuxtLink></nav>
        <NuxtLink v-if="section==='learn'" class="sk-button sk-button--secondary" to="/resources">Explore resources</NuxtLink>
        <NuxtLink v-if="route.query.q" :to="{path:'/search',query:{q:boundedQuery(route.query.q)}}">Search everywhere</NuxtLink>
      </div>
    </SkSection>
    <section class="story-guide" aria-labelledby="guide-title">
      <h2 id="guide-title">{{story.criteriaTitle}}</h2>
      <div class="method-grid"><article v-for="criterion in story.criteria" :key="criterion[0]"><h3>{{criterion[0]}}</h3><p>{{criterion[1]}}</p></article></div>
    </section>
  </SkContainer>
</template>
<style scoped>
.section-story { padding-block: clamp(3.5rem, 6vw, 6rem); border-bottom: 1px solid var(--sk-border); }
.story-hero { display: grid; align-items: start; gap: clamp(1.75rem, 4vw, 4rem); }
.section-story h1 { font-size: clamp(2.5rem, 5vw, 4.35rem); letter-spacing: -.045em; line-height: 1.12; max-width: 20ch; margin: 0 0 1.5rem; }
.story-intro { max-width: 46rem; color: var(--sk-text-muted); font-size: clamp(1.06rem, 1.8vw, 1.2rem); line-height: 1.75; }
.story-example { background: var(--sk-surface); border: 1px solid var(--sk-border); border-radius: 1rem; padding: clamp(1.5rem, 3vw, 2.5rem); }
.story-example h2, .story-guide > h2 { font-size: clamp(1.5rem, 2.6vw, 2.2rem); letter-spacing: -.035em; line-height: 1.25; margin: 0 0 1rem; }
.story-example p { color: var(--sk-text-muted); line-height: 1.75; margin: 0; }
.story-guide { border-top: 1px solid var(--sk-border); padding-block: clamp(3rem, 5vw, 5rem); }
.method-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(1.25rem, 3vw, 2.5rem); margin-top: 2rem; }
.method-grid article { border-top: 1px solid var(--sk-border); padding-top: 1.5rem; }
.method-grid h3 { font-size: 1.2rem; margin: 0 0 .75rem; }
.method-grid p { line-height: 1.75; color: var(--sk-text-muted); margin: 0; }
.story-actions { margin-block-start: 1.5rem; }
.reference-notice { color: var(--sk-text-muted); border-left: 3px solid var(--sk-border); padding: .65rem 1rem; line-height: 1.5; }
@media (min-width: 60rem) { .story-hero { grid-template-columns: 1.2fr 1fr; } }
@media (max-width: 48rem) { .method-grid { grid-template-columns: 1fr; gap: 1.5rem; } }

.directory-discovery { margin-block:clamp(2rem,4vw,3rem) 3rem; }
.directory-filter-row { display:flex; flex-wrap:wrap; align-items:end; gap:var(--sk-space-4); margin-top:var(--sk-space-4); }
.directory-filter { display:grid; gap:.4rem; min-width:0; max-width:100%; color:var(--sk-heading); font-size:.85rem; font-weight:600; }
.directory-filter select { min-height:var(--sk-control-standard); max-width:100%; min-width: min(12rem, 100%); border:1px solid var(--sk-control-border); background:var(--sk-canvas); border-radius:.6rem; padding:.55rem .75rem; color:var(--sk-heading); font:inherit; cursor:pointer; }
.reset-filters { background:none; border:0; color:var(--sk-action); font:inherit; font-weight:700; cursor:pointer; padding:.6rem; }
.catalogue-status { margin-block-end:var(--sk-space-8); }
.catalogue-status h2 { margin-block-start:0; letter-spacing:-.025em; }
.catalogue-status > p { color:var(--sk-text-muted); }
.catalogue-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,18rem),1fr)); gap:clamp(1.25rem,2.5vw,2rem); margin-block:2rem 3rem; }
.catalogue-grid .sk-card { display:flex; flex-direction:column; gap:.3rem; border:1px solid var(--sk-border); border-radius:1rem; padding:clamp(1.5rem,2.5vw,2.25rem); background:var(--sk-canvas); transition:border-color .18s,transform .18s; }
.catalogue-grid .sk-card:hover { border-color:var(--sk-action); transform:translateY(-2px); }
.catalogue-grid h3 { margin:.25rem 0; font-size:1.25rem; line-height:1.35; }
.catalogue-grid h3 a { color:var(--sk-heading); text-decoration:none; }
.catalogue-grid h3 a:hover { color:var(--sk-action); }
.catalogue-grid .sk-card > p { color:var(--sk-text-muted); line-height:1.55; }
.catalogue-grid .sk-button { align-self:flex-start; margin-block-start:auto; }
.content-kind { align-self:flex-start; background:var(--sk-surface-selected); color:var(--sk-action)!important; font-size:.75rem; font-weight:800; letter-spacing:.04em; padding:.35rem .65rem; border-radius:999px; margin:0; }
.catalogue-status > nav { display:flex; flex-wrap:wrap; gap:1rem; align-items:center; padding-block:1.5rem; }
@media(prefers-reduced-motion:reduce) { .catalogue-grid .sk-card { transition:none; } }

/* D007 featured article is real published content, never a fabricated placeholder. */
.d005-section-articles .section-story{padding-block:clamp(1.5rem,3vw,3rem)}
.d005-section-articles .story-hero{background:#fff3e3;border-radius:1.2rem;padding:clamp(1.25rem,3vw,2.5rem)}
.d005-section-articles .story-example{background:rgba(255,255,255,.7);border-color:rgba(180,83,9,.16)}
.article-featured{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);border:1px solid var(--sk-border);border-radius:1rem;overflow:hidden;margin-block:1.5rem 2.5rem;background:var(--sk-canvas)}
.article-featured-art{display:grid;place-items:center;min-height:13rem;background:#fff3e3;color:#b45309}
.article-featured-content{padding:clamp(1.25rem,3vw,2.5rem);display:flex;flex-direction:column;align-items:flex-start;gap:.75rem;min-width:0}
.article-featured-content h3{font-size:clamp(1.4rem,2.6vw,2rem);line-height:1.25;margin:0}
.article-featured-content h3 a{color:var(--sk-heading);text-decoration:none}
.article-featured-content h3 a:hover{color:var(--sk-action)}
.article-featured-content>p:not(.content-kind){color:var(--sk-text-muted);line-height:1.6;margin:0}
.article-featured-content .sk-button{margin-top:auto}
@media(max-width:40rem){.article-featured{grid-template-columns:minmax(0,1fr)}.article-featured-art{min-height:7rem}.article-featured-content{padding:1.25rem}.d005-section-articles .story-hero{padding:1.25rem}}

.d005-section-articles .article-card-art{display:grid;place-items:center;min-height:7.5rem;border-radius:.75rem;background:#fff3e3;color:#b45309;margin-bottom:.65rem}
@media(max-width:40rem){
.d005-section-articles .catalogue-grid{grid-template-columns:minmax(0,1fr);gap:.75rem}
.d005-section-articles .catalogue-grid .sk-card{display:grid;grid-template-columns:4rem minmax(0,1fr) auto;column-gap:1rem;align-items:center;padding:1rem}
.d005-section-articles .article-card-art{grid-row:1 / span 4;grid-column:1;min-height:4rem;margin:0}
.d005-section-articles .catalogue-grid .sk-card h3{grid-column:2;grid-row:2;font-size:1.05rem}
.d005-section-articles .catalogue-grid .sk-card>p{grid-column:2;margin:.1rem 0}
.d005-section-articles .catalogue-grid .sk-card>p:not(.content-kind){display:none}
.d005-section-articles .catalogue-grid .sk-card>.sk-button{grid-column:3;grid-row:1 / span 4;padding:.65rem;font-size:0;min-width:2.75rem;min-height:2.75rem;align-self:center}
}

.article-category-overview{margin-block:1.5rem 2rem}
.article-category-overview h2{font-size:clamp(1.25rem,2vw,1.6rem);margin:0 0 1rem}
.article-category-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem}
.article-category-tile{display:flex;align-items:center;gap:.85rem;padding:1rem 1.2rem;border:1px solid var(--sk-border);border-radius:.8rem;background:var(--sk-canvas);color:var(--sk-heading);text-decoration:none;min-width:0}
.article-category-tile>span{flex:1;min-width:0;overflow-wrap:anywhere}
.article-category-tile:hover,.article-category-tile:focus-visible{border-color:var(--sk-action)}
.article-category-tile :first-child{color:#b45309}
@media(max-width:40rem){.article-category-grid{grid-template-columns:minmax(0,1fr)}}
</style>
