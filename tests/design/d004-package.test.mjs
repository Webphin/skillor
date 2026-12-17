import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {uuidv7,validateReferencePackage} from '../../shared/site/reference-package.ts'
import {normalizeSearch,searchRecords} from '../../shared/site/discovery.ts'
const pkg=JSON.parse(readFileSync(new URL('../../content/development/d004-reference.json',import.meta.url),'utf8'))
test('reference package covers all result types, module relations and real markdown',()=>{assert.equal(new Set(validateReferencePackage(pkg).map(r=>r.type)).size,7);assert.equal(pkg.find(r=>r.type==='course').modules.length,2);assert.match(pkg.find(r=>r.sections?.some(s=>s.table)).markdown,/\| Measure \|/);assert.match(uuidv7(),/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);assert.throws(()=>validateReferencePackage([...pkg,pkg[0]]));assert.throws(()=>validateReferencePackage(pkg.map((r,i)=>i===0?{...r,visibility:'reviewed'}:r)));assert.throws(()=>validateReferencePackage(pkg.filter(r=>r.type!=='course')));})
test('scoped category selection never searches other content systems or reveals private body',()=>{const r=searchRecords(pkg,normalizeSearch({category:'Finance'},'articles'),true);assert.equal(r.total,1);assert.equal(r.items[0].type,'article');assert.deepEqual(r.categories,['Finance','Marketing','Operations']);assert.ok(!('body'in r.items[0]));assert.equal(searchRecords(pkg,normalizeSearch({category:'Finance'}),false).total,0)})

test('webinar states are scoped and reference materials are not public payloads',()=>{const r=searchRecords(pkg,normalizeSearch({eventStatus:'previous'},'webinars'),true);assert.equal(r.total,1);assert.equal(r.items[0].type,'webinar');assert.ok(!('download'in r.items[0]));assert.equal(normalizeSearch({eventStatus:'previous'},'articles').eventStatus,undefined)})

test('module validation rejects incomplete runtime values', () => {
  for (const value of [null, 1, {}, { title: 'T' }, { title: 'T', lessons: ['missing'] }]) {
    const records = structuredClone(pkg)
    records.find(record => record.type === 'course').modules = [value]
    assert.throws(() => validateReferencePackage(records), /Invalid course modules/)
  }
})
