import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { projects } from '../src/projects.mjs'

const root = 'http://127.0.0.1:4173/monolith/'
const routes = ['', 'portfolio/', ...projects.map(p => p.path), 'studio/', 'contacts/']
const capture = process.argv.includes('--capture')
const errors = []
const targets = new Set()
const path = process.env.CHROME_PATH || '/usr/bin/chromium'
const browser = await chromium.launch({ executablePath: existsSync(path) ? path : undefined })
console.log('Chromium', browser.version())
const widths = [320, 390, 768, 1024, 1440, 1920]
const directory = 'docs/screenshots'
if (capture) await mkdir(directory, { recursive: true })

async function save(page, name, fullPage = true) {
  if (!capture) return
  const buffer = await page.screenshot({ fullPage, animations: 'disabled' })
  await sharp(buffer).webp({ quality: 84 }).toFile(`${directory}/${name}-${page.viewportSize().width}.webp`)
}

async function audit(page) {
  if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  const results = await page.evaluate(async () => {
    const report = await window.axe.run()
    return report.violations.map(v => [v.id, v.nodes.map(n => n.target)])
  })
  if (results.length) errors.push([page.url(), page.viewportSize().width, results])
}

async function checkWidth(page) {
  const size = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth])
  assert.equal(...size, page.url())
}

// A navigation can cancel a lazy image even after window.load. Check each
// resource before leaving, including on the history traversal and reloads.
async function ready(page) {
  await page.evaluate(async () => {
    const icon = new Image()
    icon.src = document.querySelector('link[rel=icon]').href
    await icon.decode()
    await document.fonts.ready
    await Promise.all([...document.querySelectorAll('img[src]')].map(img => {
      img.loading = 'eager'
      return img.decode()
    }))
  })
}

async function checkPage(page, route, width) {
  const response = await page.goto(root + route)
  assert.equal(response.status(), 200)
  assert.equal(page.url(), root + route)
  await ready(page)
  await checkWidth(page)
  assert.equal(await page.locator('main h1').count(), 1)
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://fr0m1x.github.io/monolith/' + route)
  assert.ok(await page.locator('meta[name=description]').getAttribute('content'))
  const links = await page.locator('a').evaluateAll(nodes => nodes.map(a => a.href))
  for (const link of links) {
    assert.ok(link.startsWith(root), link)
    const { hash } = new URL(link)
    if (hash) assert.equal(await page.locator(hash).count(), 1)
    targets.add(link.split('#')[0])
  }
  if (!route || [390,1440].includes(width)) await save(page, route.split('/').filter(Boolean).at(-1) || 'home')
  if ([390,1440].includes(width)) await audit(page)
  await page.reload()
  await ready(page)
  assert.equal(page.url(), root + route)
  assert.ok(await page.locator('h1').isVisible())
  if (width === 390) assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
  return page.title()
}

async function gallery(page, project, width) {
  const expected = offset => root + projects.at((project.index + offset) % projects.length).path
  for (const [rel, step] of [['next', 1], ['prev', -1]]) {
    assert.equal(await page.locator('a[rel=' + rel + ']').evaluate(a => a.href), expected(step))
  }
  const link = page.locator('.slide').first()
  await link.focus()
  await page.keyboard.press('Enter')
  const dialog = page.locator('#gallery')
  const img = dialog.locator('img')
  const verify = async i => {
    await img.evaluate(node => node.decode())
    assert.equal(await img.getAttribute('alt'), project.views[i])
    assert.equal(await dialog.evaluate(d => d.matches(':modal') && d.contains(document.activeElement)), true)
  }
  await verify(0)
  if (project.index === 0 && width <= 390) {
    await save(page, 'gallery', false)
    if (width === 390) await audit(page)
  }
  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowRight')
  await verify(1)
  await page.keyboard.press('ArrowLeft')
  await verify(0)
  await dialog.getByLabel('Предыдущий кадр').click()
  await verify(1)
  await dialog.getByLabel('Следующий кадр').click()
  await verify(0)
  if (width <= 390) {
    const session = await page.context().newCDPSession(page)
    for (const [type,x] of [['touchStart',245],['touchMove',110],['touchEnd',0]]) {
      await session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 380 }] : [] })
    }
    await session.detach()
    await verify(1)
  }
  await page.keyboard.press('Escape')
  assert.equal(await link.evaluate(a => a === document.activeElement), true)
  await page.locator('.slide').last().click()
  await verify(1)
  await dialog.locator('[data-close]').click()
  assert.equal(await dialog.isVisible(), false)
}

async function portfolio(page, width) {
  const visible = page.locator('.catalog a:visible')
  const button = name => page.getByRole('button', { name, exact: true })
  for (const view of ['Список', 'Галерея']) {
    await button(view).click()
    for (const name of ['Жилая архитектура', 'Культура', 'Гостеприимство', 'Интерьеры', 'Все']) {
      await button(name).click()
      const results = projects.filter(p => name === 'Все' || p.category === name)
      assert.deepEqual(await visible.locator('h3').allTextContents(), results.map(p => p.name))
      assert.equal(await button(name).getAttribute('aria-pressed'), 'true')
      await checkWidth(page)
    }
    if (view === 'Список') {
      const margins = await visible.evaluateAll(nodes => nodes.map(a => getComputedStyle(a).marginTop))
      assert.ok(margins.every(m => m === '0px'), margins.join(' '))
      if ([390,768,1440].includes(width)) await save(page, 'list')
    }
  }
  await button('Культура').click()
  await button('Список').click()
  const url = page.url()
  await page.reload()
  await ready(page)
  assert.equal(await visible.count(), 2)
  await visible.first().click()
  await page.waitForURL(root + projects[1].path)
  await ready(page)
  await page.goBack()
  await ready(page)
  assert.equal(page.url(), url)
  assert.equal(await visible.count(), 2)
  await page.goForward()
  await ready(page)
  assert.equal(page.url(), root + projects[1].path)
  await page.locator('[rel=next]').click()
  await page.waitForURL(root + projects[2].path)
  await ready(page)
  await page.locator('[rel=prev]').click()
  await page.waitForURL(root + projects[1].path)
  await ready(page)
}

async function form(page, width) {
  const download = page.getByText('Скачать черновик')
  const invalid = () => page.locator('form :invalid').count()
  const requests = []
  const listener = req => requests.push(req.url())
  page.on('request', listener)
  await download.click()
  assert.equal(await invalid(), 3)
  await page.fill('[name=person]', '   ')
  await page.fill('[name=email]', 'invalid')
  await page.fill('[name=message]', '  ')
  assert.equal(await invalid(), 3)
  const draft = 'Тест\nqa@monolith.example\n\nТекст обращения'
  await page.fill('[name=person]', 'Тест')
  await page.fill('[name=email]', 'qa@monolith.example')
  await page.fill('[name=message]', 'Текст обращения')
  const file = page.waitForEvent('download')
  await download.click()
  assert.equal(await readFile(await (await file).path(), 'utf8'), draft)
  await page.getByText('Скопировать', { exact: true }).click()
  if (width === 320) {
    await page.waitForSelector('textarea[readonly]:visible')
    assert.equal(await page.locator('textarea[readonly]').inputValue(), draft)
  } else {
    await page.getByText(/Черновик скопирован/).waitFor()
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), draft)
  }
  page.off('request', listener)
  assert.deepEqual(requests, [])
}

try {
  for (const width of widths) {
    const page = await browser.newPage({
      viewport: { width, height: width <= 390 ? 844 : width === 768 ? 1024 : 960 },
      hasTouch: width <= 390, reducedMotion: width === 1920 ? 'no-preference' : 'reduce',
      permissions: width === 320 ? [] : ['clipboard-read','clipboard-write']
    })
    page.setDefaultTimeout(6000)
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('pageerror', e => errors.push(e.message))
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    page.on('requestfailed', r => errors.push([r.url(), r.failure()]))
    page.on('request', r => { if (!r.url().startsWith(root)) errors.push(r.url()) })
    const titles = new Set()
    for (const route of routes) {
      titles.add(await checkPage(page, route, width))
      if (route === 'portfolio/') await portfolio(page, width)
      const project = projects.find(p => p.path === route)
      if (project) await gallery(page, project, width)
      if (route === 'contacts/') await form(page, width)
    }
    assert.equal(titles.size, 10)
    await page.goto(root)
    await ready(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    assert.equal(page.url(), root + '#main')
    if (width <= 390) {
      const opener = page.locator('.menu-open')
      await opener.tap()
      await page.keyboard.press('Tab')
      assert.equal(await page.locator('#menu').evaluate(d => d.contains(document.activeElement)), true)
      await page.keyboard.press('Escape')
      assert.equal(await opener.evaluate(n => n === document.activeElement), true)
      await opener.tap()
      if (width === 390) {
        await save(page, 'menu', false)
        await audit(page)
      }
      await page.locator('#menu').getByText('Студия').tap()
    } else await page.locator('header').getByText('Студия').click()
    await page.waitForURL(root + 'studio/')
    await ready(page)
    await page.close()
    console.log(width, '10 routes, interactions complete', JSON.stringify(errors))
  }
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } })
  for (const route of routes) {
    await plain.goto(root + route)
    await checkWidth(plain)
    assert.ok(await plain.locator('header nav').isVisible())
  }
  await plain.close()
  const http = await browser.newContext()
  for (const url of [...targets, root + 'robots.txt', root + 'sitemap.xml']) {
    assert.equal((await http.request.get(url)).status(), 200, url)
  }
  console.log(targets.size, 'unique link targets plus robots and sitemap')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
