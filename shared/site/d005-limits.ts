// Shared bounds for the authoring package and the review practice endpoint.
export const d005Limits = {
  records: 1000,
  modules: 1000,
  assets: 1000,
  assetBytes: 65536,
  markdown: 200000,
  classificationCount: 30,
  classificationLength: 120,
  questionCount: 100,
  questionId: 80,
  answerCount: 20,
  answerLength: 100,
  questionText: 4000,
  optionText: 1000,
  actionBytes: 8192,
} as const

export const d005ContentGroups = {
  articles: 'article',
  courses: 'course',
  careers: 'career',
  projects: 'project',
  webinars: 'webinar',
  resources: 'resource',
} as const
