<template>
  <NuxtLink to="/" class="brand-link" aria-label="Skillor home">
    <span class="brand-wordmark" aria-hidden="true">Skill<span>or</span></span>
  </NuxtLink>
</template>
<style scoped>
.brand-link { display:inline-flex; align-items:center; min-height:var(--sk-control-standard); text-decoration:none; flex:none; }
.brand-wordmark { font-family:var(--sk-font-ui); color:var(--sk-brand); font-size:1.5rem; font-weight:600; letter-spacing:-.04em; line-height:1.2; white-space:nowrap; }
.brand-wordmark span { color:var(--sk-action); font-size:1.08em; font-weight:750; }
@media(min-width:64rem) { .brand-wordmark { font-size:1.875rem; } }
</style>
