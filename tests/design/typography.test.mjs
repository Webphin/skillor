import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
const manifest=JSON.parse(read('engineering/d002-assets.json'));
for(const [path,expected] of Object.entries(manifest.gitBlobHashes))test('exact upstream asset '+path,()=>{const bytes=readFileSync(new URL(path,root));assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),expected);if(path.endsWith('.woff2'))assert.equal(bytes.subarray(0,4).toString(),'wOF2');});
test('only four local font faces, correct styles, swap, no CDN',()=>{const f=read('app/assets/scss/_fonts.scss');assert.equal((f.match(/@font-face/g)||[]).length,4);assert.equal((f.match(/font-display:\s*swap/g)||[]).length,4);assert.equal((f.match(/font-style:\s*italic/g)||[]).length,2);assert.doesNotMatch(f,/https?:\/\//);for(const p of Object.keys(manifest.gitBlobHashes).filter(x=>x.endsWith('.woff2')))assert.ok(f.includes(p.slice(6)));});
test('approved roles and responsive editorial measures',()=>{const css=read('app/assets/scss/_typography.scss');assert.match(css,/--sk-font-ui: Inter/);assert.match(css,/--sk-font-editorial: var\(--sk-font-ui\)/);assert.match(css,/72ch/);assert.match(css,/font-optical-sizing: auto/);assert.match(css,/tabular-nums/);assert.match(css,/line-height: 1.75/);});
test('locked official Vue package and centralized accessible icon wrapper',()=>{const pkg=JSON.parse(read('package.json')),lock=JSON.parse(read('package-lock.json'));assert.equal(pkg.dependencies['@phosphor-icons/vue'],'2.2.1');assert.equal(lock.packages['node_modules/@phosphor-icons/vue'].version,'2.2.1');assert.equal(lock.packages['node_modules/sass'].version,pkg.devDependencies.sass);const c=read('app/components/SkillorIcon.vue');assert.match(c,/from '@phosphor-icons\/vue'/);assert.match(c,/aria-hidden="true"/);assert.doesNotMatch(c,/v-html|https?:\/\//);});

test('global editorial token resolves to sans-serif without changing CTA layout or copy',()=>{
  const css=read('app/assets/scss/_typography.scss')
  assert.match(css,/--sk-font-ui:\s*Inter[^;]*sans-serif/)
  assert.match(css,/--sk-font-editorial:\s*var\(--sk-font-ui\)/)
  assert.doesNotMatch(css,/--sk-font-editorial:[^;]*serif;/)
  assert.match(css,/\.sk-editorial\s*\{\s*font-family:\s*var\(--sk-font-editorial\)/)
  const browser=read('engineering/verify-d002-browser.mjs')
  assert.match(browser,/assert\.match\(facts\.editorial,\/Inter\/\)/)
  assert.doesNotMatch(browser,/assert\.match\(facts\.editorial,\/Source Serif 4\/\)/)
  assert.doesNotMatch(browser,/400 19px/)
  assert.match(browser,/const requests=\['400 16px Inter','italic 400 16px Inter'\]/)
  assert.match(browser,/fontRequests\.length>=2/)
  assert.doesNotMatch(browser,/fontRequests\.length>=4/)
})

test('all application Vue and SCSS font-family declarations are sans-serif',()=>{
  const rootPath=new URL('../../app/',import.meta.url)
  const scan=(directory)=>{
    for(const item of readdirSync(directory,{withFileTypes:true})){
      const path=new URL(item.name+(item.isDirectory()?'/':''),directory)
      if(item.isDirectory()){scan(path);continue}
      if(!/\.(vue|scss|css)$/.test(item.name)||item.name==='_fonts.scss')continue
      const source=readFileSync(path,'utf8')
      const declarations=source.match(/font-family\s*:\s*[^;}]+/gi)||[]
      for(const declaration of declarations){
        assert.doesNotMatch(declaration,/(?:Source Serif|Georgia|Times New Roman|(?<!sans-)serif)/i,decodeURIComponent(path.pathname)+': '+declaration)
      }
    }
  }
  scan(rootPath)
})
