<script setup lang="ts">
import type { IllustrationProps } from '../../types/ui'
defineProps<IllustrationProps>()
</script>
<template>
  <svg :class="['education-art', concept]" viewBox="0 0 240 140" fill="none" aria-hidden="true" focusable="false">
    <rect x="4" y="4" width="232" height="132" rx="12" class="art-back" />
    <g v-if="concept==='finance'">
      <rect x="30" y="24" width="150" height="92" rx="7" class="sheet"/>
      <path d="M45 42V101H164M45 62H164M45 81H164" class="guide"/>
      <rect x="60" y="78" width="18" height="23" rx="2" class="pale"/>
      <rect x="88" y="62" width="18" height="39" rx="2" class="pale"/>
      <rect x="116" y="48" width="18" height="53" rx="2" class="strong"/>
      <path d="M59 74L87 59L113 65L147 35M133 35H147V49" class="stroke"/>
      <circle cx="185" cy="91" r="27" class="sheet"/>
      <path d="M175 80H195M175 87H195M178 80Q193 80 190 89Q188 95 176 95L191 105" class="stroke"/>
    </g>
    <g v-else-if="concept==='marketing'">
      <rect x="22" y="31" width="104" height="74" rx="8" class="sheet"/>
      <path d="M36 47H74M36 57H66M36 91H110" class="guide"/>
      <path d="M70 66H91L118 49V91L91 77H70Z" class="pale"/>
      <path d="M70 66H91L118 49V91L91 77H70ZM77 77L82 92H91L86 77" class="stroke"/>
      <path d="M131 61Q153 66 165 53M131 79Q155 79 171 93" class="stroke"/>
      <circle cx="184" cy="40" r="13" class="sheet"/><circle cx="203" cy="72" r="13" class="sheet"/><circle cx="185" cy="106" r="13" class="sheet"/>
      <path d="M180 40L183 43L189 37M199 72L202 75L208 69M181 106L184 109L190 103" class="stroke"/>
    </g>
    <g v-else>
      <rect x="77" y="34" width="86" height="72" rx="9" class="sheet"/>
      <rect x="94" y="50" width="52" height="40" rx="5" class="pale"/>
      <path d="M104 63L113 70L104 77M124 77H136" class="stroke"/>
      <path d="M88 25V34M104 25V34M120 25V34M136 25V34M152 25V34M88 106V115M104 106V115M120 106V115M136 106V115M152 106V115M67 45H77M67 62H77M67 79H77M67 96H77M163 45H173M163 62H173M163 79H173M163 96H173" class="stroke"/>
      <path d="M47 35H59V62H77M47 105H59V79H77M163 62H181V35H193M163 79H181V105H193" class="stroke"/>
      <circle cx="37" cy="35" r="10" class="strong"/><circle cx="37" cy="105" r="10" class="strong"/><circle cx="203" cy="35" r="10" class="strong"/><circle cx="203" cy="105" r="10" class="strong"/>
    </g>
  </svg>
</template>
<style scoped>
.education-art{width:100%;height:auto;display:block;color:var(--sk-accent-teal)}
.education-art.finance{--art-bg:var(--sk-accent-teal-bg)}
.education-art.marketing{color:var(--sk-accent-amber);--art-bg:var(--sk-accent-amber-bg)}
.education-art.technology{color:var(--sk-accent-violet);--art-bg:var(--sk-accent-violet-bg)}
.art-back{fill:var(--art-bg)}.sheet{fill:var(--sk-canvas);stroke:currentColor;stroke-width:1.5}
.pale{fill:currentColor;fill-opacity:.18}.strong{fill:currentColor}.stroke{stroke:currentColor;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.guide{stroke:currentColor;stroke-opacity:.3;stroke-width:1.5}
</style>
