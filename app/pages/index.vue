<script setup lang="ts">
import { sections } from '~~/shared/site/navigation'

useHead({ title: 'Skillor | Understand Business. Build Practical Skills.' })
const { data, status, error, refresh } = await useFetch('/api/v1/discovery', { query: { page: 1 } })
const featured = computed(() => data.value?.status === 'ready' ? data.value.items.slice(0, 8) : [])
const learningPath = '/learn'
const spotlight = sections.filter(section => section.key !== 'learn')
</script>

<template>
  <div class="new-home">
    <section class="home-hero" aria-labelledby="home-heading">
      <SkContainer>
        <div class="hero-grid">
          <div class="hero-copy">
            <p class="eyebrow">A place to learn, explore and grow</p>
            <h1 id="home-heading">Understand business.<br><span>Build practical skills.</span></h1>
            <p class="hero-description">Discover structured learning, clear explanations and practical ideas that help you understand the world of work.</p>
            <div class="hero-actions">
              <NuxtLink class="sk-button sk-button--prominent" to="/learn">Explore learning <SkillorIcon name="arrow" :size="20" /></NuxtLink>
              <NuxtLink class="sk-button sk-button--secondary" to="/careers">Explore careers</NuxtLink>
            </div>
            <p class="hero-note">Learn at your own pace. Explore what interests you.</p>
          </div>
          <div class="hero-feature" aria-label="Explore learning opportunities">
            <div class="feature-topline"><span class="feature-indicator" aria-hidden="true"></span> Your learning journey</div>
            <div class="feature-illustration" aria-hidden="true"><div class="illustration-orbit"><span class="orbit-core">Explore your potential</span></div><div class="journey-steps"><span>01 <strong>Learn</strong></span><span>02 <strong>Apply</strong></span><span>03 <strong>Grow</strong></span></div></div>
            <div class="feature-bottom"><p>From curiosity to capability</p><span>Explore ideas. Practice concepts. Make progress.</span></div>
          </div>
        </div>
      </SkContainer>
    </section>

    <section class="home-section home-destinations" aria-labelledby="destinations-heading">
      <SkContainer>
        <div class="section-heading"><div><p class="eyebrow">Find your direction</p><h2 id="destinations-heading">What would you like to explore?</h2><p>Choose a destination and follow your curiosity.</p></div><NuxtLink to="/search" class="section-link">Search Skillor <SkillorIcon name="arrow" :size="18" /></NuxtLink></div>
        <nav class="destination-grid" aria-label="Explore Skillor destinations">
          <NuxtLink v-for="section in sections" :key="section.key" :to="section.path" class="destination-card">
            <span class="destination-label">Explore {{ section.label }}</span>
            <div><h3>{{ section.label }}</h3><p>{{ section.description }}</p></div>
            <span class="destination-arrow" aria-hidden="true"><SkillorIcon name="arrow" :size="20" /></span>
          </NuxtLink>
        </nav>
      </SkContainer>
    </section>

    <section class="home-section featured-section" aria-labelledby="featured-heading">
      <SkContainer>
        <div class="section-heading"><div><p class="eyebrow">Discover something useful</p><h2 id="featured-heading">Explore available content</h2><p>Learning opportunities and ideas from across Skillor.</p></div><NuxtLink to="/search" class="section-link">View all <SkillorIcon name="arrow" :size="18" /></NuxtLink></div>
        <p v-if="status === 'pending'" role="status">Loading available content…</p>
        <div v-else-if="error" class="empty-content" role="alert"><p>Content could not be loaded right now.</p><button type="button" class="sk-button sk-button--secondary" @click="refresh()">Try again</button></div>
        <div v-else-if="featured.length" class="featured-grid">
          <NuxtLink v-for="(item, index) in featured" :key="item.url" :to="item.url" class="featured-card">
            <div class="featured-art" :class="'featured-art--' + index % 4" aria-hidden="true"><span class="featured-art-shape"></span></div>
            <div class="featured-copy"><span class="card-label">Explore and learn</span><h3>{{ item.title }}</h3><p>{{ item.summary }}</p><span class="card-action">Explore content <SkillorIcon name="arrow" :size="16" /></span></div>
          </NuxtLink>
        </div>
        <div v-else class="empty-content"><h3>Start with a learning destination</h3><p>Published content will appear here when available. Meanwhile, explore courses, articles, careers and more.</p><NuxtLink class="sk-button sk-button--secondary" :to="learningPath">Browse courses</NuxtLink></div>
      </SkContainer>
    </section>

    <section class="home-section home-pathways" aria-labelledby="pathways-heading">
      <SkContainer>
        <div class="section-heading"><div><p class="eyebrow">Learning beyond the classroom</p><h2 id="pathways-heading">Build understanding through practice</h2><p>Explore different ways to develop knowledge and confidence.</p></div></div>
        <div class="pathway-grid">
          <NuxtLink v-for="section in spotlight.slice(0, 3)" :key="section.key" :to="section.path" class="pathway-card"><span class="pathway-tag">{{ section.label }}</span><h3>{{ section.title }}</h3><p>{{ section.description }}</p><span>Explore {{ section.label.toLowerCase() }} <SkillorIcon name="arrow" :size="18" /></span></NuxtLink>
        </div>
      </SkContainer>
    </section>

    <section class="closing-section"><SkContainer><div class="closing-inner"><div><p class="eyebrow">Keep exploring</p><h2>Make your next step a meaningful one.</h2><p>Find learning and career resources built around understanding, not just information.</p></div><NuxtLink to="/search" class="sk-button sk-button--prominent">Discover Skillor <SkillorIcon name="arrow" :size="18" /></NuxtLink></div></SkContainer></section>
  </div>
</template>

<style scoped>
.new-home { overflow-wrap:anywhere; }
.home-hero { background:#f4f6fb; padding-block:clamp(3.5rem,7vw,7rem); }
.hero-grid { display:grid; gap:3rem; align-items:center; }
.eyebrow { color:#3657b7; font-size:.78rem; font-weight:800; letter-spacing:.11em; text-transform:uppercase; margin:0 0 1rem; }
.hero-copy h1 { font-size:clamp(2.8rem,5.3vw,5.5rem); letter-spacing:-.065em; line-height:1.08; max-width:13ch; margin:0 0 1.5rem; color:#18243c; }
.hero-copy h1 span { color:#3657b7; }
.hero-description { font-size:clamp(1.05rem,1.5vw,1.22rem); line-height:1.7; color:#506079; max-width:36rem; }
.hero-actions { display:flex; flex-wrap:wrap; gap:.75rem; margin-top:2rem; }
.hero-note { color:#69758a; font-size:.9rem; margin-top:1.5rem; }
.hero-feature { border-radius:1.5rem; min-height:30rem; background:linear-gradient(135deg,#243d86,#16274f); color:white; padding:clamp(2rem,4vw,3.25rem); display:grid; grid-template-rows:auto minmax(15rem,1fr) auto; gap:clamp(2rem,4vw,3rem); box-shadow:0 1.5rem 4rem #1b2c5d18; isolation:isolate; }
.feature-topline { display:flex; align-items:center; gap:.65rem; font-weight:700; font-size:.85rem; }
.feature-indicator { width:.6rem; height:.6rem; background:#b6e3c7; border-radius:50%; }
.feature-illustration { display:grid; grid-template-columns:minmax(0,1fr); justify-items:center; align-content:center; gap:1.75rem; min-height:15rem; padding-block:1rem; }
.illustration-orbit { width:min(12rem,65%); aspect-ratio:1; border:1px solid #ffffff55; border-radius:50%; display:grid; place-items:center; background:radial-gradient(circle,#607ac1 0%,#354d91 65%,transparent 66%); }
.orbit-core { max-width:8rem; color:#fff; font-weight:800; font-size:clamp(1rem,2vw,1.3rem); text-align:center; line-height:1.35; }
.journey-steps { width:100%; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.65rem; }
.journey-steps span { display:grid; gap:.25rem; padding:.8rem .5rem; text-align:center; border:1px solid #ffffff3d; border-radius:.8rem; background:#ffffff14; color:#cbd8fa; font-size:.7rem; letter-spacing:.06em; }
.journey-steps strong { color:white; font-size:clamp(.85rem,1.5vw,1rem); letter-spacing:0; }
.feature-topline,.feature-bottom { position:relative; z-index:1; }
.feature-bottom p { color:white; font-weight:800; font-size:1.25rem; margin:0 0 .25rem; }.feature-bottom span { color:#d8e2ff; font-size:.9rem; }
.home-section { padding-block:clamp(4.5rem,7vw,7rem); }
.home-destinations { background:white; }.featured-section { background:#f7f8fc; }
.section-heading { display:flex; justify-content:space-between; align-items:end; gap:1.5rem; flex-wrap:wrap; margin-bottom:2rem; }
.section-heading h2 { font-size:clamp(1.9rem,3vw,2.8rem); letter-spacing:-.04em; line-height:1.2; margin:0 0 .65rem; }.section-heading p:not(.eyebrow) { color:#667187; margin:0; }
.section-link { display:inline-flex; gap:.4rem; align-items:center; font-weight:700; text-decoration:none; white-space:nowrap; }
.destination-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr)); gap:1rem; }
.destination-card { display:flex; flex-direction:column; justify-content:space-between; min-height:15rem; border:1px solid #e1e6f0; background:white; border-radius:1.1rem; padding:clamp(1.5rem,2.5vw,2rem); text-decoration:none; color:#1c2b46; transition:border-color .18s,transform .18s; }
.destination-card:hover,.featured-card:hover,.pathway-card:hover { border-color:#7892da; transform:translateY(-2px); }
.destination-label { color:#667187; font-size:.8rem; font-weight:700; }.destination-card h3 { font-size:1.4rem; margin:0 0 .4rem; }.destination-card p { color:#667187; margin:0; line-height:1.5; }.destination-arrow { align-self:flex-end; color:#3657b7; }
.featured-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr)); gap:1.25rem; }
.featured-card { display:flex; flex-direction:column; overflow:hidden; background:white; border:1px solid #e1e6f0; border-radius:1rem; color:inherit; text-decoration:none; transition:border-color .18s,transform .18s; }
.featured-art { aspect-ratio:16/9; display:flex; justify-content:space-between; align-items:flex-start; padding:1.25rem; background:linear-gradient(125deg,#dbe5ff,#a9bff5); color:#203e80; font-weight:800; }
.featured-art-shape { width:45%; aspect-ratio:1; border-radius:50%; border:1px solid currentColor; opacity:.22; align-self:center; margin:auto; }\n.featured-art--1 { background:linear-gradient(125deg,#e7e1fb,#bcb0e9); }.featured-art--2 { background:linear-gradient(125deg,#d7f0eb,#9ed4c8); }.featured-art--3 { background:linear-gradient(125deg,#fff0d8,#f4d09c); }
.featured-copy { padding:clamp(1.5rem,2vw,2rem); flex:1; display:flex; flex-direction:column; }.card-label { font-size:.75rem; text-transform:uppercase; letter-spacing:.07em; color:#667187; font-weight:700; }.featured-copy h3 { margin:.6rem 0; font-size:1.12rem; line-height:1.35; }.featured-copy p { color:#667187; line-height:1.5; font-size:.9rem; }.card-action { display:flex; align-items:center; gap:.3rem; margin-top:auto; color:#3657b7; font-weight:700; font-size:.85rem; }
.empty-content { border:1px dashed #bac6dc; background:white; border-radius:1rem; padding:2rem; max-width:48rem; }.empty-content h3 { margin-top:0; }
.pathway-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr)); gap:1.25rem; }.pathway-card { padding:clamp(2rem,3vw,2.75rem); border:1px solid #e1e6f0; border-radius:1.25rem; text-decoration:none; color:inherit; background:#fff; transition:border-color .18s,transform .18s; }.pathway-tag { font-size:.78rem; text-transform:uppercase; letter-spacing:.1em; color:#3657b7; font-weight:800; }.pathway-card h3 { font-size:1.45rem; line-height:1.3; margin:1.5rem 0 .75rem; }.pathway-card p { color:#667187; line-height:1.6; }.pathway-card > span:last-child { display:inline-flex; gap:.35rem; align-items:center; color:#3657b7; font-weight:700; }
.closing-section { padding-block:4rem; background:#e9eefb; }.closing-inner { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:2rem; }.closing-inner h2 { font-size:clamp(1.8rem,3vw,2.7rem); margin:0 0 .5rem; max-width:24ch; }.closing-inner p:not(.eyebrow) { color:#56657c; max-width:40rem; }
@media(min-width:60rem) { .hero-grid { grid-template-columns:1.2fr 1fr; } }
@media(max-width:35rem) { .hero-feature { min-height:0; padding:1.75rem; gap:1.5rem; } .feature-illustration { gap:1.25rem; } .illustration-orbit { width:10rem; }.hero-copy h1 { font-size:clamp(2.5rem,11vw,3.5rem); }.hero-actions .sk-button { width:100%; } }
@media(prefers-reduced-motion:reduce) { .destination-card,.featured-card,.pathway-card { transition:none; } }
</style>
