import { docLinks } from '~/utils/navigation'

/**
 * JSON index of markdown docs for AI agents.
 * Built from the generated navigation because Workers have no filesystem to list.
 */
export default defineEventHandler(() => ({
  files: docLinks.map((link) => {
    const slug = link.path.replace('/docs/', '')
    return {
      name: `${slug}.md`,
      path: `${link.path}.md`,
      apiPath: `/api/docs/${slug}.md`,
      slug,
      title: link.title,
      description: link.lead,
    }
  }),
  all: '/docs/all.md',
  llms: '/llms.txt',
  llmsFull: '/llms-full.txt',
}))
