<script setup lang="ts">
import type { ContentDetailProps } from '../../types/ui'
import type { DetailRequest } from '../../types/discovery'
import {contentPath} from '~~/shared/site/navigation'
const props=defineProps<ContentDetailProps>()
const route=useRoute()
const config=useRuntimeConfig()
const detailNext = {
  articles: { label: 'Explore courses', path: '/learn' },
  careers: { label: 'Find practical projects', path: '/projects' },
  projects: { label: 'Find supporting resources', path: '/resources' },
  webinars: { label: 'Explore learning material', path: '/learn' },
  resources: { label: 'Find a project', path: '/projects' },
  learn: { label: 'Browse learning resources', path: '/resources' },
} as const
const browseLabels = {
  learn: 'Browse all courses',
  articles: 'Browse all articles',
  careers: 'Browse career paths',
  projects: 'Browse all projects',
  webinars: 'View other sessions',
  resources: 'Browse all resources',
} as const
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
const registration=ref('registered' in resolved&&resolved.registered===true)
const registrationPending=ref(false)
const registrationError=ref(false)
async function registerWebinar(){
  if(registrationPending.value||registration.value)return
  registrationPending.value=true;registrationError.value=false
  try{const r=await $fetch('/api/v1/review-webinar-registration',{method:'POST',headers:{'x-skillor-review-action':'1'},body:{publicId:request.publicId}});registration.value=r.registered===true}catch{registrationError.value=true}finally{registrationPending.value=false}
}
useHead({title:resolved.status==='found'?resolved.metadata.title+' | Skillor':'Skillor'})
</script>
<template>
  <SkContainer v-if="resolved.status==='found'"  :width="lesson?'classroom':section==='articles'||section==='careers'?'reading':'focused'">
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
        <div :class="{'sk-editorial':section==='articles'}"><ReferenceBody v-if="'markdown' in resolved&&resolved.markdown" :markdown="resolved.markdown" :show-contents="section==='articles'||section==='careers'"/><template v-else><p v-for="(paragraph,i) in ('body' in resolved?resolved.body:[])" :key="i">{{paragraph}}</p></template></div>
        <template v-if="!lesson&&'modules' in resolved&&resolved.modules.length"><h2 id="curriculum-title" class="curriculum-heading">Course curriculum</h2><p class="sk-caption">{{resolved.modules.length}} modules · {{resolved.modules.reduce((count,m)=>count+m.lessons.length,0)}} lessons</p><NuxtLink v-if="resolved.modules[0]?.lessons[0]" class="sk-button" :to="resolved.modules[0].lessons[0].url">Start with the first lesson <SkillorIcon name="arrow" :size="18" /></NuxtLink><details v-for="m in resolved.modules" :key="m.lessons[0]?.url || m.title" class="curriculum-module" open><summary>{{m.title}} <span>{{m.lessons.length}} lessons</span></summary><ol><li v-for="item in m.lessons" :key="item?.url"><NuxtLink v-if="item" :to="item.url">{{item.title}}</NuxtLink></li></ol></details></template>
        <template v-if="!lesson&&'related' in resolved && resolved.related.length"><h2>{{section==='learn'?'Suggested courses':section==='articles'?'Suggested reads':'Related '+section}}</h2><ul><li v-for="item in resolved.related" :key="item?.url"><NuxtLink v-if="item" :to="item.url">{{item.title}}</NuxtLink></li></ul></template>
        <details v-if="'notesMarkdown' in resolved&&resolved.notesMarkdown" class="learning-practice"><summary>Lesson notes</summary><ReferenceBody :markdown="resolved.notesMarkdown"/></details><section v-if="'hasSolution' in resolved&&resolved.hasSolution" class="learning-practice"><h2>Suggested approach</h2><details v-if="account&&resolved.solutionMarkdown"><summary>Reveal suggested approach</summary><ReferenceBody :markdown="resolved.solutionMarkdown"/></details><NuxtLink v-else class="sk-button sk-button--secondary" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to view suggested approach</NuxtLink></section><template v-if="'hasPractice' in resolved&&resolved.hasPractice"><D005Practice v-if="account" :key="request.publicId" :public-id="request.publicId" :questions="resolved.questions"/><NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to practise</NuxtLink></template>
        <section v-if="section==='webinars'&&'registrationAvailable' in resolved" class="learning-practice"><h2>{{resolved.cancelled?'Cancelled session':resolved.eventStatus==='previous'?'Previous session':'Participation'}}</h2><p v-if="'startsAt' in resolved&&resolved.startsAt&&resolved.timeZone"><time :datetime="resolved.startsAt">{{new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:resolved.timeZone}).format(new Date(resolved.startsAt))}}</time> ({{resolved.timeZone}})</p><p>Simulated development session only. No real meeting or recording is advertised.</p><template v-if="resolved.registrationAvailable"><p v-if="registration" role="status">Test registration confirmed. There is no live meeting link for this reference session.</p><SkButton v-else-if="account" :disabled="registrationPending" @click="registerWebinar">{{registrationPending?'Registering…':'Register for reference session'}}</SkButton><NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to register</NuxtLink><p v-if="registrationError" role="alert">Registration could not be completed. Please retry.</p></template></section>
        <nav v-if="lesson&&'previous' in resolved&&(resolved.previous||resolved.next)" aria-label="Lesson navigation" class="lesson-navigation"><NuxtLink v-if="resolved.previous" class="sk-button sk-button--secondary" :to="resolved.previous.url">Previous: {{resolved.previous.title}}</NuxtLink><NuxtLink v-if="resolved.next" class="sk-button" :to="resolved.next.url">Next: {{resolved.next.title}} <SkillorIcon name="arrow" :size="18" /></NuxtLink><NuxtLink v-else-if="courseLink" class="sk-button" :to="courseLink">Return to course</NuxtLink></nav>
        <template v-if="'download' in resolved && resolved.download">
          <a v-if="account" class="sk-button" :href="'/api/v1/review-download?id='+request.publicId">Download CSV <SkillorIcon name="download" :size="20"/></a>
          <NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to download</NuxtLink>
        </template>
      </SkCard></div>
      <div v-if="!lesson" class="sk-cta-panel detail-next-step">
        <div><h2>Continue exploring</h2><p>Find more material to deepen your understanding or put it into practice.</p></div>
        <div class="sk-cta-actions">
          <NuxtLink class="sk-button" :to="detailNext[section].path">{{detailNext[section].label}} <SkillorIcon name="arrow" :size="18" /></NuxtLink>
          <NuxtLink class="sk-button sk-button--secondary" :to="'/'+section">{{browseLabels[section]}}</NuxtLink>
        </div>
      </div>
      <NuxtLink v-else-if="courseLink" class="back-link" :to="courseLink">Back to course overview</NuxtLink>
    </SkSection>
  </SkContainer>
</template>
<style scoped>
.detail-breadcrumb { margin-block:0 1.5rem; font-size:.9rem; }
.detail-content { max-inline-size:100%; min-inline-size:0; }
.detail-main { border:1px solid var(--sk-border); border-radius:1.25rem; background:white; padding:clamp(1.75rem,4vw,3.25rem); box-shadow:0 .6rem 2rem rgb(24 36 60 / .035); }
.detail-main :deep(h2) { font-size:clamp(1.35rem,2.3vw,1.85rem); letter-spacing:-.03em; margin-block:2.5rem 1.25rem; }
.detail-main :deep(p) { line-height:1.75; }
.back-link { display:inline-flex; margin-block-start:2rem; font-weight:700; text-decoration:none; }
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
.detail-next-step { margin-block-start: 2rem; }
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
</style>
