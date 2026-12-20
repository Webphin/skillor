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
figure { margin:1.75rem 0; padding:1rem; border:1px solid var(--sk-border); border-radius:1rem; font-family:Inter,sans-serif; overflow-wrap:anywhere }
button { padding:.6rem; border:1px solid var(--sk-border); border-radius:.5rem; background:white; color:var(--sk-action); cursor:pointer; min-height:44px }
figure > button { float:right }
:global(body:has(.study-preview[open])) {overflow:hidden}
.data { max-height:68vh; overflow:auto; clear:both }
table { width:100%; table-layout:fixed; text-align:left; font-variant-numeric:tabular-nums }
td,th { padding:.6rem; border-bottom:1px solid var(--sk-border) }
.bar { display:block; height:.7em; background:#19756e; border-radius:.2rem }
figcaption { margin-top:1rem; font-size:.9rem }
dialog { width:95vw; border:none; border-radius:1rem }
dialog::backdrop { background:#10243899 }
</style>
