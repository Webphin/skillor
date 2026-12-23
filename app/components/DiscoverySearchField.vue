<script setup lang="ts">
import type { SearchFieldEvents, SearchFieldProps, SearchSuggestion } from '../../types/ui'
import type { DiscoverySearchResponse } from '../../types/discovery'
import { boundedQuery, sections, supporting } from '~~/shared/site/navigation'

const props = defineProps<SearchFieldProps>()
const emit = defineEmits<SearchFieldEvents>()
const route = useRoute()
const root = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const open = ref(false)
const loading = ref(false)
const unavailable = ref(false)
const matches = ref<SearchSuggestion[]>([])
const activeIndex = ref(-1)
const query = computed(() => boundedQuery(props.modelValue))
const panelVisible = computed(() => open.value && !!query.value)
const listId = computed(() => props.id + '-suggestions')
const activeId = computed(() => activeIndex.value >= 0 ? listId.value + '-' + activeIndex.value : undefined)
const destinations = computed<SearchSuggestion[]>(() => {
  if (props.mode !== 'header' || query.value.length < 2) return []
  const q = query.value.toLowerCase()
  return [...sections, ...supporting]
    .filter(item => [item.label, item.description].some(value => value.toLowerCase().includes(q)))
    .slice(0, 3)
    .map(item => ({ title: item.label, url: item.path, kind: 'Destination' }))
})
const suggestions = computed(() => [...matches.value, ...destinations.value].slice(0, 7))

let timer: ReturnType<typeof setTimeout> | undefined
let controller: AbortController | undefined
let generation = 0

function cancelRequest() {
  generation++
  if (timer !== undefined) clearTimeout(timer)
  timer = undefined
  controller?.abort()
  controller = undefined
  loading.value = false
}

function close() {
  open.value = false
  activeIndex.value = -1
  cancelRequest()
}

function requestSuggestions(immediate = false) {
  cancelRequest()
  matches.value = []
  unavailable.value = false
  activeIndex.value = -1
  if (!import.meta.client || !open.value || query.value.length < 2) return
  loading.value = true
  const requestId = generation
  const q = query.value
  const request = {
    q,
    ...(props.scope ? { scope: props.scope } : {}),
    ...(props.contentType ? { type: props.contentType } : {}),
    ...(props.category ? { category: props.category } : {}),
    ...(props.eventStatus ? { eventStatus: props.eventStatus } : {}),
  }
  async function run() {
    timer = undefined
    const abort = new AbortController()
    controller = abort
    try {
      const result = await $fetch<DiscoverySearchResponse>('/api/v1/discovery', { query: request, signal: abort.signal })
      if (requestId !== generation) return
      unavailable.value = result.status !== 'ready'
      if (result.status === 'ready') {
        activeIndex.value = -1
        matches.value = result.items.slice(0, 5).map(item => ({ title: item.title, url: item.url, kind: item.type }))
      }
    } catch {
      if (requestId === generation) unavailable.value = true
    } finally {
      if (requestId === generation) {
        loading.value = false
        controller = undefined
      }
    }
  }
  if (immediate) void run()
  else timer = setTimeout(() => void run(), 220)
}

function activate() {
  if (open.value) return
  open.value = true
  emit('activate')
  requestSuggestions()
}

function update(event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return
  if (!open.value) activate()
  emit('update:modelValue', event.target.value)
}

function clear() {
  emit('update:modelValue', '')
  close()
  input.value?.focus()
  if (props.mode !== 'header') emit('submit')
}

function move(direction: number) {
  activate()
  if (!suggestions.value.length) return
  const count = suggestions.value.length
  activeIndex.value = activeIndex.value < 0
    ? (direction > 0 ? 0 : count - 1)
    : (activeIndex.value + direction + count) % count
  nextTick(() => document.getElementById(activeId.value ?? '')?.scrollIntoView({ block: 'nearest' }))
}

async function select(item: SearchSuggestion) {
  close()
  await navigateTo(item.url)
}

function submit() {
  const selected = suggestions.value[activeIndex.value]
  if (panelVisible.value && selected) {
    void select(selected)
    return
  }
  if (props.mode === 'header') {
    activate()
    requestSuggestions(true)
  } else {
    close()
    emit('submit')
  }
}

function onFocusOut(event: FocusEvent) {
  if (!(event.relatedTarget instanceof Node) || !root.value?.contains(event.relatedTarget)) close()
}

function onOutside(event: PointerEvent) {
  if (event.target instanceof Node && !root.value?.contains(event.target)) close()
}

watch([query, () => props.scope, () => props.contentType, () => props.category, () => props.eventStatus], () => {
  if (open.value) requestSuggestions()
})
watch(() => route.fullPath, close)
onMounted(() => document.addEventListener('pointerdown', onOutside))
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onOutside)
  cancelRequest()
})
</script>

<template>
  <div ref="root" class="discovery-field" :class="{ 'discovery-field--header': mode === 'header' }" @focusout="onFocusOut">
    <form class="discovery-field-form" role="search" :aria-label="label" @submit.prevent="submit">
      <button v-if="mode === 'header'" type="submit" class="discovery-icon-button" aria-label="Search">
        <SkillorIcon name="search" :size="21" />
      </button>
      <SkillorIcon v-else name="search" :size="23" class="discovery-field-icon" />
      <label class="discovery-hidden" :for="id">{{ label }}</label>
      <input
        :id="id"
        ref="input"
        :value="modelValue"
        type="search"
        role="combobox"
        autocomplete="off"
        maxlength="120"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        :aria-expanded="panelVisible"
        :aria-controls="panelVisible ? listId : undefined"
        :aria-activedescendant="panelVisible ? activeId : undefined"
        :placeholder="placeholder"
        @focus="activate"
        @input="update"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.esc.stop.prevent="close"
      />
      <button v-if="modelValue" class="discovery-icon-button" type="button" aria-label="Clear search" @click="clear">
        <SkillorIcon name="close" :size="18" />
      </button>
      <button v-if="mode !== 'header'" class="discovery-submit" type="submit">Search</button>
    </form>
    <div v-if="panelVisible" class="discovery-suggestions">
      <p class="discovery-panel-label">Suggestions</p>
      <ul :id="listId" role="listbox" :aria-label="'Suggestions for ' + query" :aria-busy="loading">
        <li
          v-for="(item, index) in suggestions"
          :id="listId + '-' + index"
          :key="item.url"
          role="option"
          :aria-selected="activeIndex === index"
          class="discovery-option"
          @pointerdown.prevent
          @click="select(item)"
        >
          <SkillorIcon name="search" :size="18" />
          <span class="discovery-option-text"><strong>{{ item.title }}</strong><span>{{ item.kind }}</span></span>
          <SkillorIcon name="arrow" :size="16" />
        </li>
      </ul>
      <p v-if="query.length < 2" class="discovery-message" role="status">Enter at least two characters for suggestions.</p>
      <p v-else-if="loading" class="discovery-message" role="status">Finding relevant content…</p>
      <p v-else-if="unavailable" class="discovery-message" role="status">Content suggestions are unavailable right now.</p>
      <p v-else-if="!suggestions.length" class="discovery-message" role="status">No matching suggestions. Try another phrase.</p>
      <NuxtLink
        v-if="mode === 'header'"
        class="discovery-all-link"
        :to="{ path: '/search', query: { q: query } }"
        @click="close"
      >View all results <SkillorIcon name="arrow" :size="18" /></NuxtLink>
      <button v-else class="discovery-all-link" type="button" @click="close(); emit('submit')">
        Show matching results <SkillorIcon name="arrow" :size="18" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.discovery-field { position:relative; width:100%; min-width:0; max-width:57rem; }
.discovery-field-form { display:flex; align-items:center; gap:.65rem; min-height:3.5rem; padding:.35rem .4rem .35rem 1rem; color:var(--sk-heading); background:var(--sk-canvas); border:1px solid var(--sk-control-border); border-radius:var(--sk-radius-control); transition:box-shadow var(--sk-motion-fast),border-color var(--sk-motion-fast); }
.discovery-field-form:focus-within { border-color:var(--sk-action); box-shadow:0 0 0 3px var(--sk-surface-selected); }
.discovery-field-form input { flex:1 1 0; width:100%; min-width:0; border:0; outline:0; background:transparent; color:inherit; font:inherit; }
.discovery-field-form input::placeholder { color:var(--sk-text-muted); opacity:1; }
.discovery-field-form input::-webkit-search-cancel-button { display:none; }
.discovery-field-icon { color:var(--sk-text-muted); flex:none; }
.discovery-icon-button { display:grid; place-items:center; flex:none; inline-size:2.5rem; block-size:2.5rem; padding:0; border:0; border-radius:var(--sk-radius-control); background:transparent; color:var(--sk-heading); cursor:pointer; }
.discovery-icon-button:hover { background:var(--sk-surface-selected); color:var(--sk-action); }
.discovery-submit { flex:none; background:var(--sk-action); color:var(--sk-action-text); border:0; border-radius:.45rem; padding:.65rem 1.15rem; min-height:2.65rem; font:inherit; font-weight:650; cursor:pointer; }
.discovery-submit:hover { background:var(--sk-action-hover); }
.discovery-field--header .discovery-field-form { min-height:2.8rem; padding:.1rem .4rem .1rem .7rem; background:var(--sk-surface); border-color:var(--sk-border); font-size:.9rem; }
.discovery-field--header .discovery-field-form:focus-within { background:var(--sk-canvas); border-color:var(--sk-action); }
.discovery-suggestions { position:absolute; z-index:5; top:calc(100% + .6rem); inset-inline:0; border:1px solid var(--sk-border); background:var(--sk-canvas); border-radius:var(--sk-radius-card); box-shadow:var(--sk-shadow-overlay); max-height:min(55vh,29rem); overflow:auto; padding:.55rem; animation:sk-reveal var(--sk-motion-overlay) var(--sk-ease) both; }
.discovery-panel-label { font-size:.78rem; color:var(--sk-text-muted); margin:.4rem .7rem; font-weight:600; }
.discovery-suggestions ul { padding:0; margin:0; list-style:none; }
.discovery-option { display:flex; gap:.8rem; align-items:center; min-width:0; min-height:3rem; padding:.7rem; border-radius:var(--sk-radius-control); color:var(--sk-heading); cursor:pointer; }
.discovery-option:hover,.discovery-option[aria-selected=true] { background:var(--sk-surface-selected); }
.discovery-option svg { flex:none; color:var(--sk-text-muted); }
.discovery-option-text { display:grid; flex:1; min-width:0; gap:.15rem; overflow-wrap:anywhere; }
.discovery-option-text strong { font-size:.94rem; font-weight:600; line-height:1.35; }
.discovery-option-text span,.discovery-message { color:var(--sk-text-muted); font-size:.82rem; }
.discovery-option-text span { text-transform:capitalize; }
.discovery-message { margin:.55rem .7rem; line-height:1.45; }
.discovery-all-link { display:flex; align-items:center; justify-content:space-between; gap:.5rem; width:100%; padding:.85rem .7rem; border:0; border-top:1px solid var(--sk-border); background:transparent; color:var(--sk-action); font:inherit; font-size:.9rem; font-weight:650; text-align:start; cursor:pointer; text-decoration:none; }
.discovery-all-link:hover { background:var(--sk-surface); }
.discovery-hidden { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; }
@media(max-width:24rem) { .discovery-field-form { gap:.25rem; padding-inline:.4rem; } .discovery-submit { padding-inline:.6rem; font-size:.9rem; } .discovery-icon-button { inline-size:2.25rem; } }
</style>
