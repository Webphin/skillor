// SK-009: independently defined learning journeys, not a generic catalogue template.
// These are instructional methods, not claims that any unverified platform feature exists.
export const systemJourneys = {
  courses: {
    heading: 'From a learning goal to usable understanding',
    introduction: 'Follow a sequence of concepts, practise each method, and test whether you can use it in a new situation.',
    stages: [
      {title:'Set a learning outcome', detail:'Write one specific thing you want to explain, calculate or decide. Use it to judge whether the curriculum fits.'},
      {title:'Map the prerequisites', detail:'Read the module outline. Identify unfamiliar terms and work through the foundations before attempting advanced examples.'},
      {title:'Study and reproduce', detail:'Follow a lesson, then recreate the method or example without looking at the explanation.'},
      {title:'Transfer the skill', detail:'Change the inputs or context and explain how the result changes. Return to a lesson if your reasoning breaks down.'},
    ],
    evidence:'A worked example you can reproduce and adapt is stronger evidence of learning than a completion label.',
  },
  articles: {
    heading:'Read a question, examine the reasoning',
    introduction:'Use articles to investigate a focused idea without assuming that every reading belongs to a fixed syllabus.',
    stages:[
      {title:'Identify the question',detail:'Read the title and summary and state the question you expect the article to answer.'},
      {title:'Separate claims from examples',detail:'Distinguish definitions, assumptions, illustrative cases and evidence-backed conclusions.'},
      {title:'Check the logic',detail:'Recalculate numerical examples and consider whether a different assumption changes the conclusion.'},
      {title:'Explain the takeaway',detail:'Write what you learned, what remains uncertain and one situation where the idea could be useful.'},
    ],
    evidence:'You should be able to explain the argument and its limitations, not merely repeat its conclusion.',
  },
  careers:{
    heading:'Explore the work before the job title',
    introduction:'Investigate responsibilities and capabilities without treating a guide as a placement promise or a forecast.',
    stages:[
      {title:'Understand the role',detail:'Identify the problems a professional in this role solves and the outputs they are responsible for.'},
      {title:'Compare working contexts',detail:'Examine how responsibilities vary across industries, employers and seniority levels.'},
      {title:'Test a representative task',detail:'Try a small exercise such as interpreting a report, outlining a research plan or diagnosing a process.'},
      {title:'Validate current requirements',detail:'Check real employer descriptions and identify the knowledge and experience you still need.'},
    ],
    evidence:'A reasoned comparison and a realistic skills gap are more useful than an unsupported salary or hiring guarantee.',
  },
  projects:{
    heading:'Turn a problem into a defensible deliverable',
    introduction:'A project is practice in deciding what to do with incomplete information and communicating your reasoning.',
    stages:[
      {title:'Frame the problem',detail:'State the decision, audience, constraints, available information and definition of a useful result.'},
      {title:'Choose a method',detail:'Identify assumptions and select calculations, research or analysis appropriate to the question.'},
      {title:'Produce the work',detail:'Create the model, analysis, prototype or recommendation with traceable inputs and steps.'},
      {title:'Review and communicate',detail:'Test an alternative scenario, acknowledge limitations and explain the next decision.'},
    ],
    evidence:'Keep the actual deliverable and a short explanation of your assumptions, trade-offs and conclusions.',
  },
  webinars:{
    heading:'Prepare for a session without assuming availability',
    introduction:'Session schedules, recordings and registration depend on verified individual event details.',
    stages:[
      {title:'Verify the session',detail:'Check the actual status, date, time zone, format and whether registration or a recording is offered.'},
      {title:'Prepare a question',detail:'Identify a concept or decision you want to understand and note what you already know.'},
      {title:'Follow the explanation',detail:'Record the method, examples and unresolved questions; participate only when the format allows it.'},
      {title:'Apply the insight',detail:'Try one idea afterward and check any supporting material actually made available.'},
    ],
    evidence:'No session should be represented as upcoming or bookable without verified event data.',
  },
  resources:{
    heading:'Select a tool for a specific task',
    introduction:'Worksheets, templates and guides support thinking; they do not replace checking the underlying information.',
    stages:[
      {title:'Define the task',detail:'Identify what you need to calculate, organise, compare or communicate.'},
      {title:'Inspect the material',detail:'Check the stated purpose, format, inputs and any usage instructions before relying on it.'},
      {title:'Adapt responsibly',detail:'Replace sample figures and assumptions with relevant information; preserve source notes where necessary.'},
      {title:'Validate the output',detail:'Review formulas, missing fields and limitations, then explain how the result answers your question.'},
    ],
    evidence:'A checked, task-specific output is more useful than a template filled in without understanding.',
  },
} as const
import type { LearningSystem } from '../../types/system-journeys.ts'
export function journeyFor(system: LearningSystem) { return systemJourneys[system] }
