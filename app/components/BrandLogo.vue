<template>
  <NuxtLink to="/" class="brand-link" aria-label="Skillor home">
    <span class="brand-wordmark" aria-hidden="true">Skill<span>or</span></span>
  </NuxtLink>
</template>
<style scoped>
.brand-link { display:inline-flex; align-items:center; min-height:44px; text-decoration:none; flex:none; }
.brand-wordmark { font-family:var(--sk-font-ui); color:var(--sk-brand); font-size:1.65rem; font-weight:650; line-height:1; letter-spacing:-.065em; white-space:nowrap; }
.brand-wordmark span { color:var(--sk-action); font-weight:720; }
@media(min-width:64rem) { .brand-wordmark { font-size:1.85rem; } }
</style>
