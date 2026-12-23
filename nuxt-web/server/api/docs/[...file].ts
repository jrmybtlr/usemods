import { docLinks } from '~/utils/navigation'

/**
 * Send API markdown requests to the static file. Workers can't read `public/`
 * from disk, and the static copy is already served with the right headers.
 */
export default defineEventHandler((event) => {
  const slug = (getRouterParam(event, 'file') ?? '').replace(/\.md$/, '')
  const known = slug === 'all' || docLinks.some(link => link.path === `/docs/${slug}`)

  if (!known) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Documentation file not found',
    })
  }

  return sendRedirect(event, `/docs/${slug}.md`, 301)
})
