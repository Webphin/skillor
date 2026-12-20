<script setup lang="ts">
import type { ClosingCtaContent, ContentDetailProps } from '../../types/ui'
import type { DetailRequest } from '../../types/discovery'
import {contentPath} from '~~/shared/site/navigation'
const props=defineProps<ContentDetailProps>()
const route=useRoute()
const config=useRuntimeConfig()
const account=useState<boolean>('review-account',()=>false)
const value=(v:unknown)=>typeof v==='string'?v:''
const request:DetailRequest=props.lesson?{section:props.section,publicId:value(route.params.lessonPublicId),slug:value(route.params.lessonSlug),coursePublicId:value(route.params.coursePublicId),courseSlug:value(route.params.courseSlug)}:{section:props.section,publicId:value(route.params.publicId??route.params.coursePublicId),slug:value(route.params.slug??route.params.courseSlug)}
const courseLink=props.lesson&&request.coursePublicId&&request.courseSlug?contentPath('learn',request.coursePublicId,request.courseSlug):null
const {data,error}=await useFetch('/api/v1/discovery-detail',{query:request})
if(error.value)throw createError({statusCode:error.value.statusCode===404?404:503,statusMessage:error.value.statusCode===404?'Page not found':'Content temporarily unavailable'})
const resolved=data.value
if(!resolved)throw createError({statusCode:503,statusMessage:'Content temporarily unavailable'})
if(resolved.status==='not-found')throw createError({statusCode:404,statusMessage:'Page not found'})
if(resolved.status==='redirect')await navigateTo(resolved.location,{redirectCode:301})
if(resolved.status==='sign-in')await navigateTo({path:'/sign-in',query:{returnTo:resolved.returnTo}})
const {data:session}=await useFetch('/api/v1/review-session',{key:'review-account-status'})
if(session.value)account.value=session.value.signedIn
function publishedDate(value:string|null){if(!value)return '';const date=new Date(value);return Number.isFinite(date.getTime())?new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(date):''}
function sourceHostname(url:string){try{return new URL(url).hostname}catch{return ''}}
const articleShareStatus=ref('')
async function shareArticle(){
  if(props.section!=='articles'||resolved?.status!=='found')return
  try{
    await navigator.clipboard.writeText(window.location.href)
    articleShareStatus.value='Link copied'
  }catch{
    articleShareStatus.value='Copy the address from your browser to share this article.'
  }
}
const registration=ref('registered' in resolved&&resolved.registered===true)
const registrationPending=ref(false)
const registrationError=ref(false)
async function registerWebinar(){
  if(registrationPending.value||registration.value)return
  registrationPending.value=true;registrationError.value=false
  try{const r=await $fetch('/api/v1/review-webinar-registration',{method:'POST',headers:{'x-skillor-review-action':'1'},body:{publicId:request.publicId}});registration.value=r.registered===true}catch{registrationError.value=true}finally{registrationPending.value=false}
}
const nextSteps = {
  learn: { title: 'Find a learning path that fits your goals.', description: 'Explore other course outlines and choose a subject with learning material that matches your interests.', label: 'Browse courses', to: '/learn' },
  articles: { title: 'Go deeper into the subject.', description: 'Build on the ideas you have explored with structured lessons and practical examples.', label: 'Explore courses', to: '/learn' },
  careers: { title: 'Start developing the skills that matter.', description: 'Explore practical problems to apply your knowledge and learn more about the work involved in different roles.', label: 'Explore projects', to: '/projects' },
  projects: { title: 'Prepare for the practical work.', description: 'Find supporting guides, worksheets and templates that can help you approach your next project.', label: 'Browse resources', to: '/resources' },
  webinars: { title: 'Keep exploring learning sessions.', description: 'Discover other session details and topics that match your interests.', label: 'View other sessions', to: '/webinars' },
  resources: { title: 'Put a resource to practical use.', description: 'Explore a project and use appropriate supporting materials to organise your work.', label: 'Find a project', to: '/projects' },
} as const
const closingContent = computed<ClosingCtaContent>(() => {
  if (resolved.status !== 'found') return nextSteps[props.section]
  if (props.lesson) {
    if ('next' in resolved && resolved.next) return {
      title: 'Ready for your next lesson?',
      description: 'Continue your learning with ' + resolved.next.title + '.',
      label: 'Continue to next lesson',
      to: resolved.next.url,
    }
    if (courseLink) return {
      title: 'Review what you’ve learned.',
      description: 'Return to the course overview to revisit its lessons and consolidate your understanding.',
      label: 'Return to course',
      to: courseLink,
    }
  }
  if (props.section === 'learn' && 'modules' in resolved) {
    const firstLesson = resolved.modules.flatMap(module => module.lessons)[0]
    if (firstLesson) return {
      title: 'Ready to start learning?',
      description: 'Begin with ' + firstLesson.title + ' and work through the course at your own pace.',
      label: 'Start learning',
      to: firstLesson.url,
    }
  }
  if (props.section === 'resources' && 'download' in resolved && resolved.download) return {
    title: 'Take this resource into your own work.',
    description: 'Download the available worksheet and use it to explore the problem in your own context.',
    label: account.value ? 'Download CSV' : 'Sign in to download',
    to: account.value ? '/api/v1/review-download?id=' + request.publicId : '/sign-in?' + new URLSearchParams({ returnTo: route.fullPath }),
  }
  if (props.section === 'webinars' && 'registrationAvailable' in resolved && resolved.registrationAvailable && !registration.value) return {
    title: 'Interested in this session?',
    description: 'Review the session information and its participation requirements before registering.',
    label: 'View registration details',
    to: '#session-participation',
  }
  return nextSteps[props.section]
})
useHead({title:resolved.status==='found'?resolved.metadata.title+' | Skillor':'Skillor'})
</script>
<template>
  <div v-if="resolved.status === 'found'">
  <SkContainer :width="lesson?'classroom':section==='articles'||section==='careers'?'reading':'focused'">
    <SkSection heading-level="h1" heading-id="content-title" :title="resolved.metadata.title" :description="resolved.metadata.summary">
      <div class="detail-breadcrumb"><SkBreadcrumb :items="resolved.breadcrumbs"/></div>
      <p v-if="config.public.reviewPublicOnly||config.public.reviewAuth" class="sk-caption">Development reference content</p>
      <div class="detail-content" :class="{'classroom-layout':lesson}"><aside v-if="lesson&&'modules' in resolved&&resolved.modules.length" class="classroom-sidebar"><nav aria-label="Course curriculum"><NuxtLink v-if="courseLink" :to="courseLink">Back to course</NuxtLink><details open><summary>Course curriculum</summary><section v-for="m in resolved.modules" :key="m.lessons[0]?.url || m.title"><h2>{{m.title}}</h2><ul><li v-for="item in m.lessons" :key="item.url"><NuxtLink :to="item.url" :aria-current="item.url===route.path?'page':undefined">{{item.title}}</NuxtLink></li></ul></section></details></nav></aside><SkCard class="detail-main">
        <p v-if="'language' in resolved&&(resolved.language||resolved.level||resolved.format)" class="sk-caption">{{[resolved.language,resolved.level,resolved.format].filter(Boolean).join(' · ')}}</p>
        <div v-if="!lesson && 'modules' in resolved && resolved.modules[0]?.lessons[0]" class="sk-cta-actions detail-hero-actions">
          <NuxtLink class="sk-button sk-button--prominent" :to="resolved.modules[0].lessons[0].url">Start learning <SkillorIcon name="arrow" :size="20" /></NuxtLink>
          <a class="sk-button sk-button--secondary" href="#curriculum-title">View course curriculum</a>
        </div>
        <figure v-if="'illustration' in resolved && (resolved.illustration==='finance'||resolved.illustration==='marketing')" class="reference-illustration"><EducationalIllustration :concept="resolved.illustration"/><figcaption>Illustrative learning diagram</figcaption></figure>
        <div :class="{'sk-editorial':section==='articles'}"><div v-if="section==='articles'" class="article-reading-meta"><p v-if="'articleCategories' in resolved&&resolved.articleCategories.length" class="sk-caption">{{resolved.articleCategories.join(' · ')}}</p><p v-if="'articlePublishedAt' in resolved&&resolved.articlePublishedAt" class="sk-caption">Published {{publishedDate(resolved.articlePublishedAt)}}</p><p v-if="'readingMinutes' in resolved&&resolved.readingMinutes" class="sk-caption">{{resolved.readingMinutes}} min read</p><button type="button" class="article-share" @click="shareArticle">Share article</button><span v-if="articleShareStatus" class="sk-caption" role="status">{{articleShareStatus}}</span></div><ReferenceBody v-if="'markdown' in resolved&&resolved.markdown" :markdown="resolved.markdown" :show-contents="section==='articles'||section==='careers'"/><template v-else><p v-for="(paragraph,i) in ('body' in resolved?resolved.body:[])" :key="i">{{paragraph}}</p></template></div>
        <section v-if="section==='articles'&&'articleReferences' in resolved&&resolved.articleReferences.length" class="article-references" aria-labelledby="article-references-title"><h2 id="article-references-title">References and further reading</h2><ol><li v-for="(reference,index) in resolved.articleReferences" :key="reference.url" :id="'article-source-'+(index+1)"><a :href="reference.url" target="_blank" rel="noopener noreferrer">{{reference.label}}</a><span class="sk-caption"> · {{sourceHostname(reference.url)}}</span><details class="article-source-preview"><summary>Source details</summary><p class="sk-caption">Source {{index+1}} · {{sourceHostname(reference.url)}}</p><p><a :href="reference.url" target="_blank" rel="noopener noreferrer">{{reference.url}}</a></p><p class="sk-caption">External source. Its contents and availability are controlled by the publisher.</p></details></li></ol></section><template v-if="!lesson&&'modules' in resolved&&resolved.modules.length"><h2 id="curriculum-title" class="curriculum-heading">Course curriculum</h2><p class="sk-caption">{{resolved.modules.length}} modules · {{resolved.modules.reduce((count,m)=>count+m.lessons.length,0)}} lessons</p><NuxtLink v-if="resolved.modules[0]?.lessons[0]" class="sk-button" :to="resolved.modules[0].lessons[0].url">Start with the first lesson <SkillorIcon name="arrow" :size="18" /></NuxtLink><details v-for="m in resolved.modules" :key="m.lessons[0]?.url || m.title" class="curriculum-module" open><summary>{{m.title}} <span>{{m.lessons.length}} lessons</span></summary><ol><li v-for="item in m.lessons" :key="item?.url"><NuxtLink v-if="item" :to="item.url">{{item.title}}</NuxtLink></li></ol></details></template>
        <section v-if="!lesson&&'related' in resolved && resolved.related.length" class="detail-related" aria-labelledby="related-content-title"><h2 id="related-content-title">{{section==='learn'?'Suggested courses':section==='articles'?'Continue exploring articles':'Related '+section}}</h2><div v-if="section==='articles'" class="article-related-grid"><article v-for="item in resolved.related" :key="item.url" class="article-related-card"><div class="article-related-art" aria-hidden="true"><SkillorIcon name="learning" :size="28"/></div><h3><NuxtLink :to="item.url">{{item.title}}</NuxtLink></h3><p>{{item.summary}}</p><NuxtLink :to="item.url" class="article-related-action">Read article <SkillorIcon name="arrow" :size="18"/></NuxtLink></article></div><ul v-else><li v-for="item in resolved.related" :key="item.url"><NuxtLink :to="item.url">{{item.title}}</NuxtLink></li></ul></section>
        <details v-if="'notesMarkdown' in resolved&&resolved.notesMarkdown" class="learning-practice"><summary>Lesson notes</summary><ReferenceBody :markdown="resolved.notesMarkdown"/></details><section v-if="'hasSolution' in resolved&&resolved.hasSolution" class="learning-practice"><h2>Suggested approach</h2><details v-if="account&&resolved.solutionMarkdown"><summary>Reveal suggested approach</summary><ReferenceBody :markdown="resolved.solutionMarkdown"/></details><NuxtLink v-else class="sk-button sk-button--secondary" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to view suggested approach</NuxtLink></section><template v-if="'hasPractice' in resolved&&resolved.hasPractice"><D005Practice v-if="account" :key="request.publicId" :public-id="request.publicId" :questions="resolved.questions"/><NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to practise</NuxtLink></template>
        <section v-if="section==='webinars'&&'registrationAvailable' in resolved" id="session-participation" class="learning-practice"><h2>{{resolved.cancelled?'Cancelled session':resolved.eventStatus==='previous'?'Previous session':'Participation'}}</h2><p v-if="'startsAt' in resolved&&resolved.startsAt&&resolved.timeZone"><time :datetime="resolved.startsAt">{{new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:resolved.timeZone}).format(new Date(resolved.startsAt))}}</time> ({{resolved.timeZone}})</p><p>Simulated development session only. No real meeting or recording is advertised.</p><template v-if="resolved.registrationAvailable"><p v-if="registration" role="status">Test registration confirmed. There is no live meeting link for this reference session.</p><SkButton v-else-if="account" :disabled="registrationPending" @click="registerWebinar">{{registrationPending?'Registering…':'Register for reference session'}}</SkButton><NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to register</NuxtLink><p v-if="registrationError" role="alert">Registration could not be completed. Please retry.</p></template></section>
        <nav v-if="lesson&&'previous' in resolved&&(resolved.previous||resolved.next)" aria-label="Lesson navigation" class="lesson-navigation"><NuxtLink v-if="resolved.previous" class="sk-button sk-button--secondary" :to="resolved.previous.url">Previous: {{resolved.previous.title}}</NuxtLink><NuxtLink v-if="resolved.next" class="sk-button" :to="resolved.next.url">Next: {{resolved.next.title}} <SkillorIcon name="arrow" :size="18" /></NuxtLink><NuxtLink v-else-if="courseLink" class="sk-button" :to="courseLink">Return to course</NuxtLink></nav>
        <template v-if="'download' in resolved && resolved.download">
          <a v-if="account" class="sk-button" :href="'/api/v1/review-download?id='+request.publicId">Download CSV <SkillorIcon name="download" :size="20"/></a>
          <NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to download</NuxtLink>
        </template>
      </SkCard></div>
    </SkSection>
  </SkContainer>
  <AppClosingCta :content="closingContent" />
  </div>
</template>
<style scoped>
.detail-breadcrumb { margin-block:0 1.5rem; font-size:.9rem; }
.detail-content { max-inline-size:100%; min-inline-size:0; }
.detail-main { border:1px solid var(--sk-border); border-radius:1.25rem; background:white; padding:clamp(1.75rem,4vw,3.25rem); box-shadow:0 .6rem 2rem rgb(24 36 60 / .035); }
.detail-main :deep(h2) { font-size:clamp(1.35rem,2.3vw,1.85rem); letter-spacing:-.03em; margin-block:2.5rem 1.25rem; }
.detail-main :deep(p) { line-height:1.75; }
.detail-main li { margin-block:.65rem; }
.reference-illustration { max-width:26rem; margin:0 auto 2rem; text-align:center; }
.reference-illustration figcaption { font-size:var(--sk-type-secondary); color:var(--sk-text-muted); }
.curriculum-heading { border-block-start:1px solid var(--sk-border); padding-block-start:2rem; }
.curriculum-module { border:1px solid var(--sk-border); border-radius:.75rem; margin-block:1rem; overflow:hidden; }
.curriculum-module summary { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:1.25rem 1.5rem; background:var(--sk-surface); font-weight:800; cursor:pointer; }
.curriculum-module summary span { font-size:.8rem; color:var(--sk-text-muted); font-weight:600; white-space:nowrap; }
.curriculum-module ol { margin:0; padding:1rem 1.5rem 1rem 3rem; }
.curriculum-module li a { text-decoration:none; }
.learning-practice,.lesson-navigation { margin-block-start:2rem; border-block-start:1px solid var(--sk-border); padding-block-start:1.5rem; }
.lesson-navigation { display:flex; flex-wrap:wrap; justify-content:space-between; gap:1rem; }
.lesson-navigation a { min-inline-size: 0; }
.detail-hero-actions { margin-block: 1.5rem 2rem; }
.classroom-layout { display:grid; grid-template-columns:minmax(14rem,19rem) minmax(0,1fr); gap:clamp(1.5rem,3vw,3rem); align-items:start; min-inline-size:0; }
.classroom-layout>* { min-inline-size:0; max-inline-size:100%; }
.classroom-sidebar { overflow-wrap:anywhere; padding:1.25rem; background:var(--sk-surface); border:1px solid var(--sk-border); border-radius:1rem; position:sticky; top:calc(var(--sk-header-height) + 1rem); max-height:calc(100vh - var(--sk-header-height) - 2rem); overflow-y:auto; }
.classroom-sidebar h2 { font-size:1rem; margin-block:1rem .5rem; }
.classroom-sidebar summary { cursor:pointer; font-weight:800; margin-block:1rem; }
.classroom-sidebar ul { padding-inline-start:1.1rem; }
.classroom-sidebar li { margin-block:.5rem; }
.classroom-sidebar a { text-decoration:none; }
.classroom-sidebar a[aria-current=page] { font-weight:800; color:var(--sk-action); }
@media(max-width:48rem) { .classroom-layout { grid-template-columns:minmax(0,1fr); } .classroom-sidebar { position:static; max-height:none; } .detail-main { padding:1.25rem; } }
.article-reading-meta{display:flex;align-items:center;flex-wrap:wrap;gap:.75rem 1.25rem;margin-block-end:1.25rem}
.article-reading-meta p{margin:0}
.article-share{border:1px solid var(--sk-border);border-radius:.6rem;background:transparent;color:var(--sk-action);padding:.55rem .9rem;font:inherit;font-weight:600;cursor:pointer}
.article-share:focus-visible{outline:2px solid var(--sk-action);outline-offset:3px}

.article-related-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem}
.article-related-card{border:1px solid var(--sk-border);border-radius:.85rem;padding:1.1rem;display:flex;flex-direction:column;gap:.65rem;min-width:0}
.article-related-art{display:grid;place-items:center;min-height:5rem;border-radius:.65rem;background:#fff3e3;color:#b45309}
.article-related-card h3{font-size:1.1rem;line-height:1.4;margin:0;overflow-wrap:anywhere}
.article-related-card h3 a{color:var(--sk-heading);text-decoration:none}
.article-related-card p{font-size:.9rem;color:var(--sk-text-muted);line-height:1.5;margin:0}
.article-related-action{display:flex;align-items:center;gap:.5rem;margin-top:auto;color:var(--sk-action);font-weight:600;text-decoration:none}
@media(max-width:48rem){.article-related-grid{grid-template-columns:minmax(0,1fr)}}
</style>
