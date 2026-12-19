<script setup lang="ts">
import type { ReferenceBodyProps } from '../../types/ui'
import {referenceBlocks} from '~~/shared/site/reference-markdown'
const props=defineProps<ReferenceBodyProps>()
const anchorPrefix=useId()
const anchor=(id:string)=>anchorPrefix+'-'+id
const blocks=computed(()=>referenceBlocks(props.markdown))
const headings=computed(()=>blocks.value.filter(b=>b.kind==='heading'))
const contentsOpen=ref(false)
const activeId=ref('')
const contentsTrigger=ref<HTMLButtonElement|null>(null)
const contentsDialog=ref<HTMLElement|null>(null)
const hasContents=computed(()=>props.showContents&&headings.value.length>1)
const closeContents=()=>{contentsOpen.value=false;nextTick(()=>contentsTrigger.value?.focus())}
function navigateToHeading(id:string){
  contentsOpen.value=false
  activeId.value=id
  nextTick(()=>document.getElementById(anchor(id))?.scrollIntoView({behavior:'instant',block:'start'}))
}
function onDialogKeydown(event:KeyboardEvent){
  if(event.key==='Escape'){event.preventDefault();closeContents()}
  if(event.key!=='Tab')return
  const nodes=contentsDialog.value?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href]')
  if(!nodes?.length)return
  const first=nodes[0],last=nodes[nodes.length-1]
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
}
let observer:IntersectionObserver|undefined
onMounted(()=>{
  if(!hasContents.value)return
  observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting)activeId.value=entry.target.id.replace(anchorPrefix+'-','')
  },{rootMargin:'-15% 0px -65% 0px'})
  for(const heading of headings.value){const node=document.getElementById(anchor(heading.id));if(node)observer.observe(node)}
})
onBeforeUnmount(()=>observer?.disconnect())
watch(contentsOpen,async open=>{
  if(!import.meta.client)return
  document.body.style.overflow=open?'hidden':''
  if(open){await nextTick();contentsDialog.value?.querySelector<HTMLElement>('button')?.focus()}
})
onBeforeUnmount(()=>{if(import.meta.client)document.body.style.overflow=''})

</script>
<template>
  <nav v-if="hasContents" class="reference-contents" aria-label="In this article"><h2>In this article</h2><ul><li v-for="h in headings" :key="h.id"><a :href="'#'+anchor(h.id)" :aria-current="activeId===h.id?'location':undefined" @click="activeId=h.id">{{h.text}}</a></li></ul><a href="#content-title">↑ Back to top</a></nav>
  <button v-if="hasContents" ref="contentsTrigger" class="reference-mobile-trigger" type="button" aria-haspopup="dialog" :aria-expanded="contentsOpen" @click="contentsOpen=true">☰ In this article ⌃</button>
  <div v-if="hasContents&&contentsOpen" class="reference-modal-backdrop" @click.self="closeContents">
    <section ref="contentsDialog" class="reference-modal-sheet" role="dialog" aria-modal="true" aria-label="In this article" @keydown="onDialogKeydown">
      <header><h2>In this article</h2><button type="button" aria-label="Close contents" @click="closeContents">×</button></header>
      <nav aria-label="Article sections"><button v-for="h in headings" :key="h.id" type="button" :aria-current="activeId===h.id?'location':undefined" @click="navigateToHeading(h.id)">{{h.text}}</button></nav>
    </section>
  </div>
  <div class="reference-body">
    <template v-for="(b,i) in blocks" :key="i">
      <h2 v-if="b.kind==='heading'" :id="anchor(b.id)">{{b.text}}</h2>
      <p v-else-if="b.kind==='paragraph'"><ReferenceInline :text="b.text"/></p>
      <pre v-else-if="b.kind==='code'"><code>{{b.text}}</code></pre>
      <blockquote v-else-if="b.kind==='callout'"><ReferenceInline :text="b.text"/></blockquote>
      <p v-else-if="b.kind==='equation'" class="equation"><code>{{b.text}}</code></p>
      <ol v-else-if="b.kind==='list'&&b.ordered"><li v-for="(item,j) in b.items" :key="j"><ReferenceInline :text="item"/></li></ol>
      <ul v-else-if="b.kind==='list'"><li v-for="(item,j) in b.items" :key="j"><ReferenceInline :text="item"/></li></ul>
      <div v-else-if="b.kind==='table'" class="sk-table-scroll" tabindex="0" role="region" aria-label="Reference data table"><table class="sk-tabular"><thead><tr><th v-for="(cell,j) in b.headers" :key="j" scope="col">{{cell}}</th></tr></thead><tbody><tr v-for="(row,j) in b.rows" :key="j"><td v-for="(cell,k) in row" :key="k">{{cell}}</td></tr></tbody></table></div>
    </template>
  </div>
</template>
<style scoped>
.reference-contents{position:sticky;top:calc(var(--sk-header-height) + 1rem);max-height:calc(100dvh - var(--sk-header-height) - 2rem);overflow:auto;margin:0;padding:1rem;border-inline-start:1px solid var(--sk-border);align-self:start}
.reference-contents ul{list-style:none;padding:0}
.reference-contents a{display:block;padding:.45rem .65rem;text-decoration:none;color:var(--sk-text-muted);border-inline-start:3px solid transparent}
.reference-contents a[aria-current=location]{color:var(--sk-action);border-inline-start-color:var(--sk-action);font-weight:700}
.reference-mobile-trigger,.reference-modal-backdrop{display:none}
@media(min-width:64rem){.reference-contents{grid-column:1;grid-row:1}.reference-body{grid-column:2;grid-row:1;min-width:0}.reference-contents:has(+ .reference-body){display:block}}
@media(max-width:63.99rem){.reference-contents{display:none}.reference-mobile-trigger{display:block;position:fixed;z-index:45;right:1rem;bottom:calc(1rem + env(safe-area-inset-bottom));border:0;border-radius:2rem;padding:.8rem 1rem;background:#172744;color:white;box-shadow:0 .4rem 1.5rem #17274433}.reference-modal-backdrop{display:flex;position:fixed;inset:0;z-index:60;align-items:flex-end;background:#101b31aa}.reference-modal-sheet{width:100%;max-height:75dvh;overflow:auto;border-radius:1.25rem 1.25rem 0 0;background:white;padding:1.25rem;padding-bottom:calc(1.25rem + env(safe-area-inset-bottom))}.reference-modal-sheet header{display:flex;align-items:center;justify-content:space-between}.reference-modal-sheet header button{font-size:1.75rem}.reference-modal-sheet nav{display:grid}.reference-modal-sheet nav button{text-align:left;padding:1rem;border:0;border-bottom:1px solid var(--sk-border);background:white;color:var(--sk-text)}.reference-modal-sheet nav button[aria-current=location]{background:#eaf2ff;color:var(--sk-action)}}
.reference-contents h2{font-size:var(--sk-type-body);margin-block-start:0}
.reference-body h2{scroll-margin-block-start:calc(var(--sk-header-height) + 2rem)}
.reference-body table{width:100%}
.reference-body .sk-table-scroll{border:1px solid var(--sk-border);border-radius:var(--sk-radius-control)}
pre,.equation{overflow:auto;padding:1rem;background:var(--sk-surface);border-radius:var(--sk-radius-control)}blockquote{border-inline-start:3px solid var(--sk-border);padding-inline-start:1rem;margin-inline:0}</style>
