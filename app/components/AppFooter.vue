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
    <div class="footer-brand"><SkContainer><div class="footer-brand-inner"><BrandLogo/><p>Practical learning and professional development.</p></div></SkContainer></div>
    <div class="footer-lower"><SkContainer>
      <nav class="footer-grid" aria-label="Footer navigation">
        <div v-for="group in footerGroups" :key="group.label"><h2>{{group.label}}</h2><ul><li v-for="link in group.links" :key="link.path"><NuxtLink :to="link.path">{{link.label}}</NuxtLink></li></ul></div>
      </nav>
      <div class="footer-bottom"><small>© {{year}} Skillor</small><nav v-if="activeSocials.length" aria-label="Skillor social accounts"><a v-for="social in activeSocials" :key="social.platform" :href="social.url" rel="noopener noreferrer">{{social.platform}}</a></nav></div>
    </SkContainer></div>
  </footer>
</template>
<style scoped>
.footer-brand { background:var(--sk-surface); padding-block:var(--sk-space-8); }
.footer-brand-inner { display:flex; align-items:center; flex-wrap:wrap; gap:var(--sk-space-4) var(--sk-space-8); }
.footer-brand-inner p { color:var(--sk-text-muted); margin:0; }
.footer-lower { background:var(--sk-brand); color:var(--sk-footer-text); padding-block:var(--sk-space-8); }
.footer-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr)); gap:var(--sk-space-8); }
.footer-grid h2 { color:var(--sk-canvas); font-size:var(--sk-type-body); font-weight:600; margin:0 0 var(--sk-space-2); }
.footer-grid ul { list-style:none; padding:0; margin:0; }
.footer-lower a { color:var(--sk-footer-text); text-decoration:none; display:inline-flex; align-items:center; min-height:var(--sk-control-compact); }
.footer-lower a:hover { color:var(--sk-footer-hover); text-decoration:underline; }
.footer-lower a:focus-visible { outline-color:var(--sk-footer-hover); }
.footer-bottom { margin-block-start:var(--sk-space-8); border-block-start:1px solid var(--sk-text-muted); padding-block-start:var(--sk-space-4); display:flex; flex-wrap:wrap; justify-content:space-between; gap:var(--sk-space-4); }
.footer-bottom nav { display:flex; flex-wrap:wrap; gap:var(--sk-space-4); }
</style>
