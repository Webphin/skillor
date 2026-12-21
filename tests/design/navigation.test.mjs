import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {primary,sections,supporting,footerGroups,publicRoutePatterns,socialPlatforms,socialLinks,isPublicId,isSlug,contentPath,lessonPath,boundedQuery} from '../../shared/site/navigation.ts';
const r=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('D004 primary order and six independent directories',()=>{assert.deepEqual(primary.map(x=>x.label),['Courses','Articles','Careers','Projects','Webinars']);assert.equal(sections.length,6);assert.equal(publicRoutePatterns.length,20);assert.equal(new Set(publicRoutePatterns).size,20);assert.ok(!publicRoutePatterns.some(p=>p.startsWith('/topics')||p.startsWith('/skills')));});
test('D004 footer destinations and no fabricated social links',()=>{assert.deepEqual(footerGroups.map(x=>x.label),['Explore','Learning Support','About Skillor']);assert.deepEqual(socialPlatforms,['YouTube','Instagram','Facebook','LinkedIn']);assert.deepEqual(socialLinks,{});assert.equal(supporting.length,5);});
test('public identity and route validation',()=>{const id='550e8400-e29b-41d4-a716-446655440000';assert.equal(contentPath('articles',id,'cash-flow'),'/articles/'+id+'/cash-flow');assert.ok(isPublicId(id));assert.ok(!isPublicId('42'));assert.ok(!isPublicId('550e8400-e29b-71d4-a716-446655440000'));assert.ok(!isSlug('../secret'));assert.throws(()=>contentPath('articles',id,'../secret'));assert.equal(lessonPath(id,'finance',id,'lesson'),'/courses/'+id+'/finance/lessons/'+id+'/lesson');assert.equal(boundedQuery('x'.repeat(200)).length,120);assert.equal(boundedQuery(['bad']),'');});
test('actual route files, no historical decision switchers',()=>{for(const section of sections)assert.ok(existsSync(new URL('../../app/pages/'+section.key+'/index.vue',import.meta.url)));for(const page of supporting)assert.ok(existsSync(new URL('../../app/pages/'+page.key+'.vue',import.meta.url)));assert.match(r('app/layouts/default.vue'),/<AppHeader\/>/);assert.match(r('app/layouts/default.vue'),/<AppFooter\/>/);assert.doesNotMatch(r('app/app.vue'),/review-switch|D00[1-4]/);assert.match(r('app/components/ContentDetail.vue'),/statusCode:404/);});

test('D004 owner amendment: one unified Learn disclosure and background-only navigation state',()=>{const h=r('app/components/AppHeader.vue');assert.match(h,/<button ref="learnButton" class="learn-toggle"[^>]*@click="toggleLearn"><span>Learn<\/span><SkillorIcon/);assert.doesNotMatch(h,/class="learn-link"|box-shadow:inset 0 -2px/);assert.match(h,/\.learn-toggle\.is-active,\.learn-toggle\[aria-expanded=true\][^{]*\{[^}]*background:var\(--sk-surface\)/);assert.match(h,/<NuxtLink to="\/courses"[^>]*>Courses<\/NuxtLink>/)});

test('owner UX: contextual autocomplete and an explicit full-results destination',()=>{
  const h=r('app/components/AppHeader.vue');
  const search=r('app/components/DiscoverySearchField.vue');
  assert.match(h,/<DiscoverySearchField\s+id="header-query"/);
  assert.doesNotMatch(h,/class="header-search-link"|searchOpen|toggleSearch|submitSearch|global-header-query/);
  assert.match(h,/:aria-controls="learnOpen \? 'learn-panel' : undefined"/);
  assert.match(h,/:aria-controls="menuOpen \? 'mobile-navigation' : undefined"/);
  assert.match(h,/@keydown.esc.stop="closePanels\(true\)"/);
  assert.match(search,/role="search"/);
  assert.match(search,/role="combobox"/);
  assert.match(search,/role="listbox"/);
  assert.match(search,/aria-activedescendant/);
  assert.match(search,/View all results/);
  assert.match(search,/AbortController/);
  assert.match(search,/setTimeout\(\(\) => void run\(\), 220\)/);
  assert.match(r('app/pages/search.vue'),/<DiscoverySearchField\s+id="search-q"/);
  assert.match(r('app/components/SectionDirectory.vue'),/<DiscoverySearchField\s+id="section-query"/);
  assert.match(r('app/components/SectionDirectory.vue'),/:scope="section"/);
});

test('Courses replaces the old Learn routes without an alias',()=>{
  const course=sections.find(section=>section.key==='courses');
  assert.equal(course.label,'Courses');
  assert.equal(course.title,'Courses');
  assert.equal(course.path,'/courses');
  assert.ok(footerGroups.flatMap(group=>group.links).some(link=>link.label==='Courses'&&link.path==='/courses'));
  assert.ok(!publicRoutePatterns.some(path=>path==='/learn'||path.startsWith('/learn/')));
  assert.ok(!existsSync(new URL('../../app/pages/learn',import.meta.url)));
  assert.ok(existsSync(new URL('../../app/pages/courses/[coursePublicId]/[courseSlug]/index.vue',import.meta.url)));
  assert.ok(existsSync(new URL('../../app/pages/courses/[coursePublicId]/[courseSlug]/lessons/[lessonPublicId]/[lessonSlug].vue',import.meta.url)));
});
