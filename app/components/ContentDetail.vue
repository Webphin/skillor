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
const {data:session}=await useFetch('/api/v1/review-session',{immediate:config.public.reviewPublicOnly,key:'review-account-status'})
if(config.public.reviewPublicOnly&&session.value)account.value=session.value.signedIn
useHead({title:resolved.status==='found'?resolved.metadata.title+' | Skillor':'Skillor'})
</script>
<template>
  <SkContainer v-if="resolved.status==='found'" width="focused">
    <SkSection heading-level="h1" heading-id="content-title" :title="resolved.metadata.title" :description="resolved.metadata.summary">
      <SkBreadcrumb :items="resolved.breadcrumbs"/>
      <p v-if="config.public.reviewPublicOnly" class="sk-caption">Development reference content</p>
      <SkCard><div :class="{'sk-editorial':section==='articles'}"><p v-for="(paragraph,i) in ('body' in resolved?resolved.body:[])" :key="i">{{paragraph}}</p></div>
        <template v-if="'related' in resolved && resolved.related.length"><h2>Course lessons</h2><ul><li v-for="item in resolved.related" :key="item?.url"><NuxtLink v-if="item" :to="item.url">{{item.title}}</NuxtLink></li></ul></template>
        <template v-if="'download' in resolved && resolved.download">
          <a v-if="account" class="sk-button" :href="'/api/v1/review-download?id='+request.publicId">Download CSV <SkillorIcon name="download" :size="20"/></a>
          <NuxtLink v-else class="sk-button" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in to download</NuxtLink>
        </template>
      </SkCard>
      <NuxtLink class="back-link" :to="'/'+section">Back to {{section==='learn'?'Learn':section}}</NuxtLink>
    </SkSection>
  </SkContainer>
</template>
<style scoped>.back-link{display:inline-flex;margin-block-start:var(--sk-space-4)}li{margin-block:var(--sk-space-2)}</style>
