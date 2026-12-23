import { docLinks, introLinks } from '~/utils/navigation'

const siteUrl = 'https://usemods.com'
const defaultTitle = 'UseMods: zero-dependency JavaScript utilities'
const defaultDescription = 'Zero-dependency JavaScript utilities for frontend and SSR — formatters, validators, generators, modifiers, and browser helpers.'

interface PageSeo {
  title: string
  description: string
  /** Path of the markdown mirror, when the page has one */
  markdown?: string
}

const pages = new Map<string, PageSeo>([
  ['/', { title: defaultTitle, description: defaultDescription }],
  ...introLinks.map((link): [string, PageSeo] => [link.path, {
    title: `${link.title} | UseMods`,
    description: link.lead,
    markdown: `${link.path}.md`,
  }]),
  ...docLinks.map((link): [string, PageSeo] => [link.path, {
    title: `${link.title}: JavaScript utility functions | UseMods`,
    description: link.lead,
    markdown: `${link.path}.md`,
  }]),
  // Overrides the playful navigation lead, which says little in a search result
  ['/intro/installation', {
    title: 'Installation | UseMods',
    description: 'Install UseMods with npm, pnpm, yarn or bun, or add the usemods-nuxt module to auto-import every function in Nuxt.',
    markdown: '/intro/installation.md',
  }],
  ['/docs/tailwind', { title: 'Tailwind | UseMods', description: 'Tailwind CSS helpers that ship with UseMods.' }],
])

/**
 * Give each page its own title, description and social tags, plus a canonical
 * URL so copies on other hosts (www, preview deployments) resolve to one page.
 * Unknown paths get the defaults and no canonical URL.
 */
export function usePageSeo() {
  const route = useRoute()
  const path = computed(() => route.path.replace(/\/+$/, '') || '/')
  const page = computed(() => pages.get(path.value))
  const title = computed(() => page.value?.title ?? 'UseMods')
  const description = computed(() => page.value?.description ?? defaultDescription)
  const url = computed(() => page.value ? `${siteUrl}${path.value}` : undefined)

  useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogUrl: url,
    ogType: 'website',
    ogSiteName: 'UseMods',
    ogImage: `${siteUrl}/og-image.jpg`,
    twitterCard: 'summary_large_image',
  })

  useHead({
    link: computed(() => [
      ...(url.value ? [{ rel: 'canonical', href: url.value }] : []),
      ...(page.value?.markdown
        ? [{ rel: 'alternate', type: 'text/markdown', href: page.value.markdown, title: 'This page (Markdown)' }]
        : []),
    ]),
  })
}
