<script setup lang="ts">
import { primary, safeReturnTo } from '~~/shared/site/navigation'
const route = useRoute()
const headerQuery = ref('')
const root = ref<HTMLElement|null>(null)
let desktop: MediaQueryList | undefined
const config = useRuntimeConfig()
const menuOpen = ref(false)
const learnOpen = ref(false)
const profileOpen = ref(false)
let profileOpenedOnDesktop: boolean | undefined
const profileButton = ref<HTMLButtonElement|null>(null)
const profilePanel = ref<HTMLElement|null>(null)
const signingOut = ref(false)
const signOutError = ref(false)
const menuButton = ref<HTMLButtonElement|null>(null)
const learnButton = ref<HTMLButtonElement|null>(null)
const account=useState<boolean>('review-account',()=>false)
// Header authentication must not hold up every route's initial render.
const {data,error,status}=await useLazyFetch('/api/v1/review-session',{
  key:'review-account-status',server:false,timeout:8000,dedupe:'defer',
})
watch([data,error,status],([value,requestError,state])=>{
  account.value=!requestError&&state!=='error'&&value?.signedIn===true
  if(!account.value)profileOpen.value=false
},{immediate:true})
const loginLink=computed(()=>'/auth/login?'+new URLSearchParams({returnTo:safeReturnTo(route.fullPath)}))
async function signOut(){
  if(signingOut.value)return
  signingOut.value=true;signOutError.value=false
  try{await $fetch('/api/v1/review-sign-out',{method:'POST',headers:{'x-skillor-review-action':'1'}});window.location.assign('/')}
  catch{signOutError.value=true;signingOut.value=false}
}
const active = (path: string) => route.path === path || route.path.startsWith(path + '/')
function closePanels(restore = false) {
  const target = profileOpen.value ? profileButton.value : menuOpen.value ? menuButton.value : learnOpen.value ? learnButton.value : null
  menuOpen.value = false; learnOpen.value = false; profileOpen.value = false
  if (restore) nextTick(() => target?.focus())
}
function toggleProfile(){
  const next=!profileOpen.value
  closePanels();profileOpen.value=next;signOutError.value=false
  profileOpenedOnDesktop=next?desktop?.matches:undefined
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
function onOutside(event: PointerEvent) { if (event.target instanceof Node && !root.value?.contains(event.target)) closePanels() }
function onBreakpoint() {
  // A queued media-query change may arrive after the newly visible toggle
  // has opened. Only close the panel that no longer fits the current layout.
  if (desktop?.matches) menuOpen.value = false
  else learnOpen.value = false
  if (profileOpen.value && profileOpenedOnDesktop !== desktop?.matches) profileOpen.value = false
}
onMounted(() => {
  desktop = window.matchMedia('(min-width: 64rem)')
  desktop.addEventListener('change', onBreakpoint)
  document.addEventListener('pointerdown', onOutside)
})
onBeforeUnmount(() => {
  desktop?.removeEventListener('change', onBreakpoint)
  document.removeEventListener('pointerdown', onOutside)
})
watch(() => route.fullPath, () => { closePanels(); headerQuery.value = '' })
</script>
<template>
  <header ref="root" class="app-header" @keydown.esc.stop="closePanels(true)">
    <SkContainer>
      <div class="header-row">
        <BrandLogo />
        <nav class="desktop-nav" aria-label="Primary navigation">
          <div class="learn-entry">
            <button ref="learnButton" class="learn-toggle" type="button" :class="{'is-active':active('/courses')||active('/resources')}" :aria-controls="learnOpen ? 'learn-panel' : undefined" :aria-expanded="learnOpen" @click="toggleLearn"><span>Learn</span><SkillorIcon name="expand" :size="18"/></button>
            <div v-if="learnOpen" id="learn-panel" class="learn-panel">
              <NuxtLink to="/courses" :aria-current="route.path==='/courses'?'page':active('/courses')?'location':undefined">Courses</NuxtLink>
              <NuxtLink to="/resources" :aria-current="route.path==='/resources'?'page':active('/resources')?'location':undefined">Resources</NuxtLink>
            </div>
          </div>
          <NuxtLink v-for="item in primary.slice(1)" :key="item.key" :to="item.path" :aria-current="route.path===item.path ? 'page' : active(item.path) ? 'location' : undefined">{{ item.label }}</NuxtLink>
        </nav>
        <DiscoverySearchField
          id="header-query"
          v-model="headerQuery"
          class="header-search"
          mode="header"
          label="Search Skillor"
          placeholder="What do you want to learn?"
          @activate="closePanels()"
        />
        <div class="header-actions">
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
          <button ref="menuButton" class="header-control menu-toggle" type="button" aria-label="Menu" :aria-controls="menuOpen ? 'mobile-navigation' : undefined" :aria-expanded="menuOpen" @click="toggleMenu"><SkillorIcon :name="menuOpen ? 'close' : 'menu'" :size="24"/></button>
        </div>
      </div>
      <nav v-if="menuOpen" id="mobile-navigation" class="mobile-nav" aria-label="Mobile primary navigation">
        <NuxtLink v-for="item in primary" :key="item.key" :to="item.path" :aria-current="route.path===item.path ? 'page' : active(item.path) ? 'location' : undefined">{{ item.label }}</NuxtLink>
        <NuxtLink to="/resources">Resources</NuxtLink>
        <NuxtLink to="/guidance">Guidance</NuxtLink>
        <NuxtLink to="/about">About Skillor</NuxtLink>
        <NuxtLink to="/contact">Contact</NuxtLink>
      </nav>
    </SkContainer>
  </header>
</template>
<style scoped>
.app-header { position:sticky; top:0; z-index:20; background:var(--sk-canvas); border-bottom:1px solid var(--sk-border); }
.header-row { min-height:var(--sk-header-height); display:flex; align-items:center; justify-content:space-between; gap:clamp(.7rem,1.7vw,1.75rem); padding-block:.55rem; min-width:0; }
.header-actions,.learn-entry { display:flex; align-items:center; gap:.5rem; min-width:0; }
.header-actions { flex:none; }
.header-control,.learn-toggle,.account-link { display:inline-flex; align-items:center; justify-content:center; gap:.3rem; min-height:44px; min-width:44px; border:0; background:transparent; color:var(--sk-heading); border-radius:var(--sk-radius-control); text-decoration:none; cursor:pointer; padding:.65rem .85rem; font-size:.92rem; font-weight:600; white-space:nowrap; }
.account-link { border:1px solid var(--sk-border); padding-inline:1.1rem; }
.header-control:hover,.learn-toggle:hover,.account-link:hover { background:var(--sk-surface); color:var(--sk-action); }
.profile-entry,.learn-entry { position:relative; flex:none; }
.profile-toggle { border-radius:50%; }
.profile-toggle[aria-expanded=true],.learn-toggle.is-active,.learn-toggle[aria-expanded=true] { background:var(--sk-surface-selected); color:var(--sk-action); }
.learn-toggle svg { flex:none; transition:transform var(--sk-motion-card) var(--sk-ease); }
.learn-toggle[aria-expanded=true] svg { transform:rotate(180deg); }
.profile-panel,.learn-panel { position:absolute; top:calc(100% + .55rem); min-width:13rem; padding:.45rem; background:var(--sk-canvas); border:1px solid var(--sk-border); box-shadow:var(--sk-shadow-overlay); border-radius:var(--sk-radius-card); z-index:3; animation:sk-reveal var(--sk-motion-overlay) var(--sk-ease) both; }
.profile-panel { right:0; width:min(15rem,calc(100vw - 2rem)); }
.learn-panel { left:0; }
.profile-label { margin:.55rem .75rem; color:var(--sk-text-muted); font-size:.82rem; }
.account-action,.mobile-nav a,.desktop-nav a { display:flex; align-items:center; min-height:44px; color:var(--sk-heading); text-decoration:none; padding:.65rem .8rem; border-radius:var(--sk-radius-control); font-size:.92rem; font-weight:550; }
.account-action { width:100%; border:0; background:transparent; cursor:pointer; text-align:start; }
.account-action:hover,.mobile-nav a:hover,.desktop-nav a:hover { background:var(--sk-surface); color:var(--sk-action); }
.mobile-nav [aria-current],.desktop-nav [aria-current] { background:var(--sk-surface-selected); color:var(--sk-action); }
.profile-panel [role=alert] { margin:.75rem; color:var(--sk-error); }
.header-search { flex:1 1 18rem; min-width:0; max-width:27rem; }
.desktop-nav { display:none; min-width:0; }
.desktop-nav a { white-space:nowrap; }
.mobile-nav { display:grid; gap:.15rem; padding:.5rem 0 1rem; max-height:min(65vh,30rem); overflow:auto; animation:sk-reveal var(--sk-motion-overlay) var(--sk-ease) both; }
@media(min-width:64rem) { .desktop-nav { display:flex; align-items:center; gap:.15rem; } .menu-toggle,.mobile-nav { display:none; } }
@media(min-width:80rem) { .desktop-nav { gap:.2rem; } }
@media(max-width:79.99rem) { .header-row { flex-wrap:wrap; gap:.45rem .8rem; } .header-search { order:3; flex:1 0 100%; max-width:none; } }
@media(min-width:64rem) and (max-width:79.99rem) { .desktop-nav a,.learn-toggle { padding:.55rem .6rem; } }
@media(max-width:23rem) { .header-row { column-gap:0; } .header-actions { gap:0; } .account-link { padding-inline:.55rem; font-size:.84rem; } }
</style>

