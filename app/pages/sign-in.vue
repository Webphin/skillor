<script setup lang="ts">
import {safeReturnTo} from '~~/shared/site/navigation'
const config=useRuntimeConfig()
const route=useRoute()
const account=useState<boolean>('review-account',()=>false)
const busy=ref(false),failed=ref(false)
const returnTo=computed(()=>safeReturnTo(route.query.returnTo))
const loginUrl=computed(()=>'/auth/login?'+new URLSearchParams({returnTo:returnTo.value}))
const signupUrl=computed(()=>loginUrl.value+'&screen_hint=signup')
if(!config.public.reviewPublicOnly&&!config.public.reviewAuth)await navigateTo(loginUrl.value,{external:true})
async function signIn(){
  busy.value=true;failed.value=false
  try{await $fetch('/api/v1/review-sign-in',{method:'POST',headers:{'x-skillor-review-action':'1'}});account.value=true;await refreshNuxtData('review-account-status');await navigateTo(returnTo.value)}
  catch{failed.value=true}finally{busy.value=false}
}
useHead({title:'Sign in | Skillor'})
</script>
<template>
  <SkContainer width="focused"><SkSection heading-level="h1" heading-id="signin-title" title="Sign in to Skillor">
    <SkCard v-if="!config.public.reviewPublicOnly" class="signin-card">
      <p>Sign in or create an account to continue learning. Authentication is securely handled by Auth0.</p>
      <div class="auth-actions"><a class="sk-button" :href="loginUrl">Sign in</a><a v-if="config.public.reviewAuth" :href="signupUrl">Create account</a></div>
      <p v-if="config.public.reviewAuth" class="sk-secondary">Private development environment. Use a separate test account. Do not use production credentials.</p>
    </SkCard>
    <SkCard v-else class="signin-card"><p>Continue with the isolated review student account to test protected learning and resource downloads. No personal information or password is needed.</p>
      <SkButton :loading="busy" @click="signIn">Continue as review student</SkButton>
      <p v-if="failed" role="alert">Sign-in could not be completed. Please try again.</p>
      <p class="sk-secondary">This is a private development session, not a live Auth0 account.</p>
    </SkCard>
  </SkSection></SkContainer>
</template>
<style scoped>.signin-card{max-inline-size:32rem}.signin-card p:first-child{margin-block-start:0}.auth-actions{display:flex;align-items:center;flex-wrap:wrap;gap:var(--sk-space-3)}</style>
