<script setup lang="ts">
import type { ReferenceBodyProps } from '../../types/ui'
import type { ReferenceBlock } from '../../types/markdown'
import { edition } from '~~/shared/site/editorial'
import { referenceBlocks } from '~~/shared/site/reference-markdown'

const props = defineProps<ReferenceBodyProps>()
const book = computed(() => edition(props.markdown))
const blocks = computed(() => referenceBlocks(book.value.text))
const headings = computed(() => blocks.value.filter(block => block.kind === 'heading'))
const prefix = useId()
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
    let found = headings.value[0]?.id
    for (const heading of headings.value) {
      const node = document.getElementById(anchor(heading.id))
      if (node && node.getBoundingClientRect().top <= 145) found = heading.id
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
  heading?.scrollIntoView({ block: 'start' })
  history.replaceState(history.state, '', '#' + encodeURIComponent(anchor(id)))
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
  <div :class="{ spread: showContents && headings.length > 1 }">
    <template v-if="showContents && headings.length > 1">
      <nav class="outline" aria-label="On this page">
        <strong>On this page</strong>
        <a v-for="h in headings" :key="h.id" :class="{ nested: h.nested }" :href="'#'+anchor(h.id)"
          :aria-current="current === h.id ? 'location' : undefined" @click.prevent="jump(h.id)">{{ h.text }}</a>
      </nav>
      <button class="contents" type="button" aria-haspopup="dialog" @click="sheet?.showModal()">Contents</button>
      <dialog ref="sheet" class="sheet" aria-label="On this page" @click.self="sheet?.close()"
        @touchstart="start = $event.touches[0]?.clientY || 0" @touchend="finishSwipe">
        <nav>
          <button type="button" @click="sheet?.close()">Close</button>
          <a v-for="h in headings" :key="h.id" :class="{ nested: h.nested }" :href="'#'+anchor(h.id)"
            :aria-current="current === h.id ? 'location' : undefined" @click.prevent="jump(h.id)">{{ h.text }}</a>
        </nav>
      </dialog>
    </template>
  <div class="reference-body">
    <template v-for="(b,i) in blocks" :key="i">
      <h3 v-if="b.kind==='heading' && b.nested" :id="anchor(b.id)" tabindex="-1">{{ b.text }}</h3>
      <h2 v-else-if="b.kind==='heading'" tabindex="-1" :id="anchor(b.id)">{{b.text}}</h2>
      <p v-else-if="b.kind==='paragraph'"><ReferenceInline :sources="book.references" :text="b.text"/></p>
      <StudyVisual v-else-if="b.kind==='visual'" :spec="b.spec" />
      <figure v-else-if="b.kind==='figure'">
        <button type="button" :aria-label="'Enlarge '+b.alt" @click="enlarge(b)"><img :src="b.src" :alt="b.alt" loading="lazy" referrerpolicy="no-referrer" /></button>
        <figcaption v-if="b.caption">{{ b.caption }}</figcaption>
      </figure>
      <pre v-else-if="b.kind==='code'"><code>{{b.text}}</code></pre>
      <blockquote v-else-if="b.kind==='callout'"><ReferenceInline :sources="book.references" :text="b.text"/></blockquote>
      <p v-else-if="b.kind==='equation'" class="equation"><code>{{b.text}}</code></p>
      <ol v-else-if="b.kind==='list'&&b.ordered"><li v-for="(item,j) in b.items" :key="j"><ReferenceInline :sources="book.references" :text="item"/></li></ol>
      <ul v-else-if="b.kind==='list'"><li v-for="(item,j) in b.items" :key="j"><ReferenceInline :sources="book.references" :text="item"/></li></ul>
      <div v-else-if="b.kind==='table'" class="sk-table-scroll" tabindex="0" role="region" aria-label="Reference data table"><table class="sk-tabular"><thead><tr><th v-for="(cell,j) in b.headers" :key="j" scope="col">{{cell}}</th></tr></thead><tbody><tr v-for="(row,j) in b.rows" :key="j"><td v-for="(cell,k) in row" :key="k">{{cell}}</td></tr></tbody></table></div>
    </template>
  </div>
  </div>
  <section v-for="group in [{title:'References',list:book.references},{title:'Further reading',list:book.further}].filter(g=>g.list.length)" :key="group.title">
    <h2>{{ group.title }}</h2>
    <ol>
      <li v-for="source in group.list" :id="'source-'+source.key" :key="source.key">
        <a v-if="source.url" :href="source.url" rel="noreferrer">{{ source.label }}</a>
        <span v-else>{{ source.label }}</span>
      </li>
    </ol>
  </section>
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
.reference-body { max-width:68ch; min-width:0; margin:auto; overflow-wrap:anywhere }
.reference-body :is(h2,h3),li[id] { scroll-margin-top:7rem }
.reference-body :is(h2,h3),nav,button,figcaption { font-family:Inter,sans-serif }
.reference-body p { line-height:1.8 }
.reference-body table { width:100% }
.sk-table-scroll,pre,.equation { overflow:auto; max-width:100% }
blockquote,pre,.equation { margin:1.5rem 0; padding:1.15rem; background:#fffbf3; border-inline-start:3px solid #bc691a }
figure { margin:2rem 0 }
figure button { padding:0; border:none; cursor:zoom-in }
figure img { max-width:100%; height:auto }
figcaption { font-size:.9rem; color:var(--sk-text-muted) }
nav { padding:1rem; font-size:.94rem; overflow-wrap:anywhere }
nav a { display:block; padding:.7rem; text-decoration:none; color:inherit }
nav .nested { padding-left:1.65rem }
nav [aria-current] { color:#924509; background:#fff3df; border-radius:.5rem; font-weight:600 }
button { background:white; border:1px solid var(--sk-border); border-radius:.7rem; min-height:44px; padding:.5rem .85rem; cursor:pointer }
.contents { display:none }
.outline { position:sticky; top:6rem; max-height:calc(100dvh - 7rem); overflow:auto; align-self:start }
.spread { display:grid; grid-template-columns:minmax(12rem,23%) minmax(0,1fr); gap:2rem }
dialog { border:none; border-radius:1rem; color:inherit; overscroll-behavior:contain }
dialog::backdrop { background:rgb(15 25 42 / 50%) }
.sheet { margin:auto auto 0; width:min(100%,36rem); max-width:100%; max-height:70dvh; padding:0; border-radius:1rem 1rem 0 0 }
.viewer { width:95vw; max-height:94dvh }
.pan { overflow:auto; max-height:70dvh }
.pan img { max-width:none; height:auto }
:global(body:has(.sheet[open])),:global(body:has(.viewer[open])) { overflow:hidden }
@media(max-width:63.99rem) {
 .spread { display:block }
 .outline { display:none }
 .contents { display:block; position:fixed; bottom:calc(1rem + env(safe-area-inset-bottom)); right:1rem; z-index:25; box-shadow:0 3px 20px #142c4326; background:#183349; color:white; border-radius:2rem }
}
</style>
