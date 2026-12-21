<script setup lang="ts">
import { PhList, PhCaretUp, PhCaretRight, PhCheck, PhX, PhArrowUp, PhArrowsOut } from '@phosphor-icons/vue'
import type { ReferenceBodyProps } from '../../types/ui'
import type { ReferenceBlock } from '../../types/markdown'
import { edition } from '~~/shared/site/editorial'
import { referenceBlocks } from '~~/shared/site/reference-markdown'

const props = defineProps<ReferenceBodyProps>()
const book = computed(() => edition(props.markdown))
const blocks = computed(() => referenceBlocks(book.value.text))
const bodyHeadings = computed(() => blocks.value.filter(block => block.kind === 'heading'))
const headings = computed(() => [
  ...bodyHeadings.value,
  ...(book.value.references.length ? [{kind:'heading' as const, text:'References', id:'sources-section', nested:false}] : []),
  ...(book.value.further.length ? [{kind:'heading' as const, text:'Further reading', id:'further-reading-section', nested:false}] : []),
])
const prefix = useId()
const sourcePrefix = computed(() => props.showContents ? 'source-' : prefix + '-source-')
const showOutline = computed(() => props.showContents && bodyHeadings.value.length > 1)
const anchor = (id: string) => props.showContents ? id : prefix + '-' + id
const sheet = ref<HTMLDialogElement>()
const viewer = ref<HTMLDialogElement>()
const selected = ref<Extract<ReferenceBlock, Record<'kind', 'figure'>>>()
const scale = ref(1)
const current = ref('')
let frame = 0
let start = 0

function track() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    const threshold = document.querySelector('.app-header')?.getBoundingClientRect().bottom || 72
    let found = headings.value[0]?.id
    for (const heading of headings.value) {
      const node = document.getElementById(anchor(heading.id))
      if (node && node.getBoundingClientRect().top <= threshold + 28) found = heading.id
    }
    current.value = found || ''
  })
}
function resize() {
  if (matchMedia('(min-width: 64rem)').matches) sheet.value?.close()
  track()
}
function jump(id: string) {
  sheet.value?.close()
  const heading = document.getElementById(anchor(id))
  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  history.replaceState(history.state, '', '#' + encodeURIComponent(anchor(id)))
}
function backToTop() {
  sheet.value?.close()
  const title = document.getElementById('content-title')
  title?.focus({preventScroll:true})
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  history.replaceState(history.state, '', location.pathname + location.search)
}
function finishSwipe(event: TouchEvent) {
  const end = event.changedTouches[0]?.clientY
  if (end && end - start > 90 && !sheet.value?.scrollTop) sheet.value?.close()
}
async function enlarge(figure: typeof selected.value) {
  selected.value = figure
  scale.value = 1
  await nextTick()
  viewer.value?.showModal()
}
onMounted(() => {
  if (!props.showContents) return
  window.addEventListener('scroll', track, { passive: true })
  window.addEventListener('resize', resize)
  track()
})
onUnmounted(() => {
  window.removeEventListener('scroll', track)
  window.removeEventListener('resize', resize)
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div :class="{ spread: showOutline }">
    <template v-if="showOutline">
      <nav class="outline" aria-label="On this page">
        <strong>In this article</strong>
        <a v-for="h in headings" :key="h.id" :class="{ nested: h.nested }" :href="'#'+anchor(h.id)"
          :aria-current="current === h.id ? 'location' : undefined" @click.prevent="jump(h.id)">{{ h.text }}</a>
        <button type="button" class="back-top" @click="backToTop"><PhArrowUp :size="17" /> Back to top</button>
      </nav>
      <button class="contents" type="button" aria-haspopup="dialog" @click="sheet?.showModal()"><PhList :size="19" /> In this article <PhCaretUp :size="15" /></button>
      <dialog ref="sheet" class="sheet" aria-label="In this article" @click.self="sheet?.close()"
        @touchstart="start = $event.touches[0]?.clientY || 0" @touchend="finishSwipe">
        <nav>
          <div class="sheet-handle" aria-hidden="true"></div>
          <header class="sheet-title"><strong><PhList :size="22" /> In this article</strong><button type="button" aria-label="Close contents" @click="sheet?.close()"><PhX :size="22" /></button></header>
          <a v-for="h in headings" :key="h.id" :class="{ nested: h.nested }" :href="'#'+anchor(h.id)"
            :aria-current="current === h.id ? 'location' : undefined" @click.prevent="jump(h.id)"><span>{{ h.text }}</span><PhCheck v-if="current === h.id" :size="17" /><PhCaretRight v-else :size="17" /></a>
          <button type="button" class="back-top" @click="backToTop"><PhArrowUp :size="17" /> Back to top</button>
        </nav>
      </dialog>
    </template>
  <div class="reference-body">
    <template v-for="(b,i) in blocks" :key="i">
      <h3 v-if="b.kind==='heading' && b.nested" :id="anchor(b.id)" tabindex="-1">{{ b.text }}</h3>
      <h2 v-else-if="b.kind==='heading'" tabindex="-1" :id="anchor(b.id)">{{b.text}}</h2>
      <p v-else-if="b.kind==='paragraph'"><ReferenceInline :sources="book.references" :source-prefix="sourcePrefix" :text="b.text"/></p>
      <StudyVisual v-else-if="b.kind==='visual'" :spec="b.spec" />
      <figure v-else-if="b.kind==='figure'">
        <div class="image-frame"><button type="button" :aria-label="'Enlarge '+b.alt" @click="enlarge(b)"><PhArrowsOut :size="16" /> Enlarge</button><img :src="b.src" :alt="b.alt" loading="lazy" referrerpolicy="no-referrer" /></div>
        <figcaption v-if="b.caption">{{ b.caption }}</figcaption>
      </figure>
      <pre v-else-if="b.kind==='code'"><code>{{b.text}}</code></pre>
      <blockquote v-else-if="b.kind==='callout'"><ReferenceInline :sources="book.references" :source-prefix="sourcePrefix" :text="b.text"/></blockquote>
      <p v-else-if="b.kind==='equation'" class="equation"><code>{{b.text}}</code></p>
      <ol v-else-if="b.kind==='list'&&b.ordered"><li v-for="(item,j) in b.items" :key="j"><ReferenceInline :sources="book.references" :source-prefix="sourcePrefix" :text="item"/></li></ol>
      <ul v-else-if="b.kind==='list'"><li v-for="(item,j) in b.items" :key="j"><ReferenceInline :sources="book.references" :source-prefix="sourcePrefix" :text="item"/></li></ul>
      <div v-else-if="b.kind==='table'" class="table-area"><div class="sk-table-scroll" tabindex="0" role="region" aria-label="Reference data table"><table class="sk-tabular"><thead><tr><th v-for="(cell,j) in b.headers" :key="j" scope="col"><ReferenceInline :text="cell" :sources="book.references" :source-prefix="sourcePrefix" /></th></tr></thead><tbody><tr v-for="(row,j) in b.rows" :key="j"><td v-for="(cell,k) in row" :key="k"><ReferenceInline :text="cell" :sources="book.references" :source-prefix="sourcePrefix" /></td></tr></tbody></table></div><p v-if="b.headers.length>3" class="table-hint">Swipe to view all columns if needed.</p></div>
    </template>
  <section v-for="group in [{title:'References',list:book.references},{title:'Further reading',list:book.further}].filter(g=>g.list.length)" :key="group.title">
    <h2 :id="anchor(group.title==='References'?'sources-section':'further-reading-section')" tabindex="-1">{{ group.title }}</h2>
    <ol class="reference-list">
      <li v-for="(source,n) in group.list" :id="sourcePrefix+source.key" :key="source.key" tabindex="-1"><span class="ref-marker">{{ group.title === "References" ? n + 1 : "↗" }}</span>
        <a v-if="source.url" :href="source.url" rel="noreferrer">{{ source.label }}</a>
        <span v-else>{{ source.label }}</span>
      </li>
    </ol>
  </section>
  </div>
  </div>
  <dialog ref="viewer" class="viewer" aria-label="Enlarged figure" @click.self="viewer?.close()" @close="selected = undefined">
    <div v-if="selected">
      <button type="button" :disabled="scale <= 1" @click="scale -= 0.5">Zoom out</button>
      <button type="button" :disabled="scale >= 4" @click="scale += 0.5">Zoom in</button>
      <button type="button" @click="viewer?.close()">Close</button>
      <div class="pan"><img :src="selected.src" :alt="selected.alt" :style="{ width: scale*100+'%' }" referrerpolicy="no-referrer" /></div>
      {{ selected.caption }}
    </div>
  </dialog>
</template>

<style scoped>
.reference-body { width:100%; max-width:min(100%,var(--sk-container-reading)); min-width:0; margin-inline:auto; color:var(--sk-text); overflow-wrap:anywhere; }
.reference-body :is(h2,h3),li[id] { scroll-margin-top:1rem; }
.reference-body :is(h2,h3),nav,button,figcaption { font-family:var(--sk-font-ui); }
.reference-body h2 { font-size:clamp(1.45rem,2.5vw,1.95rem); line-height:1.23; letter-spacing:-.035em; margin:2.8rem 0 1rem; }
.reference-body > :first-child { margin-top:0; }
.reference-body h3 { font-size:1.25rem; margin:1.9rem 0 .85rem; }
.reference-body p,.reference-body li { line-height:1.85; }
.reference-body p { margin:0 0 1.15em; }
.reference-body :is(ol,ul) { padding-inline-start:1.45em; margin:1rem 0 1.4em; }
.reference-body li + li { margin-top:.35em; }
.reference-body li::marker { color:var(--sk-action); font-weight:600; }
.reference-body table { width:100%; min-width:max-content; }
.table-area { margin:1.8rem 0; max-width:100%; }
.table-hint { font:.8rem var(--sk-font-ui); color:var(--sk-text-muted); }
.sk-table-scroll,pre,.equation { overflow:auto; max-width:100%; }
.sk-table-scroll { border:1px solid var(--sk-border); border-radius:var(--sk-radius-control); font:.92rem/1.6 var(--sk-font-ui); }
.sk-table-scroll th { background:var(--sk-surface); color:var(--sk-heading); font-weight:650; }
blockquote,pre,.equation { margin:1.8rem 0; padding:1.35rem 1.5rem; background:var(--sk-surface-warm); border-radius:var(--sk-radius-control); border-inline-start:3px solid var(--sk-accent-amber); }
blockquote p:last-child { margin-bottom:0; }
figure { margin:2.2rem 0; }
figure button { display:flex; gap:.4rem; align-items:center; margin:0 0 .6rem auto; cursor:zoom-in; }
.image-frame { padding:1rem; background:var(--sk-surface); border-radius:var(--sk-radius-card); text-align:center; }
figure img { max-width:100%; height:auto; }
figcaption { color:var(--sk-text-muted); font-size:.85rem; line-height:1.5; margin-top:.75rem; text-align:center; }
nav { font-size:.9rem; overflow-wrap:anywhere; }
nav strong { display:block; font-size:.9rem; font-weight:650; color:var(--sk-heading); margin:.25rem .75rem .6rem; }
nav a { display:block; padding:.7rem .75rem; border-radius:var(--sk-radius-control); color:var(--sk-text-muted); line-height:1.45; text-decoration:none; }
nav a:hover { color:var(--sk-action); background:var(--sk-canvas); }
nav .nested { padding-inline-start:1.5rem; font-size:.83rem; }
nav [aria-current] { color:var(--sk-action); background:var(--sk-surface-selected); font-weight:650; }
button { background:var(--sk-canvas); color:var(--sk-heading); border:1px solid var(--sk-border); border-radius:var(--sk-radius-control); min-height:44px; padding:.55rem .9rem; cursor:pointer; }
button:hover { color:var(--sk-action); border-color:var(--sk-action); }
.contents { display:none; }
.outline { position:sticky; top:calc(var(--sk-header-height,5rem) + 1.5rem); max-height:calc(100dvh - var(--sk-header-height,5rem) - 3rem); overflow:auto; align-self:start; padding:.75rem; border-radius:var(--sk-radius-card); background:var(--sk-surface); }
.spread { display:grid; grid-template-columns:minmax(12rem,15rem) minmax(0,var(--sk-container-reading)); justify-content:center; gap:clamp(1.5rem,3vw,3rem); min-width:0; }
dialog { border:1px solid var(--sk-border); border-radius:var(--sk-radius-feature); color:inherit; overscroll-behavior:contain; box-shadow:var(--sk-shadow-overlay); }
dialog[open] { animation:sk-reveal var(--sk-motion-overlay) var(--sk-ease) both; }
dialog::backdrop { background:rgb(25 43 56 / 48%); }
.sheet-handle { width:2.5rem; height:.3rem; border-radius:1rem; background:var(--sk-border); margin:0 auto 1rem; }
.sheet-title,.sheet-title strong,.sheet nav a,.back-top { display:flex; align-items:center; gap:.5rem; }
.sheet-title,.sheet nav a { justify-content:space-between; }
.sheet-title { border-bottom:1px solid var(--sk-border); padding-bottom:.6rem; margin-bottom:.4rem; }
.sheet-title strong { margin:0; }
.sheet nav { padding:1rem; }
.sheet nav a { min-height:44px; }
.sheet nav a svg { flex:none; }
.back-top { margin-top:.65rem; border:0; color:var(--sk-action); background:transparent; }
.reference-list { list-style:none; padding:0!important; font:.95rem/1.6 var(--sk-font-ui); }
.reference-list li { display:flex; gap:.8rem; align-items:baseline; border-bottom:1px solid var(--sk-border); padding:.8rem 0; }
.ref-marker { display:inline-grid; flex:none; place-items:center; min-width:1.75rem; height:1.75rem; background:var(--sk-surface); border-radius:.4rem; font-size:.85rem; }
.reference-list a { overflow-wrap:anywhere; }
.sheet { margin:auto auto 0; width:min(100%,36rem); max-width:100%; max-height:70dvh; padding:0; border-radius:var(--sk-radius-card) var(--sk-radius-card) 0 0; }
.viewer { width:min(95vw,70rem); max-height:94dvh; }
.pan { overflow:auto; max-height:70dvh; }
.pan img { max-width:none; height:auto; }
:global(body:has(.sheet[open])),:global(body:has(.viewer[open])) { overflow:hidden; }
@media(min-width:64rem) and (max-width:79.99rem) { .outline { top:calc(var(--sk-header-height) * 2 + 1rem); max-height:calc(100dvh - var(--sk-header-height) * 2 - 2rem); } }
@media(max-width:63.99rem) { .spread { display:block; padding-bottom:3rem; } .outline { display:none; } .contents { display:flex; align-items:center; gap:.4rem; position:fixed; bottom:calc(1rem + env(safe-area-inset-bottom)); right:1rem; z-index:25; max-width:calc(100vw - 2rem); background:var(--sk-brand); color:var(--sk-canvas); border-radius:var(--sk-radius-control); box-shadow:var(--sk-shadow-overlay); } .contents:hover { background:var(--sk-action-hover); color:var(--sk-canvas); } }
</style>
