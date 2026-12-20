<script setup lang="ts">
import type { ReferenceBodyProps } from '../../types/ui'
import type { ArticleFigure } from '../../types/markdown'
import {referenceBlocks} from '~~/shared/site/reference-markdown'
const props=defineProps<ReferenceBodyProps>()
const anchorPrefix=useId()
const anchor=(id:string)=>props.showContents?id:anchorPrefix+'-'+id
const blocks=computed(()=>referenceBlocks(props.markdown))
const headings=computed(()=>blocks.value.filter(b=>b.kind==='heading'))
const mobileContentsOpen=ref(false)
const contentsId=useId()
const activeHeading=ref('')
const readingProgress=ref(0)
function updateReadingProgress(){
 const content=articleRoot.value
 if(!content)return
 const rect=content.getBoundingClientRect()
 const traversable=Math.max(1,rect.height-window.innerHeight*.55)
 readingProgress.value=Math.round(Math.min(100,Math.max(0,(-rect.top+window.innerHeight*.25)/traversable*100)))
}
const imageViewer=ref<HTMLDialogElement|null>(null)
const figureTrigger=ref<HTMLElement|null>(null)
const selectedFigure=ref<ArticleFigure|null>(null)
const figureZoom=ref(1)
const copiedCodeIndex=ref<number|null>(null)
const codeCopyMessage=ref('')
const articleRoot=ref<HTMLElement|null>(null)
async function copyCode(text:string,index:number){
 try{await navigator.clipboard.writeText(text);copiedCodeIndex.value=index;codeCopyMessage.value='Code copied'}
 catch{copiedCodeIndex.value=null;codeCopyMessage.value='Copy unavailable. Select the code to copy it.'}
}
function openFigure(figure:ArticleFigure){
 figureTrigger.value=document.activeElement instanceof HTMLElement?document.activeElement:null
 selectedFigure.value=figure
 figureZoom.value=1
 nextTick(()=>imageViewer.value?.showModal())
}
function closeFigure(){imageViewer.value?.close()}
function handleFigureClosed(){selectedFigure.value=null;figureZoom.value=1;figureTrigger.value?.focus({preventScroll:true});figureTrigger.value=null}
function zoomFigure(delta:number){figureZoom.value=Math.min(3,Math.max(1,Math.round((figureZoom.value+delta)*10)/10))}
const mobileTrigger=ref<HTMLButtonElement|null>(null)
const mobilePanel=ref<HTMLElement|null>(null)
watch(mobileContentsOpen,async open=>{if(open){await nextTick();mobilePanel.value?.querySelector('a')?.focus({preventScroll:true})}})
function dismissContents(restoreFocus=false){
 mobileContentsOpen.value=false
 if(restoreFocus)nextTick(()=>mobileTrigger.value?.focus())
}
function focusHeading(id:string){
 dismissContents()
 nextTick(()=>document.getElementById(anchor(id))?.focus({preventScroll:true}))
}
function handleResize(){
 if(window.matchMedia('(min-width: 64rem)').matches&&mobileContentsOpen.value)dismissContents()
 updateActiveHeading()
}
function handleEscape(event:KeyboardEvent){
 if(event.key==='Escape'&&mobileContentsOpen.value)dismissContents(true)
 if(event.key==='Tab'&&mobileContentsOpen.value){
  const links=[...(mobilePanel.value?.querySelectorAll<HTMLElement>('a,button')??[])]
  if(!links.length)return
  const first=links[0],last=links[links.length-1]
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus({preventScroll:true})}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus({preventScroll:true})}
 }
}
function updateActiveHeading(){
 if(!props.showContents||!headings.value.length)return
 const threshold=140
 let active=headings.value[0]?.id??''
 for(const heading of headings.value){
  const node=document.getElementById(anchor(heading.id))
  if(node&&node.getBoundingClientRect().top<=threshold)active=heading.id
 }
 activeHeading.value=active
}
onMounted(()=>{
 window.addEventListener('keydown',handleEscape)
 window.addEventListener('scroll',updateActiveHeading,{passive:true})
 window.addEventListener('scroll',updateReadingProgress,{passive:true})
 window.addEventListener('resize',updateReadingProgress)
 window.addEventListener('resize',handleResize)
 updateActiveHeading()
 updateReadingProgress()
})
onUnmounted(()=>{
 window.removeEventListener('keydown',handleEscape)
 window.removeEventListener('scroll',updateActiveHeading)
 window.removeEventListener('scroll',updateReadingProgress)
 window.removeEventListener('resize',updateReadingProgress)
 window.removeEventListener('resize',handleResize)
})
</script>
<template>
  <button v-if="showContents&&headings.length>1" ref="mobileTrigger" class="reference-mobile-trigger" type="button" aria-label="Toggle article contents" :aria-expanded="mobileContentsOpen"  :aria-controls="contentsId" @click="mobileContentsOpen=!mobileContentsOpen">In this article <span aria-hidden="true">☰</span></button><button v-if="showContents&&headings.length>1&&mobileContentsOpen" type="button" class="reference-mobile-backdrop" aria-label="Close article contents" @click="dismissContents(true)"></button><nav v-if="showContents&&headings.length>1"  ref="mobilePanel" :id="contentsId" class="reference-contents" :class="{'reference-contents--open':mobileContentsOpen}" aria-label="In this article"><div class="reference-contents-heading"><h2>In this article</h2><button v-if="mobileContentsOpen" type="button" class="reference-contents-close" aria-label="Close article contents" @click="dismissContents(true)">Close</button></div><ul><li v-for="h in headings" :key="h.id" :class="{'reference-contents-subheading':h.level===3}"><a :href="'#'+anchor(h.id)" :aria-current="activeHeading===h.id?'location':undefined" @click="focusHeading(h.id)">{{h.text}}</a></li></ul></nav>
  <div v-if="showContents" class="reference-reading-progress" role="progressbar" aria-label="Article reading progress" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="readingProgress"><span :style="{width:readingProgress+'%'}"></span></div>
  <div ref="articleRoot" class="reference-body"><p class="visually-hidden" role="status">{{codeCopyMessage}}</p>
    <template v-for="(b,i) in blocks" :key="i">
      <h2 v-if="b.kind==='heading'&&b.level===2" :id="anchor(b.id)" tabindex="-1">{{b.text}}</h2>
      <h3 v-else-if="b.kind==='heading'&&b.level===3" :id="anchor(b.id)" tabindex="-1">{{b.text}}</h3>
      <p v-else-if="b.kind==='paragraph'"><ReferenceInline :text="b.text"/></p>
      <figure v-else-if="b.kind==='image'" class="reference-figure"><button type="button" class="reference-figure-open" :aria-label="'Enlarge image: '+b.alt" @click="openFigure(b)"><img :src="b.src" :alt="b.alt" loading="lazy" decoding="async"/></button><figcaption v-if="b.caption">{{b.caption}}</figcaption></figure>
      <div v-else-if="b.kind==='code'" class="reference-code-example"><div class="reference-code-header"><span>{{b.language||'Code example'}}</span><button type="button" :aria-label="'Copy code example '+(i+1)" @click="copyCode(b.text,i)">{{copiedCodeIndex===i?'Copied':'Copy code'}}</button></div><pre><code>{{b.text}}</code></pre></div>
      <blockquote v-else-if="b.kind==='callout'"><ReferenceInline :text="b.text"/></blockquote>
      <p v-else-if="b.kind==='equation'" class="equation"><code>{{b.text}}</code></p>
      <ol v-else-if="b.kind==='list'&&b.ordered"><li v-for="(item,j) in b.items" :key="j"><ReferenceInline :text="item"/></li></ol>
      <ul v-else-if="b.kind==='list'"><li v-for="(item,j) in b.items" :key="j"><ReferenceInline :text="item"/></li></ul>
      <div v-else-if="b.kind==='table'" class="sk-table-scroll" tabindex="0" role="region" aria-label="Reference data table"><table class="sk-tabular"><thead><tr><th v-for="(cell,j) in b.headers" :key="j" scope="col">{{cell}}</th></tr></thead><tbody><tr v-for="(row,j) in b.rows" :key="j"><td v-for="(cell,k) in row" :key="k">{{cell}}</td></tr></tbody></table></div>
    </template>
  </div>
  <dialog ref="imageViewer" class="reference-image-viewer" aria-label="Article image viewer" @close="handleFigureClosed">
    <div v-if="selectedFigure" class="reference-image-viewer-inner">
      <div class="reference-image-toolbar"><span>Image detail</span><div class="reference-image-actions"><button type="button" :disabled="figureZoom<=1" aria-label="Zoom out" @click="zoomFigure(-.5)">−</button><span aria-live="polite">{{Math.round(figureZoom*100)}}%</span><button type="button" :disabled="figureZoom>=3" aria-label="Zoom in" @click="zoomFigure(.5)">+</button><button type="button" @click="closeFigure">Close</button></div></div>
      <div class="reference-image-scroll"><img :src="selectedFigure.src" :alt="selectedFigure.alt" :style="{width:(figureZoom*100)+'%',maxWidth:'none'}"/></div>
      <p v-if="selectedFigure.caption" class="sk-caption">{{selectedFigure.caption}}</p>
    </div>
  </dialog>
</template>
<style scoped>
.reference-mobile-trigger{display:none}
@media(max-width:63.999rem){:global(.sk-editorial) .reference-mobile-trigger{display:flex;position:fixed;z-index:35;bottom:1.25rem;right:1.25rem;gap:.75rem;align-items:center;padding:.85rem 1rem;border:1px solid var(--sk-border);border-radius:2rem;background:var(--sk-surface);color:var(--sk-text);box-shadow:0 .5rem 1.5rem rgb(0 0 0 / .15);cursor:pointer}:global(.sk-editorial) .reference-contents{display:none}:global(.sk-editorial) .reference-contents--open{display:block;position:fixed;z-index:34;bottom:4.75rem;right:1.25rem;left:1.25rem;max-height:60vh;overflow:auto;box-shadow:0 .5rem 2rem rgb(0 0 0 / .2)}}

.reference-contents{margin-block-end:var(--sk-space-6);padding:var(--sk-space-4);background:var(--sk-surface);border-radius:var(--sk-radius-card)}
.reference-contents h2{font-size:var(--sk-type-body);margin-block-start:0}
@media(min-width:64rem){
  :global(.sk-editorial) .reference-contents{position:sticky;top:calc(var(--sk-header-height) + 1rem);float:left;width:clamp(12rem,19vw,16rem);margin-inline-start:calc(-1 * clamp(13rem,20vw,17rem));max-height:calc(100vh - var(--sk-header-height) - 2rem);overflow:auto}
}
@media(max-width:63.999rem){
  :global(.sk-editorial) .reference-contents:not(.reference-contents--open){display:none}
  :global(.sk-editorial) .reference-contents--open{position:fixed;max-width:calc(100vw - 2.5rem);overflow-wrap:anywhere}
}
.reference-body h2{scroll-margin-block-start:calc(var(--sk-header-height) + 2rem)}
.reference-body table{width:100%}
.reference-body .sk-table-scroll{border:1px solid var(--sk-border);border-radius:var(--sk-radius-control)}
pre,.equation{overflow:auto;padding:1rem;background:var(--sk-surface);border-radius:var(--sk-radius-control)}blockquote{border-inline-start:3px solid var(--sk-border);padding-inline-start:1rem;margin-inline:0}
.reference-contents-subheading{padding-inline-start:1rem;font-size:.93em}
.reference-body h3{scroll-margin-block-start:6rem;font-size:clamp(1.12rem,1.7vw,1.35rem)}
.reference-body h2{scroll-margin-block-start:6rem}
.reference-mobile-trigger:focus-visible,.reference-contents a:focus-visible{outline:2px solid currentColor;outline-offset:3px}
@media(prefers-reduced-motion:reduce){.reference-body{scroll-behavior:auto}}

.reference-mobile-backdrop{display:none}
@media(max-width:63.999rem){
:global(.sk-editorial) .reference-mobile-backdrop{display:block;position:fixed;inset:0;z-index:33;background:rgb(0 0 0 / .32);border:0;cursor:pointer}
:global(.sk-editorial) .reference-contents--open{background:var(--sk-surface);border:1px solid var(--sk-border);border-radius:1rem;padding:1rem}
}

.reference-contents a[aria-current="location"]{font-weight:700;color:var(--sk-action);border-inline-start:2px solid currentColor;padding-inline-start:.5rem}

.reference-figure{margin:1.5rem 0;max-width:100%}
.reference-figure img{display:block;max-width:100%;height:auto;object-fit:contain;border-radius:.5rem}
.reference-figure figcaption{margin-block-start:.6rem;color:var(--sk-text-muted);font-size:.875rem;line-height:1.5}

.reference-contents-heading{display:flex;justify-content:space-between;align-items:center;gap:1rem}
.reference-contents-close{border:1px solid var(--sk-border);border-radius:.5rem;background:var(--sk-surface);color:var(--sk-text);padding:.3rem .6rem;cursor:pointer}
.reference-contents-close:focus-visible{outline:2px solid currentColor;outline-offset:3px}

.reference-figure-open{display:block;width:100%;padding:0;border:0;background:transparent;text-align:left;cursor:zoom-in}
.reference-figure-open:focus-visible{outline:3px solid var(--sk-action);outline-offset:4px}
.reference-image-viewer{width:min(94vw,70rem);max-width:94vw;max-height:90vh;border:1px solid var(--sk-border);border-radius:1rem;background:var(--sk-surface);color:var(--sk-text);padding:1rem}
.reference-image-viewer::backdrop{background:rgb(0 0 0 / .76)}
.reference-image-toolbar,.reference-image-actions{display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap}
.reference-image-actions button{padding:.4rem .75rem;border:1px solid var(--sk-border);border-radius:.4rem;background:var(--sk-surface);color:var(--sk-text);cursor:pointer}
.reference-image-actions button:disabled{opacity:.45;cursor:not-allowed}
.reference-image-scroll{max-height:70vh;overflow:auto;overscroll-behavior:contain;margin-block:1rem}
.reference-image-scroll img{display:block;height:auto}

.reference-code-example{margin:1.25rem 0;border:1px solid var(--sk-border);border-radius:.65rem;overflow:hidden}
.reference-code-header{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.5rem .75rem;background:var(--sk-surface);font-size:.85rem}
.reference-code-header button{padding:.25rem .65rem;border:1px solid var(--sk-border);border-radius:.35rem;background:transparent;color:inherit;cursor:pointer}
.reference-code-header button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.reference-code-example pre{margin:0;padding:1rem;overflow-x:auto}
.visually-hidden{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}

.reference-reading-progress{height:3px;position:fixed;top:0;left:0;right:0;z-index:50;pointer-events:none;background:transparent}
.reference-reading-progress span{display:block;height:100%;background:var(--sk-action);transition:width .12s linear}
@media(prefers-reduced-motion:reduce){.reference-reading-progress span{transition:none}}
</style>
