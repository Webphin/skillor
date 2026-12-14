<script setup lang="ts">
import { primary, boundedQuery, safeReturnTo } from '~~/shared/site/navigation'
const route = useRoute()
const root = ref<HTMLElement|null>(null)
let desktop: MediaQueryList | undefined
const config = useRuntimeConfig()
const menuOpen = ref(false)
const learnOpen = ref(false)
const searchOpen = ref(false)
const profileOpen = ref(false)
const profileButton = ref<HTMLButtonElement|null>(null)
const profilePanel = ref<HTMLElement|null>(null)
const signingOut = ref(false)
const signOutError = ref(false)
const query = ref('')
const menuButton = ref<HTMLButtonElement|null>(null)
const learnButton = ref<HTMLButtonElement|null>(null)
const searchButton = ref<HTMLButtonElement|null>(null)
const searchInput = ref<HTMLInputElement|null>(null)
const account=useState<boolean>('review-account',()=>false)
const {data}=await useFetch('/api/v1/review-session',{key:'review-account-status'})
watch(data,v=>{account.value=!!v?.signedIn;if(!account.value)profileOpen.value=false},{immediate:true})
const loginLink=computed(()=>'/auth/login?'+new URLSearchParams({returnTo:safeReturnTo(route.fullPath)}))
const signupLink=computed(()=>loginLink.value+'&screen_hint=signup')
async function signOut(){
  if(signingOut.value)return
  signingOut.value=true;signOutError.value=false
  try{await $fetch('/api/v1/review-sign-out',{method:'POST',headers:{'x-skillor-review-action':'1'}});window.location.assign('/')}
  catch{signOutError.value=true;signingOut.value=false}
}
const active = (path: string) => route.path === path || route.path.startsWith(path + '/')
function closePanels(restore = false) {
  const target = profileOpen.value ? profileButton.value : searchOpen.value ? searchButton.value : menuOpen.value ? menuButton.value : learnOpen.value ? learnButton.value : null
  searchOpen.value = false; menuOpen.value = false; learnOpen.value = false; profileOpen.value = false
  if (restore) nextTick(() => target?.focus())
}
function toggleProfile(){
  const next=!profileOpen.value
  closePanels();profileOpen.value=next;signOutError.value=false
  nextTick(()=>{if(next)profilePanel.value?.querySelector<HTMLElement>('a,button')?.focus();else profileButton.value?.focus()})
}
function onProfileFocusOut(event:FocusEvent){
  if(event.relatedTarget instanceof Node&&event.currentTarget instanceof HTMLElement&&!event.currentTarget.contains(event.relatedTarget))profileOpen.value=false
}
function toggleMenu() {
  const next = !menuOpen.value
  closePanels(); menuOpen.value = next
  nextTick(() => { if (next) document.querySelector<HTMLElement>('#mobile-navigation a')?.focus(); else menuButton.value?.focus() })
}
function toggleLearn() {
  const next = !learnOpen.value
  closePanels(); learnOpen.value = next
  nextTick(() => { if (next) document.querySelector<HTMLElement>('#learn-panel a')?.focus(); else learnButton.value?.focus() })
}
async function toggleSearch() {
  const next = !searchOpen.value
  closePanels(); searchOpen.value = next
  if (next) { query.value = boundedQuery(route.query.q); await nextTick(); searchInput.value?.focus() }
  else searchButton.value?.focus()
}
async function submitSearch() {
  const q = boundedQuery(query.value)
  if (!q) { searchInput.value?.focus(); return }
  closePanels()
  await navigateTo({ path:'/search', query:{q} })
}
function onOutside(event: PointerEvent) { if (event.target instanceof Node && !root.value?.contains(event.target)) closePanels() }
function onBreakpoint() { closePanels() }
onMounted(() => {
  desktop = window.matchMedia('(min-width: 64rem)')
  desktop.addEventListener('change', onBreakpoint)
  document.addEventListener('pointerdown', onOutside)
})
onBeforeUnmount(() => {
  desktop?.removeEventListener('change', onBreakpoint)
  document.removeEventListener('pointerdown', onOutside)
})
watch(() => route.fullPath, () => closePanels())
</script>
<template>
  <header ref="root" class="app-header" @keydown.esc.stop="closePanels(true)">
    <SkContainer>
      <div class="header-row">
        <BrandLogo />
        <nav class="desktop-nav" aria-label="Primary navigation">
          <div class="learn-entry">
            <button ref="learnButton" class="learn-toggle" type="button" :class="{'is-active':active('/learn')||active('/resources')}" aria-controls="learn-panel" :aria-expanded="learnOpen" @click="toggleLearn"><span>Learn</span><SkillorIcon name="expand" :size="18"/></button>
            <div v-if="learnOpen" id="learn-panel" class="learn-panel">
              <NuxtLink to="/learn" :aria-current="route.path==='/learn'?'page':active('/learn')?'location':undefined">Course catalogue</NuxtLink>
              <NuxtLink to="/resources" :aria-current="route.path==='/resources'?'page':active('/resources')?'location':undefined">Resources</NuxtLink>
            </div>
          </div>
          <NuxtLink v-for="item in primary.slice(1)" :key="item.key" :to="item.path" :aria-current="route.path===item.path ? 'page' : active(item.path) ? 'location' : undefined">{{ item.label }}</NuxtLink>
        </nav>
        <div class="header-actions">
          <button ref="searchButton" class="header-control search-toggle" type="button" aria-label="Search Skillor" aria-controls="header-search" :aria-expanded="searchOpen" @click="toggleSearch"><SkillorIcon name="search" :size="24"/><span>Search</span></button>
          <div v-if="account" class="profile-entry" @focusout="onProfileFocusOut">
            <button ref="profileButton" class="header-control profile-toggle" type="button" aria-label="Account profile" :aria-expanded="profileOpen" :aria-controls="profileOpen?'profile-panel':undefined" @click="toggleProfile"><SkillorIcon name="profile" :size="28" weight="regular"/></button>
            <div v-if="profileOpen" id="profile-panel" ref="profilePanel" class="profile-panel" role="group" aria-label="Account options">
              <p class="profile-label">Your account</p>
              <a v-if="!config.public.reviewPublicOnly" class="account-action" href="/auth/logout">Sign out</a>
              <button v-else class="account-action" type="button" :disabled="signingOut" @click="signOut">{{signingOut?'Signing out…':'Sign out'}}</button>
              <p v-if="signOutError" role="alert">Unable to sign out. Please retry.</p>
            </div>
          </div>
          <a v-else-if="!config.public.reviewPublicOnly" class="account-link" :href="loginLink">Sign in</a>
          <NuxtLink v-else class="account-link" :to="{path:'/sign-in',query:{returnTo:route.fullPath}}">Sign in</NuxtLink>
          <button ref="menuButton" class="header-control menu-toggle" type="button" aria-label="Menu" aria-controls="mobile-navigation" :aria-expanded="menuOpen" @click="toggleMenu"><SkillorIcon :name="menuOpen ? 'close' : 'menu'" :size="24"/></button>
        </div>
      </div>
      <form v-if="searchOpen" id="header-search" role="search" class="header-search" @submit.prevent="submitSearch">
        <label for="global-header-query">Search Skillor</label>
        <div class="search-row">
          <input id="global-header-query" ref="searchInput" v-model="query" type="search" maxlength="120" placeholder="Search courses, articles and more" required />
          <SkButton type="submit">Search</SkButton>
          <button class="header-control" type="button" aria-label="Close search" @click="closePanels(true)"><SkillorIcon name="close" :size="24"/></button>
        </div>
      </form>
      <nav v-if="menuOpen" id="mobile-navigation" class="mobile-nav" aria-label="Mobile primary navigation">
        <NuxtLink v-for="item in primary" :key="item.key" :to="item.path" :aria-current="route.path===item.path ? 'page' : active(item.path) ? 'location' : undefined">{{ item.label }}</NuxtLink>
        <NuxtLink to="/resources">Resources</NuxtLink>
        <NuxtLink to="/guidance">Guidance</NuxtLink>
        <NuxtLink to="/about">About Skillor</NuxtLink>
        <NuxtLink to="/contact">Contact</NuxtLink>
        <a v-if="config.public.reviewAuth&&!account" :href="signupLink">Create account</a>
      </nav>
    </SkContainer>
  </header>
</template>
<style scoped>
.app-header { position:sticky; inset-block-start:0; z-index:20; background:var(--sk-canvas); border-block-end:1px solid var(--sk-border); }
.header-row { min-block-size:var(--sk-header-height); display:flex; align-items:center; justify-content:space-between; gap:var(--sk-space-2); padding-block:var(--sk-space-2); flex-wrap:wrap; }
.header-actions,.learn-entry { display:flex; align-items:center; gap:var(--sk-space-1); min-inline-size:0; }
.header-control,.learn-toggle,.account-link { display:inline-flex; align-items:center; justify-content:center; gap:var(--sk-space-2); min-block-size:var(--sk-control-standard); min-inline-size:var(--sk-control-standard); border:0; background:transparent; color:var(--sk-heading); text-decoration:none; border-radius:var(--sk-radius-control); cursor:pointer; font-weight:600; padding:var(--sk-space-2); }
.header-control:hover,.learn-toggle:hover,.account-link:hover { background:var(--sk-surface); color:var(--sk-action); }
.profile-entry { position:relative; flex:none; }
.profile-toggle { border-radius:50%; }
.profile-toggle[aria-expanded=true] { background:var(--sk-surface); color:var(--sk-action); }
.profile-panel { position:absolute; inset-block-start:calc(100% + var(--sk-space-2)); inset-inline-end:0; width:min(14rem,calc(100vw - 2rem)); padding:var(--sk-space-2); background:var(--sk-canvas); border:1px solid var(--sk-border); box-shadow:var(--sk-shadow-overlay); border-radius:var(--sk-radius-card); z-index:2; }
.profile-label { color:var(--sk-text-muted); font-size:var(--sk-type-secondary); margin:var(--sk-space-2); }
.account-action { display:flex; align-items:center; width:100%; min-height:var(--sk-control-standard); padding:var(--sk-space-2); border:0; border-radius:var(--sk-radius-small); background:transparent; color:var(--sk-heading); text-align:start; text-decoration:none; font:inherit; cursor:pointer; }
.account-action:hover { background:var(--sk-surface); color:var(--sk-action); }
.profile-panel [role=alert] { margin:var(--sk-space-2); color:var(--sk-error); }
.search-toggle span { display:none; }
.desktop-nav { display:none; }
.mobile-nav { display:grid; gap:var(--sk-space-1); padding-block:var(--sk-space-3) var(--sk-space-4); max-block-size:min(65vh,30rem); overflow:auto; }
.mobile-nav a,.desktop-nav a { color:var(--sk-heading); text-decoration:none; display:flex; align-items:center; min-block-size:var(--sk-control-standard); padding:var(--sk-space-2); font-weight:600; border-radius:var(--sk-radius-small); }
.mobile-nav a:hover,.desktop-nav a:hover { color:var(--sk-action); background:var(--sk-surface); }
.mobile-nav [aria-current],.desktop-nav [aria-current],.learn-toggle.is-active,.learn-toggle[aria-expanded=true] { color:var(--sk-action); background:var(--sk-surface); text-decoration:none; }
.header-search { display:grid; gap:var(--sk-space-2); padding-block:var(--sk-space-3) var(--sk-space-4); }
.header-search label { font-weight:600; }
.search-row { display:flex; flex-wrap:wrap; align-items:center; gap:var(--sk-space-2); }
.search-row input { flex:1 1 12rem; min-inline-size:0; max-inline-size:100%; min-block-size:var(--sk-control-standard); border:1px solid var(--sk-control-border); border-radius:var(--sk-radius-control); padding:var(--sk-space-2) var(--sk-space-3); }
@media(min-width:64rem) { .header-row { gap:var(--sk-space-4); flex-wrap:nowrap; } .desktop-nav { display:flex; align-items:center; gap:var(--sk-space-1); } .menu-toggle,.mobile-nav { display:none; } .learn-entry { position:relative; gap:0; } .learn-toggle { padding:var(--sk-space-2); gap:var(--sk-space-2); min-inline-size:var(--sk-control-standard); border-radius:var(--sk-radius-small); font:inherit; font-weight:600; } .learn-toggle svg { flex:none; } .learn-toggle[aria-expanded=true] svg { transform:rotate(180deg); } .learn-panel { position:absolute; inset-block-start:100%; inset-inline-start:0; min-inline-size:13rem; padding:var(--sk-space-2); background:var(--sk-canvas); border:1px solid var(--sk-border); box-shadow:var(--sk-shadow-overlay); border-radius:var(--sk-radius-card); } }
@media(min-width:80rem) { .desktop-nav { gap:var(--sk-space-3); } .search-toggle span { display:inline; } }
@media(max-width:23rem) { .header-row { gap:0; } .header-actions { gap:0; } .account-link { font-size:var(--sk-type-secondary); } }
</style>
