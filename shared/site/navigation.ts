// Public navigation and route contracts. No published content records live here.
import type { SectionKey, SocialPlatform } from '../../types/navigation.ts'
export const sections = [
  {
    "key": "learn",
    "label": "Learn",
    "title": "Courses and structured learning",
    "type": "course",
    "path": "/learn",
    "description": "Explore course overviews, curricula and learning experiences."
  },
  {
    "key": "articles",
    "label": "Articles",
    "title": "Articles & insights",
    "type": "article",
    "path": "/articles",
    "description": "Explore educational articles, concepts, research and business insights."
  },
  {
    "key": "careers",
    "label": "Careers",
    "title": "Career exploration",
    "type": "career",
    "path": "/careers",
    "description": "Explore professional roles, skills, industries and opportunities."
  },
  {
    "key": "projects",
    "label": "Projects",
    "title": "Practical projects",
    "type": "project",
    "path": "/projects",
    "description": "Apply your knowledge through business problems, exercises and professional tasks."
  },
  {
    "key": "webinars",
    "label": "Webinars",
    "title": "Webinars & workshops",
    "type": "webinar",
    "path": "/webinars",
    "description": "Discover upcoming sessions and revisit previous learning experiences."
  },
  {
    "key": "resources",
    "label": "Resources",
    "title": "Learning resources",
    "type": "resource",
    "path": "/resources",
    "description": "Discover templates, worksheets, guides and supporting learning materials."
  }
] as const
export const supporting = [
  {
    "key": "guidance",
    "label": "Guidance",
    "path": "/guidance",
    "description": "Optional educational and career guidance."
  },
  {
    "key": "about",
    "label": "About Skillor",
    "path": "/about",
    "description": "An independent educational knowledge and practical learning platform."
  },
  {
    "key": "contact",
    "label": "Contact",
    "path": "/contact",
    "description": "Get in touch about educational support and platform enquiries."
  },
  {
    "key": "privacy",
    "label": "Privacy policy",
    "path": "/privacy",
    "description": "Privacy information and account data practices."
  },
  {
    "key": "terms",
    "label": "Terms of use",
    "path": "/terms",
    "description": "Terms governing use of the platform."
  }
] as const
export const primary = sections.filter(section => section.key !== 'resources')
// Footer membership is defined by stable route keys, not array positions.
export function sectionFor(key: SectionKey) {
  const entry = sections.find(item => item.key === key)
  if (!entry) throw new Error('Unknown section key')
  return entry
}
export function supportingFor(key: typeof supporting[number]['key']) {
  const entry = supporting.find(item => item.key === key)
  if (!entry) throw new Error('Unknown supporting page key')
  return entry
}
export const footerGroups = [
  { label: 'Explore', links: primary },
  { label: 'Learning Support', links: [sectionFor('resources'), supportingFor('guidance'), supportingFor('contact')] },
  { label: 'About Skillor', links: [supportingFor('about'), supportingFor('privacy'), supportingFor('terms')] }
] as const
export const publicRoutePatterns = [
  "/",
  "/learn",
  "/learn/[coursePublicId]/[courseSlug]",
  "/articles",
  "/articles/[publicId]/[slug]",
  "/careers",
  "/careers/[publicId]/[slug]",
  "/projects",
  "/projects/[publicId]/[slug]",
  "/webinars",
  "/webinars/[publicId]/[slug]",
  "/resources",
  "/resources/[publicId]/[slug]",
  "/learn/[coursePublicId]/[courseSlug]/lessons/[lessonPublicId]/[lessonSlug]",
  "/guidance",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/search"
] as const
export const searchTypes = ['course','lesson','article','career','project','webinar','resource'] as const
export const socialPlatforms = ['YouTube','Instagram','Facebook','LinkedIn'] as const
// Genuine verified URLs only. Unknown accounts are intentionally absent.
export const socialLinks: Partial<Record<SocialPlatform, string>> = {}
export const isPublicId = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
export const isSlug = (value: unknown): value is string => typeof value === 'string' && value.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
export function contentPath(section: SectionKey, id: string, slug: string) {
  if (!sections.some(s => s.key === section) || !isPublicId(id) || !isSlug(slug)) throw new Error('Invalid public content identity')
  return '/' + section + '/' + id.toLowerCase() + '/' + slug
}
export function lessonPath(courseId: string, courseSlug: string, lessonId: string, lessonSlug: string) {
  if (!isPublicId(lessonId) || !isSlug(lessonSlug)) throw new Error('Invalid lesson identity')
  return contentPath('learn', courseId, courseSlug) + '/lessons/' + lessonId.toLowerCase() + '/' + lessonSlug
}
export function boundedQuery(value: unknown) {
  return typeof value === 'string' ? value.trim().slice(0, 120) : ''
}

// Only local, relative return targets. The caller must additionally verify access.
export function safeReturnTo(value: unknown): string {
  if(typeof value!=='string'||value.length>1500||!value.startsWith('/')||value.startsWith('//')||/[\\\u0000-\u001f\u007f]/.test(value)||/%(?:2f|5c|00|0a|0d)/i.test(value))return '/'
  try { const u=new URL(value,'https://skillor.invalid'); if(u.origin!=='https://skillor.invalid'||u.pathname.startsWith('/auth')||u.pathname.startsWith('/api/')||u.pathname==='/api'||u.pathname==='/sign-in'||u.pathname.startsWith('/sign-in/'))return '/'; return u.pathname+u.search+u.hash } catch { return '/' }
}
