import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSearch,searchRecords,resolveDetail,PAGE_SIZE } from '../../shared/site/discovery.ts';
import {safeReturnTo} from '../../shared/site/navigation.ts';
const id=n=>String(n).padStart(8,'0')+'-e29b-41d4-a716-446655440000';
const record=(n,type='article',extra={})=>({type,publicId:id(n),slug:'finance',title:'Finance '+n,summary:'Safe public summary',classification:['Finance'],publication:'published',visibility:'reviewed',access:'open',...extra});
test('strict scope, bounded query, type and pagination',()=>{assert.deepEqual(normalizeSearch({q:' x ',type:'course',page:'9999'},'articles'),{q:'x',type:'',scope:'articles',page:100});assert.equal(normalizeSearch({q:['x'],page:'-1'}).page,1);assert.throws(()=>normalizeSearch({},'topics'));});
test('public search excludes drafts, archive and development; only metadata returned',()=>{const records=[record(1,'article',{body:'SECRET',internalId:'internal'}),record(2,'article',{publication:'draft'}),record(3,'article',{visibility:'development'}),record(4,'article',{publication:'archived'}),record(5,'course'),record(6,'article',{access:'authenticated',body:'SECRET'})];const r=searchRecords(records,normalizeSearch({q:'Finance'},'articles'));assert.equal(r.total,2);assert.ok(r.items.every(x=>Object.keys(x).sort().join(',')==='summary,title,type,url'));assert.doesNotMatch(JSON.stringify(r),/SECRET|internalId/);});
test('bounded page results and duplicate slugs maintain separate public identities',()=>{const records=Array.from({length:45},(_,i)=>record(i+1));const r=searchRecords(records,normalizeSearch({page:'2'}));assert.equal(r.items.length,PAGE_SIZE);assert.equal(r.total,45);assert.equal(new Set(r.items.map(x=>x.url)).size,PAGE_SIZE);});
test('nested lesson requires correct published parent and canonicalizes both slugs',()=>{const c=record(1,'course',{slug:'course'}),l=record(2,'lesson',{coursePublicId:c.publicId,slug:'lesson'});const request={section:'courses',publicId:l.publicId,slug:'old',coursePublicId:c.publicId,courseSlug:'old'};const canonical='/courses/'+c.publicId+'/course/lessons/'+l.publicId+'/lesson';assert.deepEqual(resolveDetail([c,l],request),{status:'redirect',location:canonical});assert.equal(resolveDetail([c,l],{...request,coursePublicId:id(3)}).status,'not-found');assert.equal(resolveDetail([{...c,publication:'draft'},l],request).status,'not-found');assert.equal(searchRecords([l],normalizeSearch({})).total,0);const found=resolveDetail([c,l],{...request,slug:'lesson',courseSlug:'course'});assert.equal(found.status,'found');assert.deepEqual(found.breadcrumbs.map(x=>x.label),['Home','Courses',c.title,l.title]);});
test('access and publication precede canonical redirects',()=>{const a=record(1,'article',{access:'authenticated'}),req={section:'articles',publicId:a.publicId,slug:'old'};assert.equal(resolveDetail([a],req).status,'sign-in');assert.equal(resolveDetail([a],req,true).status,'redirect');assert.equal(resolveDetail([{...a,visibility:'development'}],req,true).status,'not-found');assert.equal(resolveDetail([a],{...req,section:'projects'},true).status,'not-found');});
test('local sign-in return contract rejects external, protocol-relative and encoded targets',()=>{for(const v of ['https://example.com','//example.com','/%2fexample.com','/auth/login','/api/private','/\\example.com'])assert.equal(safeReturnTo(v),'/');assert.equal(safeReturnTo('/articles?q=finance'),'/articles?q=finance');});

import {createDiscoveryService} from '../../server/services/public-discovery.ts';
test('service distinguishes unavailable from empty and uses a scoped repository',async()=>{const no=createDiscoveryService(null);assert.equal((await no.search({q:'finance'})).status,'unavailable');const records=[record(1,'article'),record(2,'course')];const yes=createDiscoveryService({search:async req=>searchRecords(records,req),detail:async()=>records});const result=await yes.search({q:'finance'},'articles');assert.equal(result.status,'ready');assert.equal(result.total,1);assert.equal(result.items[0].type,'article');assert.equal((await yes.search({q:'unmatched'})).total,0);assert.equal((await yes.detail({section:'articles',publicId:id(1),slug:'finance'})).status,'found');});

test('Courses is the only course destination and discovery scope',()=>{
  const c=record(1,'course',{slug:'course'}), l=record(2,'lesson',{coursePublicId:c.publicId,slug:'lesson'});
  const rows=[c,l];
  assert.throws(()=>normalizeSearch({},'learn'));
  const results=searchRecords(rows,normalizeSearch({},'courses'));
  assert.equal(results.total,2);
  assert.ok(results.items.every(item=>item.url.startsWith('/courses/')));
  const course=resolveDetail(rows,{section:'courses',publicId:c.publicId,slug:c.slug});
  assert.equal(course.status,'found');
  assert.deepEqual(course.breadcrumbs[1],{label:'Courses',to:'/courses'});
  assert.equal(resolveDetail(rows,{section:'learn',publicId:c.publicId,slug:c.slug}).status,'not-found');
});
