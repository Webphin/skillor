<script setup lang="ts">
import type { DetailRequest } from '~~/shared/site/discovery'
import type { SectionKey } from '~~/shared/site/navigation'
const props=defineProps<{section:SectionKey;lesson?:boolean}>()
const route=useRoute()
const config=useRuntimeConfig()
const account=useState<boolean>('review-account',()=>false)
const value=(v:unknown)=>typeof v==='string'?v:''
const request:DetailRequest=props.lesson?{section:props.section,publicId:value(route.params.lessonPublicId),slug:value(route.params.lessonSlug),coursePublicId:value(route.params.coursePublicId),courseSlug:value(route.params.courseSlug)}:{section:props.section,publicId:value(route.params.publicId??route.params.coursePublicId),slug:value(route.params.slug??route.params.courseSlug)}
const {data}=await useFetch('/api/v1/discovery-detail',{query:request})
const resolved=data.value
if(!resolved||resolved.status==='not-found')throw createError({statusCode:404,statusMessage:'Page not found'})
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
const practiceResponse=ref('')
const practiceDone=ref(false)
useHead({title:resolved.status==='found'?resolved.metadata.title+' | Skillor':'Skillor'})
</script>
<template>
  <SkContainer v-if="resolved.status==='found'" width="focused">
    <SkSection heading-level="h1" heading-id="content-title" :title="resolved.metadata.title" :description="resolved.metadata.summary">
      <SkBreadcrumb :items="resolved.breadcrumbs"/>
      <p v-if="config.public.reviewPublicOnly||config.public.reviewAuth" class="sk-caption">Development reference content</p>
      <SkCard>
        <figure v-if="'illustration' in resolved && (resolved.illustration==='finance'||resolved.illustration==='marketing')" class="reference-illustration"><EducationalIllustration :concept="resolved.illustration"/><figcaption>Illustrative learning diagram</figcaption></figure>
        <div :class="{'sk-editorial':section==='articles'}"><ReferenceBody v-if="'markdown' in resolved&&resolved.markdown" :markdown="resolved.markdown" :show-contents="section==='articles'||section==='careers'"/><template v-else><p v-for="(paragraph,i) in ('body' in resolved?resolved.body:[])" :key="i">{{paragraph}}</p></template></div>
        <template v-if="'modules' in resolved&&resolved.modules.length"><h2>Course curriculum</h2><section v-for="m in resolved.modules" :key="m.title"><h3>{{m.title}}</h3><ol><li v-for="item in m.lessons" :key="item?.url"><NuxtLink v-if="item" :to="item.url">{{item.title}}</NuxtLink></li></ol></section></template>
        <template v-else-if="'related' in resolved && resolved.related.length"><h2>{{section==='learn'?(lesson?'Other lessons':'Course lessons'):section==='articles'?'Suggested reads':'Related '+section}}</h2><ul><li v-for="item in resolved.related" :key="item?.url"><NuxtLink v-if="item" :to="item.url">{{item.title}}</NuxtLink></li></ul></template>
        <section v-if="lesson||section==='projects'" class="learning-practice"><h2>Practise your understanding</h2><template v-if="account"><form class="sk-stack" @submit.prevent="practiceDone=true"><label for="practice-answer">Your reasoning or notes</label><textarea id="practice-answer" v-model="practiceResponse" required maxlength="4000" rows="4" @input="practiceDone=false"/><SkButton type="submit">Review response</SkButton><p v-if="practiceDone" role="status">Review your reasoning against the example and refine your assumptions. Your response is not stored.</p></form></template><NuxtLink v-else :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to practise</NuxtLink></section>
        <section v-if="section==='webinars'&&'registrationAvailable' in resolved" class="learning-practice"><h2>{{resolved.eventStatus==='previous'?'Previous session':'Participation'}}</h2><p>Development reference session only. No real meeting or recording is advertised.</p><template v-if="resolved.registrationAvailable"><p v-if="registration" role="status">Test registration confirmed. There is no live meeting link for this reference session.</p><SkButton v-else-if="account" :disabled="registrationPending" @click="registerWebinar">{{registrationPending?'Registering…':'Register for reference session'}}</SkButton><NuxtLink v-else :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to register</NuxtLink><p v-if="registrationError" role="alert">Registration could not be completed. Please retry.</p></template></section>
        <nav v-if="lesson&&'previous' in resolved&&(resolved.previous||resolved.next)" aria-label="Lesson navigation" class="lesson-navigation"><NuxtLink v-if="resolved.previous" :to="resolved.previous.url">Previous: {{resolved.previous.title}}</NuxtLink><NuxtLink v-if="resolved.next" :to="resolved.next.url">Next: {{resolved.next.title}}</NuxtLink></nav>
        <NuxtLink v-if="section==='articles'" to="/guidance">Need guidance?</NuxtLink>
        <template v-if="'download' in resolved && resolved.download">
          <a v-if="account" class="sk-button" :href="'/api/v1/review-download?id='+request.publicId">Download CSV <SkillorIcon name="download" :size="20"/></a>
          <NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to download</NuxtLink>
        </template>
      </SkCard>
      <NuxtLink class="back-link" :to="'/'+section">Back to {{section==='learn'?'Learn':section}}</NuxtLink>
    </SkSection>
  </SkContainer>
</template>
<style scoped>.back-link{display:inline-flex;margin-block-start:var(--sk-space-4)}li{margin-block:var(--sk-space-2)}.reference-illustration{max-width:26rem;margin:0 auto var(--sk-space-6);text-align:center}.reference-illustration figcaption{font-size:var(--sk-type-secondary);color:var(--sk-text-muted)}.learning-practice,.lesson-navigation{margin-block-start:var(--sk-space-6);border-block-start:1px solid var(--sk-border);padding-block-start:var(--sk-space-4)}.lesson-navigation{display:flex;flex-wrap:wrap;gap:var(--sk-space-4)}.learning-practice textarea{width:100%;max-width:100%;font:inherit;padding:var(--sk-space-3);border:1px solid var(--sk-border);border-radius:var(--sk-radius-control)}</style>
