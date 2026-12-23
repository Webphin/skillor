<script setup lang="ts">
import type { VisualProps } from '../../types/markdown'

const props = defineProps<VisualProps>()
const limit = computed(() => Math.max(0, ...props.spec.rows.map(row => Number(row[1]))) || 1)
const panel = ref<HTMLDialogElement>()
const size = ref(100)
</script>
<template>
  <figure>
    <button type="button" @click="size = 100; panel?.showModal()">Enlarge</button>
    <strong>{{ spec.title }}</strong>
    <p>{{ spec.description }}</p>
      <div class="data">
        <table>
          <thead><tr><th scope="col">Item</th><th scope="col">{{ spec.unit }}</th></tr></thead>
          <tbody><tr v-for="[label,value] in spec.rows" :key="label">
            <th scope="row">{{ label }}</th>
            <td><span v-if="spec.renderer === 'bars-v1'" class="bar" :style="{width: Number(value)/limit*100+'%'}"></span>{{ value }}</td>
          </tr></tbody>
        </table>
      </div>
      <dialog ref="panel" class="study-preview" :aria-label="spec.title" @click.self="panel?.close()">
        <div>
          <button type="button" @click="panel?.close()">Close</button>
          <label>Zoom <input v-model.number="size" type="range" min="100" max="300" step="25" /></label>
          <div class="data">
            <table :style="{ width: size+'%',fontSize:size+'%' }">
              <caption>{{ spec.title }} ({{ spec.unit }})</caption>
              <tbody><tr v-for="[label,value] in spec.rows" :key="label"><th scope="row">{{ label }}</th>
                <td><span v-if="spec.renderer === 'bars-v1'" class="bar" :style="{width: Number(value)/limit*100+'%'}"></span>{{ value }}</td>
              </tr></tbody>
            </table>
          </div>
        </div>
      </dialog>

    <figcaption>{{ spec.credit }}</figcaption>
  </figure>
</template>
<style scoped>
figure { margin:2rem 0; padding:clamp(1rem,3vw,1.5rem); border:1px solid var(--sk-border); border-radius:var(--sk-radius-card); font-family:var(--sk-font-ui); overflow-wrap:anywhere; }
button { padding:.6rem .85rem; border:1px solid var(--sk-border); border-radius:var(--sk-radius-control); background:var(--sk-canvas); color:var(--sk-action); cursor:pointer; min-height:44px; }
figure > button { float:right; }
:global(body:has(.study-preview[open])) { overflow:hidden; }
.data { max-height:68vh; overflow:auto; clear:both; }
table { width:100%; table-layout:fixed; text-align:start; font-variant-numeric:tabular-nums; }
td,th { padding:.85rem .6rem; border-bottom:1px solid var(--sk-border); }
.bar { display:block; height:.75em; background:var(--sk-accent-teal); border-radius:.25rem; }
figcaption { margin-top:1rem; font-size:.85rem; color:var(--sk-text-muted); text-align:center; }
dialog { width:min(95vw,70rem); border:1px solid var(--sk-border); border-radius:var(--sk-radius-feature); box-shadow:var(--sk-shadow-overlay); }
dialog[open] { animation:sk-reveal var(--sk-motion-overlay) var(--sk-ease) both; }
dialog::backdrop { background:rgb(25 43 56 / 48%); }
</style>
