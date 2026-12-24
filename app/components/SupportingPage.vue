<script setup lang="ts">
import type { SupportingPageProps } from '../../types/ui'
import { supportingFor } from '~~/shared/site/navigation'

const props = defineProps<SupportingPageProps>()
const data = computed(() => supportingFor(props.page))
// Placeholder legal/contact/guidance pages must not be indexed as final content.
// Remove this guard only when their approved, verified content is published.
const unpublished = computed(() => props.page !== 'about')
useHead(() => ({
  title: data.value.label + ' | Skillor',
  meta: unpublished.value ? [{ name: 'robots', content: 'noindex, nofollow' }] : [],
}))
</script>

<template>
  <SkContainer :width="page==='about'?'standard':'focused'">
    <SkSection heading-level="h1" heading-id="support-title" :title="data.label" :description="data.description">
      <div v-if="page==='about'" class="support-content about-content">
        <nav class="about-jump" aria-label="About Skillor sections">
          <a href="#purpose-title">Purpose</a>
          <a href="#formats-title">Six systems</a>
          <a href="#approach-title">Our approach</a>
          <a href="#independent-judgement-title">Independent judgement</a>
        </nav>
        <section aria-labelledby="purpose-title">
          <h2 id="purpose-title">Knowledge that connects to practice</h2>
          <p>Skillor is an independent educational platform focused on making business and professional knowledge understandable, useful and approachable. A concept becomes valuable when you understand why it matters, where it applies and how to use it to make a decision or solve a problem.</p>
          <p>Whether you are studying, considering a career or strengthening your skills, you can explore a subject at your own pace and use different learning formats according to your goals.</p>
          <p>Skillor begins with an educational purpose rather than an admissions or recruitment objective. Learning about a subject is worthwhile even when you have not chosen a particular qualification, institution or occupation. The platform is designed to make the questions, ideas and practical methods behind business and professional work easier to investigate. The learning material can help you form your own questions, compare explanations and approach an unfamiliar topic with greater confidence.</p>
        </section>
        <section aria-labelledby="formats-title">
          <h2 id="formats-title">Different ways to explore knowledge</h2>
          <dl class="support-list">
            <div><dt><NuxtLink to="/courses">Courses</NuxtLink></dt><dd>Follow course outlines, modules and lessons to study a subject systematically.</dd></div>
            <div><dt><NuxtLink to="/articles">Articles</NuxtLink></dt><dd>Examine concepts, explanations and the reasoning behind business decisions.</dd></div>
            <div><dt><NuxtLink to="/careers">Careers</NuxtLink></dt><dd>Explore professional roles, responsibilities and relevant capabilities.</dd></div>
            <div><dt><NuxtLink to="/projects">Projects</NuxtLink></dt><dd>Apply knowledge to a practical problem and develop a reasoned outcome.</dd></div>
            <div><dt><NuxtLink to="/webinars">Webinars</NuxtLink></dt><dd>Explore scheduled or previous sessions where details are available.</dd></div>
            <div><dt><NuxtLink to="/resources">Resources</NuxtLink></dt><dd>Find supporting material for study, analysis and practical work.</dd></div>
          </dl>
        </section>
        <section aria-labelledby="approach-title">
          <h2 id="approach-title">Our learning approach</h2>
          <p>Start with a clear question, study the underlying concept, examine an example and practise using what you have learned. The paths can be complementary, but each area has its own purpose. Educational material supports your judgement; it does not guarantee employment, certification or a specific outcome.</p>
          <p>Our approach is accessible entry, deeper exploration and practical application. A clear explanation should help a learner understand a subject without oversimplifying the important distinctions. A useful business example should show why a concept matters, not simply place a definition inside a story. More advanced exploration can introduce alternative approaches, limitations and new questions when the learner is ready for them.</p>
          <p>We do not assume that everyone starts with the same subject knowledge. Learners from commerce, science, arts and other educational backgrounds bring different experiences and capabilities. A shared foundational explanation creates a common starting point; examples, practice and independent study allow understanding to develop from there. Someone who recognises a term can still benefit from applying it in a new context.</p>
        </section>
        <section aria-labelledby="business-context-title">
          <h2 id="business-context-title">Understand business as a set of connected decisions</h2>
          <p>Business is not only a collection of subjects or definitions. Organisations have to understand customer needs, allocate resources, manage processes, communicate with stakeholders and make choices with incomplete information. Finance, marketing, operations and other disciplines provide different ways of examining those choices. Learning becomes more meaningful when you see what question each discipline helps answer.</p>
          <p>Imagine a business planning to introduce a new service. A learner might ask how the business should understand potential customers, how it could estimate its costs, and how it would organise delivery. An appropriate approach depends on the context and available evidence. Rather than assuming that one method solves the entire problem, examine the information each part of the decision needs.</p>
        </section>
        <section aria-labelledby="independent-judgement-title">
          <h2 id="independent-judgement-title">Develop independent judgement</h2>
          <p>Professional problems frequently require choosing between reasonable alternatives. Skillor's educational purpose is to help you understand why a conclusion follows, what assumptions it depends on and what information might change it. A practical task can be useful even when your first answer is incomplete, because comparing your work with an explanation helps you identify what to improve.</p>
          <p>Use the learning experiences that fit your interests. Explore a new question, build a stronger foundation, compare a professional role or attempt a small task. The next meaningful step may differ for each learner, and no single use of the platform is compulsory.</p>
        </section>
      </div>
      <div v-else-if="page==='guidance'" class="support-content">
        <section aria-labelledby="guidance-title">
          <h2 id="guidance-title">Clarify your next step</h2>
          <p>Before choosing a subject, course or career direction, write down what you want to understand, the skills you already have and any constraints on your time. Guidance is optional and separate from educational registration; a dedicated guidance service is not yet connected.</p>
          <p>The guidance information on this page is a self-directed planning framework. It can help you organise your questions, compare your options and choose an educational activity that is relevant to your situation. It is not an individual assessment of your eligibility for a course, an admission decision, or a recommendation to pursue a particular career. Those questions require appropriate, current information about your circumstances and the options you are considering.</p>
        </section>
        <section aria-labelledby="questions-title">
          <h2 id="questions-title">Questions to help you plan</h2>
          <dl class="support-list">
            <div><dt>What am I trying to learn?</dt><dd>Define a concrete outcome, such as interpreting a financial statement or understanding customer research. <NuxtLink to="/courses">Explore courses.</NuxtLink></dd></div>
            <div><dt>What kind of work interests me?</dt><dd>Compare the responsibilities of different roles, then try a related task. <NuxtLink to="/careers">Explore careers.</NuxtLink></dd></div>
            <div><dt>How can I check my progress?</dt><dd>Choose a practice exercise or project and explain the reasoning behind your result. <NuxtLink to="/projects">Explore projects.</NuxtLink></dd></div>
          </dl>
          <p>For service availability, see <NuxtLink to="/contact">Contact</NuxtLink>.</p>
        </section>
        <section aria-labelledby="starting-point-title">
          <h2 id="starting-point-title">Understand your starting point</h2>
          <p>List the topics you recognise, the tasks you can already perform and the concepts that cause difficulty. Do not judge your capability only by a subject name or an academic qualification. For example, someone who studied finance may understand accounting terms but have little experience interpreting a business scenario; someone who has never studied commerce may be good at noticing patterns and asking questions.</p>
          <p>Choose one representative task and try it before planning additional learning. Explain the difference between revenue and cash receipts, compare two customer groups, or map the steps involved in fulfilling an order. The difficulties you encounter provide more specific information than a general statement such as needing to improve business knowledge.</p>
        </section>
        <section aria-labelledby="plan-title">
          <h2 id="plan-title">Create a practical learning plan</h2>
          <p>Define a manageable goal, the information needed to reach it and a way to check the result. A goal might be to interpret a simple budget, explain how customer research supports a decision or understand the work of an operations analyst. Find a learning experience that addresses the question, reserve time to practise, and produce a small output that demonstrates your understanding.</p>
          <p>Build flexibility into the plan. You may encounter a missing foundation that needs attention before continuing, or discover a different area of interest after a practical example. It is reasonable to adjust your goal as you gain information. A plan is a guide for making decisions, not a requirement to complete everything you initially listed.</p>
        </section>
        <section aria-labelledby="compare-options-title">
          <h2 id="compare-options-title">Compare education and career options independently</h2>
          <p>When considering a programme, specialisation or role, write down the benefits you are looking for and the constraints that apply. Review current, authoritative requirements for each option. Consider the actual curriculum, entry requirements, cost, time commitment, skills involved and the kind of work it may support. Do not rely solely on a promotional claim, a title or an outcome reported for another person.</p>
          <p>Use <NuxtLink to="/careers">career exploration</NuxtLink> to understand professional tasks and <NuxtLink to="/projects">practical projects</NuxtLink> to investigate whether the work interests you. Revisit your plan periodically and note what has changed in your understanding. This kind of self-directed exploration helps you ask more useful questions when you seek further guidance.</p>
        </section>
      </div>
      <div v-else-if="page==='contact'" class="support-content">
        <section aria-labelledby="contact-status">
          <h2 id="contact-status">Contact availability</h2>
          <p>Verified contact details and enquiry handling are not yet configured. This page does not collect personal information or accept enquiries.</p>
          <p>We distinguish educational information from platform support. Questions about business concepts, learning formats and professional roles can often be explored through the published learning sections. Questions about access, a technical issue or the platform itself may require an authorised support channel. Until verified contact arrangements are available, do not assume that a third-party number, email address or account represents Skillor.</p>
        </section>
        <section aria-labelledby="help-title">
          <h2 id="help-title">Find your starting point</h2>
          <dl class="support-list">
            <div><dt>Learning or course questions</dt><dd><NuxtLink to="/courses">Explore the course overviews and learning material.</NuxtLink></dd></div>
            <div><dt>Career or education planning</dt><dd><NuxtLink to="/guidance">Use the guidance questions to clarify your next step.</NuxtLink></dd></div>
            <div><dt>Platform information</dt><dd><NuxtLink to="/about">Understand Skillor's purpose and learning areas.</NuxtLink></dd></div>
          </dl>
        </section>
        <section aria-labelledby="access-help-title">
          <h2 id="access-help-title">Before seeking help with learning material</h2>
          <p>If you are having difficulty finding content, try the <NuxtLink to="/search">search page</NuxtLink> or the catalogue for the relevant learning system. Open the individual page and review the description and any stated access requirements. A resource, lesson or session may have a particular access condition; the detail page should be your first reference.</p>
          <p>If you encounter a technical problem, note the page address, the action you were attempting and the message you saw. This information can help describe the issue once an appropriate support channel is available. Do not include passwords, authentication codes or sensitive personal information in an issue description.</p>
        </section>
      </div>
      <div v-else class="support-content">
        <SkCard>
          <h2>{{ page === 'privacy' ? 'Privacy information is pending publication' : 'Terms are pending publication' }}</h2>
          <p>The final reviewed {{ data.label.toLowerCase() }} has not been published. This is an informational placeholder, not an approved policy or agreement.</p>
        </SkCard>
        <section v-if="page === 'privacy'" aria-labelledby="privacy-purpose">
          <h2 id="privacy-purpose">What a published privacy policy should explain</h2>
          <p>A final privacy policy should describe the personal information processed by the platform, the purposes for which it is processed, relevant service providers, retention arrangements, applicable choices and a way to raise privacy questions. Those details must reflect the actual operating arrangements and be reviewed before publication. No specific retention period, data-sharing commitment or legal right is asserted by this placeholder.</p>
        </section>
        <section v-else aria-labelledby="terms-purpose">
          <h2 id="terms-purpose">What published terms should explain</h2>
          <p>Final terms of use should describe the scope of the service, applicable account and access requirements, appropriate use of learning material, relevant limitations and how changes or questions are handled. These provisions must reflect the actual platform arrangements and be reviewed before publication. This explanatory page does not create contractual conditions or imply that final terms are already in force.</p>
        </section>
        <section aria-labelledby="policy-next">
          <h2 id="policy-next">Learn about the platform</h2>
          <p>While the final document is being prepared, you can read <NuxtLink to="/about">About Skillor</NuxtLink> to understand the educational purpose and the six learning systems. See <NuxtLink to="/contact">Contact</NuxtLink> for the current status of verified support information.</p>
        </section>
      </div>
    </SkSection>
  </SkContainer>
</template>

<style scoped>
.support-content { display:grid; gap:clamp(2.5rem,5vw,4.5rem); }
.support-content section { max-width:48rem; }
.support-content h2 { font-size:clamp(1.6rem,3vw,2.35rem); letter-spacing:-.035em; margin:0 0 1rem; }
.support-content p,.support-list dd { color:var(--sk-text-muted); line-height:1.8; }
.support-content > section > p { font-family:var(--sk-font-editorial); font-size:var(--sk-type-reading); color:var(--sk-text); }
.support-list { margin:1.75rem 0 0; display:grid; gap:.85rem; }
.support-list > div { padding:1.2rem 1.4rem; background:var(--sk-surface); border-radius:var(--sk-radius-control); }
.support-list dt { font-weight:650; color:var(--sk-heading); }
.support-list dd { margin:.4rem 0 0; }
.support-list a,.support-content p a { font-weight:600; text-decoration:none; }
.support-list a:hover,.support-content p a:hover { color:var(--sk-action-hover); }
.about-content { grid-template-columns:minmax(0,1fr); gap:clamp(2rem,4vw,3.5rem); }
.about-content > section { max-width:70rem; }
.about-content > section:first-of-type { max-width:62rem; }
.about-content > section:first-of-type > p:first-of-type { font-size:clamp(1.13rem,1.8vw,1.4rem); line-height:1.65; color:var(--sk-heading); }
.about-jump { display:flex; flex-wrap:wrap; gap:.6rem 1.3rem; padding-block:1rem; border-block:1px solid var(--sk-border); }
.about-jump a { color:var(--sk-text); font-weight:600; text-decoration:none; font-size:.92rem; }
.about-jump a:hover,.about-jump a:focus-visible { color:var(--sk-action); text-decoration:underline; text-underline-offset:.3rem; }
.about-content #formats-title + .support-list { grid-template-columns:repeat(3,minmax(0,1fr)); gap:1rem; }
.about-content #formats-title + .support-list > div { background:var(--sk-surface); border-radius:var(--sk-radius-control); padding:clamp(1.1rem,2vw,1.6rem); }
.about-content > section:nth-of-type(3) { border-block-start:1px solid var(--sk-border); padding-block-start:clamp(1.5rem,3vw,2.5rem); }
.about-content h2 { scroll-margin-block-start:calc(var(--sk-header-height) + 1.5rem); }
@media(max-width:55rem){.about-content #formats-title + .support-list { grid-template-columns:repeat(2,minmax(0,1fr)); }}
@media(max-width:35rem){.about-content #formats-title + .support-list { grid-template-columns:minmax(0,1fr); }.about-jump{gap:.75rem 1rem;}}
</style>
