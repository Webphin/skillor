import type { systemJourneys } from '../shared/site/system-journeys.ts'

export type LearningSystem = keyof typeof systemJourneys
export interface SystemLearningJourneyProps { system: LearningSystem }
