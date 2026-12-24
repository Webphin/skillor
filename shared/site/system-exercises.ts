// SK-009: original self-contained exercises; these are examples, not catalogue records.
export const systemExercises = {
  courses: {
    title: 'Check whether a lesson became a skill',
    prompt: 'Suppose a lesson explains gross profit: revenue minus cost of goods sold. A shop reports ₹80,000 revenue and ₹52,000 cost of goods sold. Calculate gross profit, then repeat after costs rise by ₹4,000 while revenue stays unchanged.',
    selfCheck: 'Gross profit is ₹28,000 initially and ₹24,000 after the cost increase. The ₹4,000 cost increase reduces gross profit by ₹4,000. If your answers differ, check which costs belong in cost of goods sold.',
  },
  articles: {
    title: 'Challenge a claim before accepting it',
    prompt: 'An article claims that sales rose 20% because an advertisement ran in the same month. List two other possible explanations, and describe what evidence would help distinguish correlation from causation.',
    selfCheck: 'Seasonality, a price change, distribution growth or a competitor shortage are plausible alternatives. A comparison group, earlier sales trend and dates of other changes would strengthen the analysis. Timing alone does not establish causation.',
  },
  careers: {
    title: 'Compare a role with your current skills',
    prompt: 'Choose a publicly available job description for a role you are exploring. Separate its requirements into knowledge, tools, communication and experience. Identify one representative task you could attempt now and one requirement you cannot yet demonstrate.',
    selfCheck: 'A useful answer names an actual source, distinguishes essential from preferred requirements and provides evidence for the skill gap. Do not treat one job advertisement as a universal description of the career.',
  },
  projects: {
    title: 'Make a decision with explicit assumptions',
    prompt: 'A small event has a fixed venue cost of ₹6,000, a variable cost of ₹120 per attendee and a ticket price of ₹200. Calculate the break-even attendance, then identify one operational risk the calculation ignores.',
    selfCheck: 'Contribution per attendee is ₹80, so break-even attendance is 75. The calculation assumes every attendee pays, costs stay constant and capacity is sufficient. Refunds, no-shows or taxes could change the decision.',
  },
  webinars: {
    title: 'Prepare one question worth asking',
    prompt: 'Choose a subject you want explained. Write what you already understand, one specific point of confusion and a short question that could be answered with an example. Check the event details before expecting a live response.',
    selfCheck: 'A useful question is specific enough to answer and includes context. If there is no verified live event, use the question to guide independent study rather than assuming registration or attendance is possible.',
  },
  resources: {
    title: 'Audit a worksheet before using its result',
    prompt: 'A template calculates margin as profit divided by revenue. Enter hypothetical revenue of ₹50,000 and profit of ₹12,500. Verify the result manually, then describe what would happen if revenue were zero.',
    selfCheck: 'Margin is 25%. Dividing by zero is undefined; a reliable worksheet should flag or handle the missing denominator rather than presenting a misleading percentage. Check units, formula references and input assumptions.',
  },
} as const
