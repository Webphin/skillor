<script setup lang="ts">
import type { SectionDirectoryProps } from '../../types/ui'
import { sectionFor, boundedQuery } from '~~/shared/site/navigation'
import { normalizeSearch } from '~~/shared/site/discovery'
const props = defineProps<SectionDirectoryProps>()
const stories = {"learn":{"eyebrow":"Learn with purpose","headline":"Understand the idea. Practise the skill. Build confidence.","intro":"Learning is not simply finishing lessons. Build understanding, explore examples, practise deliberately and connect what you know to what you can do.","principles":["Build foundations","Work through examples","Apply what you learn"]},"articles":{"eyebrow":"Ideas worth understanding","headline":"Read to understand, not just to collect information.","intro":"Explore ideas, explanations and perspectives that help you make sense of business, work and the world around you.","principles":["Ask better questions","Connect concepts","Think critically"]},"careers":{"eyebrow":"Explore possibilities","headline":"Understand the work before choosing the path.","intro":"A career is more than a job title. Discover what professionals actually do, which skills matter and what questions to ask before choosing a direction.","principles":["Explore real responsibilities","Identify relevant skills","Make informed choices"]},"projects":{"eyebrow":"Learn by doing","headline":"Turn understanding into practical work.","intro":"Projects invite you to solve problems, make decisions and reflect on results. Practise applying concepts in realistic situations.","principles":["Define the challenge","Make practical decisions","Reflect and improve"]},"webinars":{"eyebrow":"Learn together","headline":"Make room for discussion and new perspectives.","intro":"Workshops and learning sessions bring concepts to life through examples, questions and shared exploration.","principles":["Come with questions","Explore examples","Continue learning afterwards"]},"resources":{"eyebrow":"Tools for learning","headline":"Find materials that help you take the next step.","intro":"A useful guide, worksheet or template can turn a difficult task into a manageable one. Choose materials that support your learning and adapt them thoughtfully.","principles":["Choose the right tool","Adapt it to your context","Build on the result"]}} as const
const story = computed(() => stories[props.section])
const editorial = {"learn":{"question":"Where should I begin?","answer":"Start with a subject you want to understand, not a course you feel pressured to finish. Read the course outline, check the level and prerequisites, and decide what you want to be able to explain or do afterward.","heading":"A useful way to learn","steps":[["Understand","Build a clear mental model of the concept. Pause to explain it in your own words before moving on."],["Examine","Study examples and ask why a method works, where it applies and when it may fail."],["Practise","Use questions, exercises or projects to test understanding, then revisit the gaps you discover."]],"closing":"Courses are a starting point. Articles can deepen a concept, projects help you practise, and resources support the work.","links":[["Read articles","/articles"],["Try projects","/projects"],["Use resources","/resources"]]},"articles":{"question":"What makes an article worth reading?","answer":"A useful article helps you answer a question or reconsider an assumption. Look for a clear argument, relevant examples and an explanation of why the subject matters beyond its headline.","heading":"Read with a purpose","steps":[["Explore the idea","Start with a question about business, learning, work or a concept you encounter."],["Examine the reasoning","Separate observations from interpretations. Consider evidence, assumptions and alternative explanations."],["Carry the insight forward","Summarise what changed in your understanding and identify a related concept worth exploring."]],"closing":"Reading can open a path into deeper study, practical projects or career exploration.","links":[["Explore courses","/learn"],["Apply ideas in projects","/projects"],["Explore careers","/careers"]]},"careers":{"question":"How do I explore a career without guessing?","answer":"Begin with the work itself. A title can hide very different responsibilities across organisations. Investigate typical tasks, the problems professionals solve and the knowledge they use before comparing qualifications or job routes.","heading":"Explore a role thoughtfully","steps":[["Understand the work","Look at responsibilities, working contexts and the decisions people in the role make."],["Map the capabilities","Identify foundational knowledge, technical abilities and communication or judgement skills."],["Test your interest","Try a related project, read a practical case and reflect on which tasks you find meaningful."]],"closing":"A career profile is a guide for investigation, not a promise of employment or a substitute for your own research.","links":[["Build skills","/learn"],["Try a project","/projects"],["Read perspectives","/articles"]]},"projects":{"question":"Why learn through projects?","answer":"A project requires you to choose an approach, work within constraints and explain the outcome. That is different from recognising the right answer in a lesson: it makes your reasoning visible.","heading":"From problem to reflection","steps":[["Frame the challenge","Define the situation, available information, constraints and what success could look like."],["Work through decisions","Break the problem into steps, record assumptions and compare possible approaches."],["Review the result","Explain what worked, what remains uncertain and what you would improve next time."]],"closing":"Use courses to build the foundations and resources to support the work. A useful project need not be large to teach something important.","links":[["Learn the foundations","/learn"],["Find practical resources","/resources"],["Read related ideas","/articles"]]},"webinars":{"question":"What should I expect from a learning session?","answer":"A useful session creates space to understand a topic through examples, discussion and questions. Check the session description, timing and format before deciding whether it matches what you want to learn.","heading":"Make the most of a session","steps":[["Before","Identify one or two questions and review any recommended introductory material."],["During","Follow the examples, note decisions and ask about unclear assumptions where interaction is available."],["After","Summarise key ideas, revisit available materials and practise something you learned."]],"closing":"Upcoming and previous sessions appear below when published. Availability of recordings, speakers and participation depends on each individual session.","links":[["Prepare with articles","/articles"],["Explore courses","/learn"],["Find resources","/resources"]]},"resources":{"question":"When is a resource actually useful?","answer":"A worksheet, guide or template should help you think, organise information or complete a task. It is not a substitute for understanding the problem or checking whether the material fits your situation.","heading":"Choose, use and review","steps":[["Choose deliberately","Identify the task first, then select a resource whose purpose and format match it."],["Adapt with care","Use prompts, examples or structure as support. Replace assumptions with information relevant to your context."],["Check the outcome","Review completeness, accuracy and what the finished work teaches you about the next step."]],"closing":"Resources work best alongside explanations, guided learning and practical challenges rather than as isolated downloads.","links":[["Explore learning","/learn"],["Try a project","/projects"],["Read articles","/articles"]]}} as const
const guide = computed(() => editorial[props.section])
const route = useRoute()
const data = computed(() => sectionFor(props.section))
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
    <section class="section-story" aria-labelledby="story-title"><p class="story-eyebrow">{{story.eyebrow}}</p><h1 id="story-title">{{story.headline}}</h1><p class="story-intro">{{story.intro}}</p><div class="story-context"><div class="story-question"><h2>{{guide.question}}</h2><p>{{guide.answer}}</p></div><div class="story-method"><h2>{{guide.heading}}</h2><div class="method-grid"><article v-for="(step,index) in guide.steps" :key="step[0]"><span class="method-marker" aria-hidden="true"></span><h3>{{step[0]}}</h3><p>{{step[1]}}</p></article></div></div><div class="story-connections"><p>{{guide.closing}}</p><nav aria-label="Continue exploring"><NuxtLink v-for="link in guide.links" :key="link[1]" :to="link[1]">{{link[0]}} <SkillorIcon name="arrow" :size="16"/></NuxtLink></nav></div></div><a class="story-link" href="#directory-title">Browse {{data.label.toLowerCase()}} <SkillorIcon name="arrow" :size="18"/></a></section>
    <SkSection heading-level="h2" heading-id="directory-title" :title="data.title" :description="data.description">
      <div class="directory-discovery">
        <form class="directory-search" role="search" @submit.prevent="search">
          <label class="visually-hidden" for="section-query">Search {{data.label}}</label>
          <SkillorIcon name="search" :size="22"/>
          <input id="section-query" v-model="query" type="search" maxlength="120" :placeholder="'Search '+data.label.toLowerCase()+'…'"/>
          <button type="submit" class="directory-submit">Search</button>
        </form>
        <div class="directory-filter-row">
          <div v-if="results?.status==='ready'&&results.categories?.length" class="category-filters" role="group" aria-label="Filter by category">
            <button type="button" :class="{selected:!category}" :aria-pressed="!category" @click="category='';search()">All categories</button>
            <button v-for="c in results.categories" :key="c" type="button" :class="{selected:category===c}" :aria-pressed="category===c" @click="category=c;search()">{{c}}</button>
          </div>
          <div v-if="section==='webinars'" class="category-filters" role="group" aria-label="Filter by session status">
            <button v-for="option in [{value:'',label:'All sessions'},{value:'upcoming',label:'Upcoming'},{value:'previous',label:'Previous'}]" :key="option.value" type="button" :class="{selected:eventStatus===option.value}" :aria-pressed="eventStatus===option.value" @click="eventStatus=option.value;search()">{{option.label}}</button>
          </div>
          <button v-if="query||category||eventStatus" class="reset-filters" type="button" @click="reset">Clear filters</button>
        </div>
      </div>
      
      <div class="catalogue-status">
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
      </div>
    </SkSection>
  </SkContainer>
</template>
<style scoped>
.section-story { padding-block:clamp(3.5rem,7vw,7rem) clamp(3rem,5vw,5rem); border-bottom:1px solid var(--sk-border); }
.story-eyebrow { color:var(--sk-action); font-weight:800; font-size:.8rem; letter-spacing:.12em; text-transform:uppercase; margin:0 0 1.5rem; }
.section-story h1 { font-size:clamp(2.4rem,5vw,4.5rem); letter-spacing:-.055em; line-height:1.12; max-width:19ch; margin:0 0 1.5rem; }
.story-intro { max-width:46rem; color:var(--sk-text-muted); font-size:clamp(1.1rem,1.8vw,1.3rem); line-height:1.75; }
.story-context { display:grid; gap:clamp(3rem,6vw,5rem); margin-block:clamp(3rem,6vw,5rem) 2rem; }
.story-question { max-width:48rem; border-left:3px solid var(--sk-action); padding-left:clamp(1.25rem,3vw,2rem); }
.story-question h2,.story-method>h2 { font-size:clamp(1.6rem,3vw,2.5rem); letter-spacing:-.04em; margin:0 0 1rem; line-height:1.2; }
.story-question p,.story-connections>p { color:var(--sk-text-muted); font-size:clamp(1rem,1.5vw,1.15rem); line-height:1.8; max-width:48rem; }
.method-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:clamp(1.25rem,3vw,3rem); margin-top:2rem; }
.method-grid article { border-top:1px solid var(--sk-border); padding-top:1.5rem; }
.method-marker { display:block; width:1.5rem; height:.25rem; background:var(--sk-action); border-radius:1rem; margin-bottom:1.5rem; }
.method-grid h3 { font-size:1.25rem; margin:0 0 .8rem; }
.method-grid p { line-height:1.75; color:var(--sk-text-muted); margin:0; }
.story-connections { background:var(--sk-surface); border-radius:1rem; padding:clamp(1.5rem,3vw,2.5rem); }
.story-connections nav { display:flex; flex-wrap:wrap; gap:1rem 2rem; margin-top:1.5rem; }
.story-connections a { display:inline-flex; align-items:center; gap:.4rem; color:var(--sk-action); text-decoration:none; font-weight:700; }
.story-link { display:inline-flex; align-items:center; gap:.6rem; color:var(--sk-action); font-weight:800; text-decoration:none; padding:.75rem 0; }
@media(max-width:48rem) { .method-grid { grid-template-columns:1fr; gap:1.5rem; } .story-context { gap:2.5rem; } }

.directory-discovery { margin-block:clamp(2rem,4vw,3rem) 3rem; }
.directory-search { display:flex; align-items:center; gap:.85rem; max-width:54rem; border:1px solid var(--sk-border); border-radius:1rem; padding:.45rem .5rem .45rem 1.1rem; background:white; min-height:3.75rem; }
.directory-search:focus-within { border-color:var(--sk-action); outline:2px solid var(--sk-surface-selected); }
.directory-search input { flex:1; min-width:0; border:0; outline:0; font:inherit; font-size:1rem; background:transparent; }
.directory-submit { border:0; border-radius:.65rem; background:var(--sk-action); color:white; padding:.75rem 1.25rem; min-height:2.75rem; font:inherit; font-weight:800; cursor:pointer; }
.directory-filter-row { display:flex; flex-wrap:wrap; align-items:center; gap:1rem; margin-top:1.5rem; }
.category-filters { display:flex; gap:.5rem; flex-wrap:wrap; }
.category-filters button { background:white; border:1px solid var(--sk-border); border-radius:999px; padding:.6rem 1rem; color:var(--sk-heading); font:inherit; font-size:.88rem; cursor:pointer; }
.category-filters button.selected { background:var(--sk-heading); color:white; border-color:var(--sk-heading); }
.reset-filters { background:none; border:0; color:var(--sk-action); font:inherit; font-weight:700; cursor:pointer; padding:.6rem; }
.visually-hidden { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; }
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
@media(max-width:35rem) { .directory-search { gap:.4rem; padding-left:.75rem; }.directory-submit { padding:.65rem .8rem; } }
@media(prefers-reduced-motion:reduce) { .catalogue-grid .sk-card { transition:none; } }
</style>
