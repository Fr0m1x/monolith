import { cp, mkdir, writeFile, readdir, rm } from 'node:fs/promises'
import sharp from 'sharp'
import { projects } from './src/projects.mjs'
import { page, home, portfolio, projectPage, studio, contacts } from './src/templates.mjs'

const output = '_site/monolith'
await rm(output, { recursive: true, force: true })
await cp('assets', output + '/assets', { recursive: true })
for (const file of await readdir('assets/images')) {
  const image = sharp('assets/images/' + file)
  const folder = output + '/assets/images/'
  if (file === 'hero.webp') {
    await image.clone().extract({ left: 294, top: 0, width: 880, height: 1024 })
      .webp({ quality: 81 }).toFile(folder + 'portrait.webp')
    await image.webp({ quality: 86 }).toFile(folder + 'landscape.webp')
    continue
  }
  // The wide index frame shows half of the vertical original.
  if (file === '01-coast-0.webp') {
    await image.clone().resize(768, 516).webp({ quality: 82 }).toFile(folder + 'cover.webp')
  }
  await image.clone().webp({ quality: 82 }).toFile(folder + 'preview-' + file)
  await image.resize(480).webp({ quality: 83 }).toFile(folder + 'small-' + file)
}
const pages = [
  ['', 'Архитектурное бюро', 'MONOLITH — вымышленное архитектурное бюро. Шесть историй о свете, времени и материале в жилых и общественных пространствах.', home()],
  ['portfolio/', 'Проекты', 'Галерея и список шести вымышленных проектов MONOLITH. Дома, культурные пространства, гостевые павильоны и интерьеры.', portfolio()],
  ...projects.map(p => [p.path, p.name, `${p.place}, ${p.year}. ${p.concept} Вымышленный проект MONOLITH.`, projectPage(p)]),
  ['studio/', 'Студия', 'История и принципы вымышленной студии MONOLITH. Как наблюдения за местом становятся чертежами, макетами и пространством.', studio()],
  ['contacts/', 'Контакты', 'Составьте и сохраните черновик обращения в вымышленное архитектурное бюро MONOLITH. Данные остаются на вашем устройстве.', contacts()]
]
const domain = 'https://fr0m1x.github.io/monolith/'
for (const [path, title, description, body] of pages) {
  await mkdir(output + '/' + path, { recursive: true })
  await writeFile(output + '/' + path + 'index.html', page(path, title, description, body, domain + path))
}
await writeFile(output + '/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(([path]) => `  <url><loc>${domain}${path}</loc></url>`).join('\n')}
</urlset>\n`)
await writeFile(output + '/robots.txt', `User-agent: *
Allow: /monolith/
Sitemap: ${domain}sitemap.xml
`)
