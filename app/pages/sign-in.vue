<script setup lang="ts">
import {safeReturnTo} from '~~/shared/site/navigation'
const config=useRuntimeConfig()
const route=useRoute()
const account=useState<boolean>('review-account',()=>false)
const busy=ref(false),failed=ref(false)
const returnTo=computed(()=>safeReturnTo(route.query.returnTo))
if(!config.public.reviewPublicOnly)await navigateTo('/auth/login',{external:true})
async function signIn(){
  busy.value=true;failed.value=false
  try{await $fetch('/api/v1/review-sign-in',{method:'POST',headers:{'x-skillor-review-action':'1'}});account.value=true;await refreshNuxtData('review-account-status');await navigateTo(returnTo.value)}
  catch{failed.value=true}finally{busy.value=false}
}
useHead({title:'Sign in | Skillor'})
</script>
<template>
  <SkContainer width="focused"><SkSection heading-level="h1" heading-id="signin-title" title="Sign in to Skillor">
    <SkCard class="signin-card"><p>Continue with the isolated review student account to test protected learning and resource downloads. No personal information or password is needed.</p>
      <SkButton :loading="busy" @click="signIn">Continue as review student</SkButton>
      <p v-if="failed" role="alert">Sign-in could not be completed. Please try again.</p>
      <p class="sk-secondary">This is a private development session, not a live Auth0 account.</p>
    </SkCard>
  </SkSection></SkContainer>
</template>
<style scoped>.signin-card{max-inline-size:32rem}.signin-card p:first-child{margin-block-start:0}</style>
