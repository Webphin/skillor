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
.app-footer { background:#17243e; color:#d7e1f3; }
.footer-brand { background:#edf1fa; padding-block:2.5rem; }
.footer-brand-inner { display:flex; align-items:center; flex-wrap:wrap; gap:1rem 2.5rem; }
.footer-brand-inner p { color:#596781; margin:0; }
.footer-lower { background:#17243e; color:#d7e1f3; padding-block:clamp(3rem,5vw,5rem) 2rem; }
.footer-intro { color:white; font-size:clamp(1.5rem,3vw,2rem); font-weight:800; letter-spacing:-.035em; margin:0 0 2.5rem; }
.footer-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr)); gap:2.5rem; }
.footer-grid h2 { color:white; font-size:1rem; font-weight:800; margin:0 0 1rem; }
.footer-grid ul { list-style:none; padding:0; margin:0; }
.footer-grid li { margin-block:.25rem; }
.footer-lower a { color:#d7e1f3; text-decoration:none; display:inline-flex; align-items:center; min-height:2.5rem; }
.footer-lower a:hover { color:white; text-decoration:none; }
.footer-lower a:focus-visible { outline-color:white; }
.footer-bottom { margin-block-start:3rem; border-block-start:1px solid #52617b; padding-block-start:1.5rem; display:flex; flex-wrap:wrap; justify-content:space-between; gap:1rem; color:#c6d2e6; }
.footer-bottom nav { display:flex; flex-wrap:wrap; gap:1rem; }
</style>
