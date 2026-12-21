<script setup lang="ts">
import { footerGroups, socialPlatforms, socialLinks } from '~~/shared/site/navigation'
const year = new Date().getFullYear()
const activeSocials = socialPlatforms.flatMap(platform => {
  const url = socialLinks[platform]
  return url ? [{ platform, url }] : []
})
</script>
<template>
  <footer class="app-footer">
    <div class="footer-brand"><SkContainer><div class="footer-brand-inner"><BrandLogo/><p>Discover ideas. Develop skills. Explore your next step.</p></div></SkContainer></div>
    <div class="footer-lower"><SkContainer><p class="footer-intro">Explore what matters to you.</p>
      <nav class="footer-grid" aria-label="Footer navigation">
        <div v-for="group in footerGroups" :key="group.label"><h2>{{group.label}}</h2><ul><li v-for="link in group.links" :key="link.path"><NuxtLink :to="link.path">{{link.label}}</NuxtLink></li></ul></div>
      </nav>
      <div class="footer-bottom"><small>© {{year}} Skillor</small><nav v-if="activeSocials.length" aria-label="Skillor social accounts"><a v-for="social in activeSocials" :key="social.platform" :href="social.url" rel="noopener noreferrer">{{social.platform}}</a></nav></div>
    </SkContainer></div>
  </footer>
</template>
<style scoped>
.app-footer { background:var(--sk-brand); color:#DCE5EB; }
.footer-brand { padding-block:2.25rem; border-top:1px solid var(--sk-border); background:var(--sk-canvas); }
.footer-brand-inner { display:flex; flex-wrap:wrap; align-items:center; gap:1rem 2.25rem; }
.footer-brand-inner p { margin:0; color:var(--sk-text-muted); }
.footer-lower { padding-block:clamp(3rem,5vw,4.5rem) 1.8rem; }
.footer-intro { color:white; font-family:var(--sk-font-editorial); font-weight:550; font-size:clamp(1.7rem,3vw,2.6rem); letter-spacing:-.035em; margin:0 0 2rem; }
.footer-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr)); gap:2rem; }
.footer-grid h2 { color:white; font-size:1rem; font-weight:650; margin:0 0 .7rem; letter-spacing:0; }
.footer-grid ul { list-style:none; padding:0; margin:0; }
.footer-grid li { margin:.15rem 0; }
.footer-lower a { color:#DCE5EB; display:inline-flex; align-items:center; min-height:2.5rem; font-size:.9rem; text-decoration:none; }
.footer-lower a:hover { color:white; text-decoration:underline; text-underline-offset:.28em; }
.footer-lower a:focus-visible { outline-color:white; }
.footer-bottom { margin-top:3rem; border-top:1px solid #526472; padding-top:1.3rem; display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap; }
.footer-bottom nav { display:flex; flex-wrap:wrap; gap:1rem; }
</style>
