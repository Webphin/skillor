<script setup lang="ts">
const categories = [
  { name: 'Finance', icon: 'finance', tone: 'teal', copy: 'Understand the numbers behind business decisions.' },
  { name: 'Marketing', icon: 'marketing', tone: 'amber', copy: 'Explore how organisations understand and reach customers.' },
  { name: 'AI & technology', icon: 'technology', tone: 'violet', copy: 'Connect new tools with practical business problems.' },
  { name: 'People & teams', icon: 'people', tone: 'rose', copy: 'Learn how people work, lead and collaborate.' },
  { name: 'Careers', icon: 'careers', tone: 'forest', copy: 'Explore professional roles and practical capabilities.' },
  { name: 'Learning', icon: 'learning', tone: 'royal', copy: 'Develop knowledge through purposeful practice.' }
] as const
const controls = [
  { icon: 'search', label: 'Search' }, { icon: 'menu', label: 'Menu' }, { icon: 'close', label: 'Close' },
  { icon: 'download', label: 'Download' }, { icon: 'play', label: 'Play' }, { icon: 'expand', label: 'Expand' }
] as const
const states = [
  { icon: 'success', text: 'Success' }, { icon: 'warning', text: 'Warning' },
  { icon: 'error', text: 'Error' }, { icon: 'information', text: 'Information' }
] as const
const selected = ref('Search')
const weights = [400, 500, 600, 650, 700]
</script>
<template>
  <main class="specimen">
    <header class="spec-header"><strong>Skillor</strong><span class="sk-secondary">D002 · Typography &amp; iconography review</span></header>
    <section class="hero">
      <p class="sk-secondary eyebrow">A balanced editorial system</p>
      <h1 class="sk-display">Clarity in every interface. Depth in every story.</h1>
      <p>Inter for clear, purposeful interfaces. Source Serif 4 for the quieter rhythm of long-form reading. Both are hosted by Skillor.</p>
      <a class="action" href="#reading">Explore the reading experience <SkillorIcon name="arrow" :size="20" /></a>
    </section>
    <section aria-labelledby="type">
      <h2 id="type">Typography</h2><p class="sk-secondary">Responsive sizes, consistent hierarchy and variable font weights.</p>
      <div class="type-grid">
        <div class="type-panel">
          <p class="sk-caption">INTER · UI &amp; HEADINGS</p>
          <p class="sk-display sample">Learn with purpose.</p>
          <p class="sk-h1 sample">Explore a new idea</p><p class="sk-h2 sample">A practical perspective</p><p class="sk-h3 sample">Understand the essentials</p><p class="sk-h4 sample">A closer look</p>
          <p class="sample">Body text supports clear explanation and accessible interfaces.</p><p class="sk-secondary sample">Secondary information and supporting context.</p><p class="sk-caption sample">Metadata · Caption · Reference</p>
          <p class="weight" v-for="w in weights" :key="w" :style="{fontWeight:w}">{{w}} — Skillor learning experience</p>
          <p><em>Inter italic for emphasis.</em></p>
        </div>
        <div class="type-panel"><p class="sk-caption">SOURCE SERIF 4 · EDITORIAL</p>
          <article class="sk-editorial"><h2>Learning to ask better questions</h2><p>Good decisions begin with a clear understanding of the problem. Before reaching for a solution, consider the information available, the assumptions being made and the people affected by the outcome.</p><p>In business, the first explanation is not always the most useful one. <em>Curiosity and careful reasoning</em> make it possible to explore alternatives without losing sight of the original purpose.</p><p>Learning is a process of applying ideas, reflecting on outcomes and improving our understanding.</p></article>
        </div>
      </div>
    </section>
    <section aria-labelledby="functional"><h2 id="functional">Functional icons</h2><p class="sk-secondary">Strong, recognizable Phosphor controls with contextual colours and generous touch targets.</p>
      <div class="icon-row"><button v-for="c in controls" :key="c.label" type="button" :aria-pressed="selected === c.label" :aria-label="c.label + ' icon specimen'" @click="selected=c.label"><SkillorIcon :name="c.icon" :size="24" /><span>{{c.label}}</span></button></div>
      <p class="sk-secondary" aria-live="polite">Selected specimen: {{selected}}</p>
      <div class="states"><span v-for="s in states" :key="s.icon" :style="{color:'var(--sk-'+(s.icon==='information'?'info':s.icon)+')',background:'var(--sk-'+(s.icon==='information'?'info':s.icon)+'-bg)'}"><SkillorIcon :name="s.icon" :size="22" />{{s.text}}</span></div>
    </section>
    <section aria-labelledby="categories"><h2 id="categories">Educational iconography</h2><p class="sk-secondary">Expressive duotone graphics on restrained tints. These are visual concepts, not final category assignments.</p>
      <div class="category-grid"><article v-for="c in categories" :key="c.name" class="category">
        <div class="art" :style="{color:'var(--sk-accent-'+c.tone+')',background:'var(--sk-accent-'+c.tone+'-bg)'}"><SkillorIcon :name="c.icon" :size="56" weight="duotone" /></div><h3>{{c.name}}</h3><p>{{c.copy}}</p>
      </article></div>
    </section>
    <section aria-labelledby="illustrations"><h2 id="illustrations">Educational illustrations</h2><p class="sk-secondary">Original visual concepts, separate from functional and category icons.</p><div class="category-grid"><article class="category"><EducationalIllustration concept="finance" /><h3>Reading business performance</h3><p>A comparison of revenues, costs and changes over time.</p></article><article class="category"><EducationalIllustration concept="marketing" /><h3>Communicating value</h3><p>Understand the connection between a message and its audience.</p></article><article class="category"><EducationalIllustration concept="technology" /><h3>Systems and connections</h3><p>See technology as a set of connected inputs and outcomes.</p></article></div></section>
    <section aria-labelledby="reading" class="reading"><span class="sk-secondary eyebrow">Editorial specimen · Business thinking</span><article class="sk-editorial"><h2 id="reading">The value of looking beyond a single number</h2><p>A financial measure can be useful without telling the whole story. Revenue, cost and cash each describe different aspects of a business. To interpret them well, a learner needs to consider the context in which they were produced.</p><p>Consider a small business that sells more products this month than last month. If its costs have increased at a faster rate, growth in sales alone may not indicate improved performance. The meaningful question is what has changed and why.</p><p>Good analysis draws on evidence, acknowledges uncertainty and connects a conclusion to the situation in which it will be used.</p></article><table class="sk-tabular"><caption>Illustrative figures only</caption><thead><tr><th scope="col">Measure</th><th scope="col">Month 1</th><th scope="col">Month 2</th></tr></thead><tbody><tr><th scope="row">Revenue</th><td>100,000</td><td>120,000</td></tr><tr><th scope="row">Costs</th><td>75,000</td><td>98,000</td></tr></tbody></table></section>
    <footer class="sk-secondary">D002 visual specimen. No final homepage, taxonomy, or educational publication is implied.</footer>
  </main>
</template>
<style scoped lang="scss">
.specimen{max-width:72rem;margin-inline:auto;padding:clamp(1rem,3vw,2rem);box-sizing:border-box}
.spec-header{display:flex;align-items:center;justify-content:space-between;gap:var(--sk-space-4);flex-wrap:wrap;margin-block:.25rem 1.5rem}
.spec-header strong{font-size:1.4rem;color:var(--sk-heading);letter-spacing:-.04em}
.hero{padding:clamp(1.5rem,5vw,4rem);background:var(--sk-surface-warm);border-radius:var(--sk-radius-card)}
.eyebrow{font-weight:600}
.hero h1{max-width:22ch;color:var(--sk-heading);margin:.5rem 0 1rem}
.hero p{max-width:63ch}
.action{display:inline-flex;align-items:center;gap:.55rem;padding:.8rem 1rem;background:var(--sk-action);color:var(--sk-action-text);border-radius:var(--sk-radius-control);font-weight:600;text-decoration:none;margin-top:.5rem}
.action:hover{background:var(--sk-action-hover);color:var(--sk-action-text)}
section:not(.hero){margin-top:3rem}
h2,h3{color:var(--sk-heading);margin-bottom:.5rem}
.type-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,26rem),1fr));gap:1.25rem;margin-top:1.25rem}
.type-panel,.category{border:1px solid var(--sk-border);border-radius:var(--sk-radius-card);padding:1.25rem;background:var(--sk-canvas);min-width:0}
.sample{margin-block:.7rem;color:var(--sk-heading)}
.weight{margin:.55rem 0}.type-panel .sk-editorial h2{margin-top:.4rem}
.icon-row,.states{display:flex;gap:.75rem;flex-wrap:wrap;margin-top:1rem}
.icon-row button{min-height:var(--sk-control-standard);min-width:var(--sk-control-standard);display:flex;align-items:center;gap:.55rem;padding:.75rem;border:1px solid var(--sk-control-border);border-radius:var(--sk-radius-control);background:var(--sk-canvas);color:var(--sk-heading);cursor:pointer}
.icon-row button[aria-pressed=true]{background:var(--sk-surface-selected);border-color:var(--sk-action);color:var(--sk-action)}
.states span{display:flex;gap:.5rem;align-items:center;padding:.7rem 1rem;border-radius:var(--sk-radius-control);font-weight:600}
.category-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:var(--sk-space-4);margin-top:1rem}
.art{min-height:7rem;display:grid;place-items:center;border-radius:.45rem}
.category p{color:var(--sk-text-muted)}
.reading{padding:clamp(1rem,4vw,3rem);border:1px solid var(--sk-border);border-radius:var(--sk-radius-card);background:var(--sk-canvas)}
.reading .sk-editorial{margin-top:1rem}table{border-collapse:collapse;width:100%;max-width:32rem;text-align:left}caption{text-align:left;color:var(--sk-text-muted);font-size:.875rem}
td,th{padding:.5rem .35rem;border-bottom:1px solid var(--sk-border);overflow-wrap:anywhere}
footer{margin-top:3rem;padding-top:1rem;border-top:1px solid var(--sk-border)}

/* Reflow, including user text-spacing overrides. Never hide overflow as a substitute for layout. */
.specimen, .specimen * { box-sizing:border-box; overflow-wrap:anywhere; }
.specimen :where(section,article,div,header,footer,p,h1,h2,h3,span,button,a,td,th) { min-inline-size:0; }
.action { max-inline-size:100%; flex-wrap:wrap; white-space:normal; }
.icon-row button { max-inline-size:100%; flex-wrap:wrap; white-space:normal; }
.states span { max-inline-size:100%; flex-wrap:wrap; }
.specimen :where(.action,.icon-row button,.states span) svg { flex-shrink:0; }
table { table-layout:fixed; }
@media (max-width:480px) { .hero,.type-panel,.category,.reading { padding:clamp(.75rem,3vw,1.25rem); } }
</style>
