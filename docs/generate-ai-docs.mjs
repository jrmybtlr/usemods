/**
 * Regenerate website build prerequisites for AI discovery and navigation.
 * Safe for Workers/CI: no rollup dependency (unlike docs.mjs --bundle).
 */
import { resolve, join } from 'path'
import { fileURLToPath } from 'url'
import { promises as fsPromises } from 'fs'

const root = resolve(import.meta.dirname, '..')
const docsPagesDir = resolve(import.meta.dirname, 'pages')
const nuxtWebPath = resolve(root, 'nuxt-web')
const srcPath = resolve(root, 'src')

const metadataPattern = /\/\/\s+(title|description|lead):\s+([^\r\n]*)/g
const functionPattern = /\/\*\*[\s\S]*?\*\/\s*(export\s+(?:async\s+)?function\s+([a-zA-Z0-9_]+)\s*(?:<[^(]*?(?:\([^)]*\)[^(]*?)*>)?\s*\([\s\S]*?\)\s*:\s*([\w<>,[\]\s|]+(?:\{[\s\S]*?})?)?)/gms
const jsdocPattern = /\/\*\*([\s\S]*?)\*\//g
const files = ['formatters', 'dates', 'modifiers', 'generators', 'actions', 'numbers', 'data', 'validators', 'detections', 'devices', 'goodies', 'tailwind']

function stripFrontmatter(content) {
  return content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
}

function escapeForDoubleQuotedString(value) {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
}

function extractJsdocDescription(jsdoc) {
  return jsdoc
    .replace(/\/\*\*|\*\/|\*/g, '')
    .replace(/@\w+.*$/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * navigation.ts is gitignored and required by the Nuxt app at build time.
 */
async function generateNavigation() {
  const docLinks = []

  for (const file of files) {
    if (file === 'tailwind') continue

    const filePath = join(srcPath, `${file}.ts`)
    const content = await fsPromises.readFile(filePath, 'utf8')
    const metadata = Object.fromEntries([...content.matchAll(metadataPattern)].map(match => [match[1], match[2]]))

    const link = {
      path: `/docs/${file}`,
      title: metadata.title || file,
      lead: metadata.description || '',
    }

    if (metadata.lead) {
      link.icon = metadata.lead
    }

    docLinks.push(link)
  }

  const sortedDocLinks = files
    .filter(file => file !== 'tailwind')
    .map(file => docLinks.find(link => link.path === `/docs/${file}`))
    .filter(Boolean)

  const docLinksString = sortedDocLinks.map((link) => {
    const parts = [
      `    path: "${link.path}",`,
      `    title: "${link.title}",`,
      `    lead: "${escapeForDoubleQuotedString(link.lead)}",`,
    ]
    if (link.icon) {
      parts.push(`    icon: "${escapeForDoubleQuotedString(link.icon)}",`)
    }
    return `  {\n${parts.join('\n')}\n  }`
  }).join(',\n')

  const navigationContent = `interface NavLink {
  id?: string;
  path: string;
  title: string;
  lead: string;
  icon?: string;
}

export const introLinks: NavLink[] = [
  {
    id: "introduction",
    path: "/intro/introduction",
    title: "Introduction",
    lead: "UseMods is a mighty set of missing functions for your frontend, framework and SSR applications. All the bells, whistles, and scooter mirrors you'll ever need.",
  },
  {
    id: "installation",
    path: "/intro/installation",
    title: "Installation",
    lead: "Running and loving mods",
  },
];

export const docLinks: NavLink[] = [
${docLinksString}
];
`

  await fsPromises.mkdir(join(nuxtWebPath, 'utils'), { recursive: true })
  await fsPromises.writeFile(join(nuxtWebPath, 'utils', 'navigation.ts'), navigationContent)
  console.log('Generated utils/navigation.ts')
}

/**
 * search-index.ts powers the site command palette (⌘K).
 * Gitignored like navigation.ts — regenerated on predev/prebuild.
 */
async function generateSearchIndex() {
  /** @type {Array<{ type: string, title: string, module?: string, description: string, path: string }>} */
  const items = [
    {
      type: 'page',
      title: 'Introduction',
      description: 'UseMods is a mighty set of missing functions for your frontend, framework and SSR applications.',
      path: '/intro/introduction',
    },
    {
      type: 'page',
      title: 'Installation',
      description: 'Running and loving mods',
      path: '/intro/installation',
    },
  ]

  const docModules = files.filter(file => file !== 'tailwind')

  for (const file of docModules) {
    const content = await fsPromises.readFile(join(srcPath, `${file}.ts`), 'utf8')
    const metadata = Object.fromEntries([...content.matchAll(metadataPattern)].map(match => [match[1], match[2]]))
    const moduleTitle = metadata.title || file

    items.push({
      type: 'page',
      title: moduleTitle,
      module: file,
      description: metadata.description || metadata.lead || '',
      path: `/docs/${file}`,
    })

    const functions = [...content.matchAll(functionPattern)]
    for (const match of functions) {
      const [full, , functionName] = match
      // functionPattern may span prior non-exported JSDoc blocks; use the last
      // JSDoc immediately before `export function`.
      const jsdocBlocks = [...full.matchAll(jsdocPattern)]
      const description = jsdocBlocks.length > 0
        ? extractJsdocDescription(jsdocBlocks.at(-1)[0])
        : ''

      items.push({
        type: 'function',
        title: functionName,
        module: moduleTitle,
        description,
        path: `/docs/${file}#${functionName.toLowerCase()}`,
      })
    }
  }

  const itemsString = items.map((item) => {
    const parts = [
      `    type: "${item.type}",`,
      `    title: "${escapeForDoubleQuotedString(item.title)}",`,
    ]
    if (item.module) {
      parts.push(`    module: "${escapeForDoubleQuotedString(item.module)}",`)
    }
    parts.push(`    description: "${escapeForDoubleQuotedString(item.description)}",`)
    parts.push(`    path: "${item.path}",`)
    return `  {\n${parts.join('\n')}\n  }`
  }).join(',\n')

  const searchIndexContent = `export interface SearchItem {
  type: "page" | "function";
  title: string;
  module?: string;
  description: string;
  path: string;
}

export const searchIndex: SearchItem[] = [
${itemsString}
];
`

  await fsPromises.mkdir(join(nuxtWebPath, 'utils'), { recursive: true })
  await fsPromises.writeFile(join(nuxtWebPath, 'utils', 'search-index.ts'), searchIndexContent)
  console.log(`Generated utils/search-index.ts (${items.length} items)`)
}

async function generatePublicAiDocs() {
  const publicDocsDir = join(nuxtWebPath, 'public', 'docs')
  const publicIntroDir = join(nuxtWebPath, 'public', 'intro')
  await fsPromises.mkdir(publicDocsDir, { recursive: true })
  await fsPromises.mkdir(publicIntroDir, { recursive: true })

  const docModules = files.filter(file => file !== 'tailwind')
  const tocEntries = []

  for (const file of docModules) {
    const sourcePath = join(docsPagesDir, `${file}.md`)
    const content = await fsPromises.readFile(sourcePath, 'utf8')
    await fsPromises.writeFile(join(publicDocsDir, `${file}.md`), content)
    const titleMatch = content.match(/^#\s+(.+)$/m)
    tocEntries.push({
      name: file,
      title: titleMatch?.[1]?.trim() || file,
      content,
    })
  }

  const introSources = [
    { source: join(nuxtWebPath, 'content', '1.intro', '1.introduction.md'), dest: 'introduction.md' },
    { source: join(nuxtWebPath, 'content', '1.intro', '2.installation.md'), dest: 'installation.md' },
  ]

  for (const intro of introSources) {
    const content = await fsPromises.readFile(intro.source, 'utf8')
    await fsPromises.writeFile(join(publicIntroDir, intro.dest), stripFrontmatter(content))
  }

  let allMarkdownContent = `# UseMods Documentation\n\n`
  allMarkdownContent += `Complete documentation for all UseMods functions, optimized for AI and LLM consumption.\n\n`
  allMarkdownContent += `## Table of Contents\n\n`
  for (const entry of tocEntries) {
    allMarkdownContent += `- [${entry.title}](#${entry.name})\n`
  }
  allMarkdownContent += `\n---\n\n`
  for (const entry of tocEntries) {
    allMarkdownContent += entry.content
    allMarkdownContent += `\n---\n\n`
  }

  await fsPromises.writeFile(join(publicDocsDir, 'all.md'), allMarkdownContent)
  console.log('Generated public/docs markdown')
  return allMarkdownContent
}

/**
 * JSON index of the markdown docs. A static file because the site is deployed
 * as assets only, so server routes never run in production.
 */
async function generateDocsIndex() {
  const docLinks = []
  for (const file of files.filter(file => file !== 'tailwind')) {
    const content = await fsPromises.readFile(join(srcPath, `${file}.ts`), 'utf8')
    const metadata = Object.fromEntries([...content.matchAll(metadataPattern)].map(match => [match[1], match[2]]))
    docLinks.push({
      name: `${file}.md`,
      path: `/docs/${file}.md`,
      slug: file,
      title: metadata.title || file,
      description: metadata.description || '',
    })
  }

  const index = { files: docLinks, all: '/docs/all.md', llms: '/llms.txt', llmsFull: '/llms-full.txt' }
  await fsPromises.writeFile(join(nuxtWebPath, 'public', 'docs', 'index.json'), `${JSON.stringify(index, null, 2)}\n`)
  console.log('Generated docs/index.json')
}

async function generateLLMsTxt() {
  const baseUrl = 'https://usemods.com'
  const introLinks = [
    { path: '/intro/introduction.md', title: 'Introduction', lead: 'What UseMods is and why it exists.' },
    { path: '/intro/installation.md', title: 'Installation', lead: 'Install with npm, pnpm, yarn, bun, or the Nuxt module.' },
  ]

  const docLinks = []
  for (const file of files) {
    if (file === 'tailwind') continue
    const content = await fsPromises.readFile(join(srcPath, `${file}.ts`), 'utf8')
    const metadata = Object.fromEntries([...content.matchAll(metadataPattern)].map(match => [match[1], match[2]]))
    docLinks.push({
      path: `/docs/${file}.md`,
      title: metadata.title || file,
      lead: metadata.description || '',
    })
  }

  let llmsContent = `# UseMods\n\n`
  llmsContent += `> Zero-dependency JavaScript utility library with formatters, validators, generators, modifiers, and browser helpers for frontend and SSR apps.\n\n`
  llmsContent += `UseMods works with Nuxt, Next.js, Vue, React, Svelte, Solid, and Node. Prefer the markdown links below for LLM context; HTML docs are at the same paths without \`.md\`.\n\n`
  llmsContent += `- Package: \`usemods\` on npm\n`
  llmsContent += `- Nuxt module: \`usemods-nuxt\`\n`
  llmsContent += `- License: MIT\n`
  llmsContent += `- Repository: https://github.com/LittleFoxCompany/usemods\n\n`
  llmsContent += `## Getting Started\n\n`
  for (const link of introLinks) {
    llmsContent += `- [${link.title}](${baseUrl}${link.path}): ${link.lead}\n`
  }
  llmsContent += `\n## Documentation\n\n`
  for (const link of docLinks) {
    const note = link.lead ? `: ${link.lead}` : ''
    llmsContent += `- [${link.title}](${baseUrl}${link.path})${note}\n`
  }
  llmsContent += `\n## Full corpus\n\n`
  llmsContent += `- [Complete documentation](${baseUrl}/docs/all.md): All modules in one markdown file\n`
  llmsContent += `- [llms-full.txt](${baseUrl}/llms-full.txt): Full documentation corpus for RAG / agent ingest\n`
  llmsContent += `- [Documentation index](${baseUrl}/docs/index.json): JSON index of available markdown files\n\n`
  llmsContent += `## Optional\n\n`
  llmsContent += `- [HTML documentation home](${baseUrl}/intro/introduction): Human-oriented docs UI\n`
  llmsContent += `- [Sitemap](${baseUrl}/sitemap.xml): All indexable HTML pages\n`
  llmsContent += `- [GitHub repository](https://github.com/LittleFoxCompany/usemods): Source code and issues\n`

  await fsPromises.writeFile(join(nuxtWebPath, 'public', 'llms.txt'), llmsContent)
  console.log('Generated llms.txt')
}

async function generateLLMsFullTxt(allMarkdownContent) {
  // Use in-memory corpus from generatePublicAiDocs — avoid re-reading disk,
  // which races when docs.mjs clearAll() runs in a parallel workspace build.
  const baseUrl = 'https://usemods.com'
  let llmsFullContent = `# UseMods - Full Documentation\n\n`
  llmsFullContent += `Complete documentation for all UseMods functions, optimized for AI and LLM consumption.\n\n`
  llmsFullContent += `Base URL: ${baseUrl}\n`
  llmsFullContent += `Index: ${baseUrl}/llms.txt\n\n`
  llmsFullContent += `---\n\n`
  llmsFullContent += allMarkdownContent
  await fsPromises.writeFile(join(nuxtWebPath, 'public', 'llms-full.txt'), llmsFullContent)
  console.log('Generated llms-full.txt')
}

async function generateSitemap() {
  const baseUrl = 'https://usemods.com'
  const currentDate = new Date().toISOString()
  const docModules = files.filter(file => file !== 'tailwind')

  let sitemapContent = '<?xml version="1.0" encoding="UTF-8"?>\n'
  sitemapContent += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'

  const urls = [
    { path: '/', priority: '1.0', changefreq: 'weekly' },
    { path: '/intro/introduction', priority: '0.9', changefreq: 'monthly' },
    { path: '/intro/installation', priority: '0.9', changefreq: 'monthly' },
    ...docModules.flatMap(file => [
      { path: `/docs/${file}`, priority: '0.8', changefreq: 'weekly' },
      { path: `/docs/${file}.md`, priority: '0.7', changefreq: 'weekly' },
    ]),
    { path: '/llms.txt', priority: '0.9', changefreq: 'weekly' },
    { path: '/llms-full.txt', priority: '0.8', changefreq: 'weekly' },
    { path: '/docs/all.md', priority: '0.8', changefreq: 'weekly' },
    { path: '/intro/introduction.md', priority: '0.7', changefreq: 'weekly' },
    { path: '/intro/installation.md', priority: '0.7', changefreq: 'weekly' },
  ]

  for (const page of urls) {
    sitemapContent += '  <url>\n'
    sitemapContent += `    <loc>${baseUrl}${page.path}</loc>\n`
    sitemapContent += `    <lastmod>${currentDate}</lastmod>\n`
    sitemapContent += `    <changefreq>${page.changefreq}</changefreq>\n`
    sitemapContent += `    <priority>${page.priority}</priority>\n`
    sitemapContent += '  </url>\n'
  }

  sitemapContent += '</urlset>\n'
  await fsPromises.writeFile(join(nuxtWebPath, 'public', 'sitemap.xml'), sitemapContent)
  console.log('Generated sitemap.xml')
}

export async function generateAiDiscoveryAssets() {
  // Website build requires navigation.ts / search-index.ts (gitignored generated files)
  await generateNavigation()
  await generateSearchIndex()
  const allMarkdownContent = await generatePublicAiDocs()
  await generateDocsIndex()
  await generateLLMsTxt()
  await generateLLMsFullTxt(allMarkdownContent)
  await generateSitemap()
  console.log('AI discovery assets ready')
}

const isDirectRun = process.argv[1]
  && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))

if (isDirectRun) {
  await generateAiDiscoveryAssets()
}
