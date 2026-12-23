<script setup lang="ts">
import {safeReturnTo} from '~~/shared/site/navigation'
const config=useRuntimeConfig()
const route=useRoute()
const busy=ref(false),failed=ref(false)
const returnTo=computed(()=>safeReturnTo(route.query.returnTo))
const loginUrl=computed(()=>'/auth/login?'+new URLSearchParams({returnTo:returnTo.value}))
if(!config.public.reviewPublicOnly&&!config.public.reviewAuth)await navigateTo(loginUrl.value,{external:true})
async function signIn(){
  busy.value=true;failed.value=false
  try{const destination=returnTo.value;await $fetch('/api/v1/review-sign-in',{method:'POST',headers:{'x-skillor-review-action':'1'}});window.location.assign(destination)}
  catch{failed.value=true}finally{busy.value=false}
}
useHead({title:'Sign in | Skillor'})
</script>
<template>
  <SkContainer width="focused"><SkSection heading-level="h1" heading-id="signin-title" title="Sign in to Skillor">
    <SkCard v-if="!config.public.reviewPublicOnly" class="signin-card">
      <p>Sign in to continue learning. Authentication is securely handled by Auth0.</p>
      <div class="auth-actions"><a class="sk-button" :href="loginUrl">Sign in</a></div>
      <p v-if="config.public.reviewAuth" class="sk-secondary">Private development environment. Use a separate test account. Do not use production credentials.</p>
    </SkCard>
    <SkCard v-else class="signin-card"><p>Continue with the isolated review student account to test protected learning and resource downloads. No personal information or password is needed.</p>
      <SkButton :loading="busy" @click="signIn">Continue as review student</SkButton>
      <p v-if="failed" role="alert">Sign-in could not be completed. Please try again.</p>
      <p class="sk-secondary">This is a private development session, not a live Auth0 account.</p>
    </SkCard>
    <section class="signin-help" aria-labelledby="signin-help-title">
      <h2 id="signin-help-title">Why some learning actions need an account</h2>
      <p>You can browse public content and explore the learning systems before signing in. Certain learning material, practice activities, resource downloads or session actions may require an account when the individual page states that access condition.</p>
      <p>Start from the relevant content page and follow its sign-in instruction. After signing in, Skillor attempts to return you to the requested local page. If you want to explore before signing in, visit <NuxtLink to="/courses">Courses</NuxtLink>, <NuxtLink to="/articles">Articles</NuxtLink> or the <NuxtLink to="/search">search page</NuxtLink>.</p>
      <p>Keep passwords and authentication codes private. In a private development environment, use the appropriate review account rather than production credentials.</p>
    </section>
  </SkSection></SkContainer>
</template>
<style scoped>
.signin-card { max-width:32rem; padding:clamp(1.4rem,4vw,2.5rem); border-radius:var(--sk-radius-feature); box-shadow:var(--sk-shadow-raised); }
.signin-card p:first-child { margin-block-start:0; }
.auth-actions { display:flex; align-items:center; flex-wrap:wrap; gap:.85rem; }
.signin-help { max-width:47rem; margin-top:3rem; border-top:1px solid var(--sk-border); padding-top:2rem; }
.signin-help h2 { margin-top:0; }
.signin-help p { color:var(--sk-text-muted); line-height:1.8; }
</style>

