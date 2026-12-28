import { readFileSync } from 'node:fs'
import { projects } from './projects.mjs'

const icon = readFileSync(new URL('../assets/icon.svg', import.meta.url)).toString('base64')
const base = '/monolith/'
const links = [['portfolio/', 'Проекты'], ['studio/', 'Студия'], ['contacts/', 'Контакты']]
const arrow = '<span aria-hidden="true">→</span>'
const action = (path, label) => `<a class="action" href="${base}${path}">${label} ${arrow}</a>`

export function page(path, title, description, body, canonical) {
  const navigation = links.map(([href, label]) => {
    const current = path === href ? 'page' : href === 'portfolio/' && path.startsWith('projects/') ? 'location' : ''
    return `<a href="${base}${href}"${current ? ` aria-current="${current}"` : ''}>${label}</a>`
  }).join('')
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} — MONOLITH</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}">
  <link rel="icon" href="data:image/svg+xml;base64,${icon}">
  <link rel="preload" href="${base}assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${base}assets/site.css">
  <script defer src="${base}assets/site.js"></script>
</head>
<body>
<a class="skip" href="#main">К содержанию</a>
<header class="wrap">
  <a class="logo" href="${base}" aria-label="MONOLITH. Главная">MONOLITH.</a>
  <nav aria-label="Основная">${navigation}</nav>
  <span class="label language">RU</span>
  <button class="menu-open" aria-haspopup="dialog" aria-controls="menu" hidden>Меню <span aria-hidden="true"></span></button>
</header>
<dialog id="menu" aria-label="Меню">
  <div class="wrap"><div class="menu-head"><span class="logo">MONOLITH.</span><button data-close autofocus>Закрыть ×</button></div>
  <nav aria-label="Мобильная"><a href="${base}"${path ? '' : ' aria-current="page"'}>Главная</a>${navigation}</nav>
  <p class="label">Вымышленное архитектурное бюро</p></div>
</dialog>
<main id="main" tabindex="-1">${body}</main>
<footer><div class="wrap">
  <div><p class="label">MONOLITH. / Вымышленное архитектурное бюро</p>
  <a class="conversation" href="${base}contacts/">Пространство начинается<br>с разговора.</a>
  <p class="fine">Демонстрационное портфолио · Все объекты вымышлены</p></div>
  <nav aria-label="В нижней части страницы">${navigation}${arrow}</nav>
</div></footer>
</body></html>`
}

function photo(p, view = 0, sizes = '100vw', priority = false) {
  const file = p.id + '-' + view + '.webp'
  const dimensions = p.index === 0 ? [768, 1024] : [887, 887]
  return `<img alt="${p.views[view]}" width="${dimensions[0]}" height="${dimensions[1]}"
    src="${base}assets/images/preview-${file}" sizes="${sizes}"
    srcset="${base}assets/images/small-${file} 480w, ${base}assets/images/preview-${file} ${dimensions[0]}w"
    ${priority ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`
}

const entry = (p, cover = false) => `<a class="entry" href="${base}${p.path}" data-category="${p.category}">
  <div class="frame">${cover
    ? `<img src="${base}assets/images/cover.webp" width="768" height="516" alt="${p.views[0]}" fetchpriority="high">`
    : photo(p, 0, '(max-width: 700px) 100vw, 55vw')}</div>
  <span class="label">${p.number} / ${p.category}</span>
  <h3>${p.name}</h3>
  <span class="fine">${p.place} · ${p.year}</span>
</a>`

export function home() {
  return `<section class="hero">
  <picture>
    <source media="(max-width: 700px)" srcset="${base}assets/images/portrait.webp">
    <img src="${base}assets/images/landscape.webp" alt="Бетонный дом на фоне окутанных туманом гор" width="1536" height="1024" fetchpriority="high">
  </picture>
  <div class="wrap">
    <p class="label" lang="en">Architecture &amp; Material Culture  /  01—06</p>
    <h1>MONOLITH.</h1>
    <p class="tagline">Архитектура, которая остаётся.</p>
    <a class="label" href="#selected">Избранные проекты  ↓</a>
  </div>
</section>
<div class="wrap">
  <section id="selected">
    <p class="label">01 / Избранные работы</p>
    <div class="split introduction">
      <h2>Пространства, в которых слышно тишину.</h2>
      <p>Шесть вымышленных архитектурных историй о свете, времени и материале.</p>
    </div>
    <div class="pair">${entry(projects[0])}${entry(projects[1])}</div>
    <div class="feature">${entry(projects[2])}
      <div><p class="statement">Мы строим не форму,<br>а отношения с местом.</p>
      <p>Работа начинается с наблюдения: рельеф, свет, маршруты людей. Затем остаётся только необходимое.</p>
      ${action('portfolio/', 'Все проекты')}</div>
    </div>
  </section>
  <section class="philosophy">
    <p class="label">02 / Философия</p>
    <div class="split"><h2>Материал. Свет. Время.</h2>
    <div><p>MONOLITH — вымышленное бюро с вниманием к долговечности и человеческому масштабу.</p>
    ${action('studio/', 'О студии')}</div></div>
  </section>
</div>`
}

export function portfolio() {
  const filters = ['Все', ...new Set(projects.map(p => p.category))]
  return `<div class="wrap inner">
    <div class="split"><h1>Проекты</h1><p>Шесть вымышленных проектов бюро. Все изображения — архитектурные визуализации.</p></div>
    <div class="toolbar" hidden>
      <div role="group" aria-label="Категории">${filters.map((f,i) => `<button aria-pressed="${!i}">${f}</button>`).join('')}</div>
      <div role="group" aria-label="Вид"><button aria-pressed="true">Галерея</button><button aria-pressed="false">Список</button></div>
    </div>
    <section class="catalog">
      <h2 class="sr" aria-live="polite">Проектов — 6</h2>
      ${projects.map(p => entry(p, p.id === '01-coast')).join('')}
    </section>
  </div>`
}

export function projectPage(p) {
  const adjacent = direction => {
    const other = projects.at((p.index + direction) % projects.length)
    return `<a href="${base}${other.path}" rel="${direction > 0 ? 'next' : 'prev'}">
      <span class="label">${direction > 0 ? 'Далее →' : '← Назад'}</span>${other.name}</a>`
  }
  const slide = i => `<a class="slide frame" href="${base}assets/images/${p.id}-${i}.webp" aria-label="Увеличить. ${p.views[i]}">
    ${photo(p, i, '(max-width: 700px) 100vw, 55vw', i === 0)}<span aria-hidden="true">＋</span></a>`
  return `<article class="wrap inner project">
    <a class="label" href="${base}portfolio/">← Проекты   /   ${p.number} — 06</a>
    <h1>${p.name}</h1>
    <dl>${[['Тип',p.category],['Место',p.place],['Площадь',p.area + ' м²'],['Год',p.year]].map(([k,v])=>`<div><dt class="label">${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <div class="spread">${slide(0)}
      <div><p class="label">01 / Замысел</p><p class="statement">${p.concept}</p>
      <p class="fine">Вымышленный проект. Характеристики, история и визуализации созданы для демонстрации.</p></div>
    </div>
    <div class="spread reverse">${slide(1)}
      <div><p class="label">02 / Пространство</p><h2>${p.title}</h2><p>${p.story}</p></div>
    </div>
    <nav class="adjacent" aria-label="Соседние проекты">${adjacent(-1)}${adjacent(1)}</nav>
    <dialog id="gallery" aria-label="Галерея. ${p.name}">
      <button data-close autofocus>Закрыть ×</button>
      <img alt="">
      <div><button aria-label="Предыдущий кадр">←</button><p aria-live="polite"></p><button aria-label="Следующий кадр">→</button></div>
    </dialog>
  </article>`
}

export function studio() {
  return `<div class="wrap inner studio">
    <div class="split"><h1>Студия</h1><p>MONOLITH — вымышленное бюро. Здесь мы показываем, как могла бы работать студия.</p></div>
    <div class="spread">
      <figure>${photo(projects[5], 1, '(max-width: 700px) 100vw, 55vw', true)}
      <figcaption class="fine">Мастерская 06 · Визуализация рабочего пространства</figcaption></figure>
      <div><p class="label">01 / Начало</p><h2>За одним столом</h2>
      <p>История бюро начинается с общей мастерской в бывшем цехе. За длинным столом встречаются архитекторы, мастера по дереву и исследователи города. Здесь собирают макеты, рассматривают образцы и обсуждают первые эскизы с будущими жителями дома.</p></div>
    </div>
    <section class="process"><p class="label">02 / Подход</p>
      <h2>От участка до дверной ручки</h2>
      <p class="statement">Мы подолгу бываем на месте. Важно знать, откуда дует ветер, где подолгу лежит снег и какой дорогой дети идут в школу.</p>
      <ol>${[
        ['Наблюдение','Обходим участок, записываем звуки и отмечаем на плане путь солнца. Вместе с заказчиком описываем будущий день в доме.'],
        ['Эскиз','Делаем несколько макетов в одном масштабе. Смотрим, как посадка здания меняет двор, виды из окон и соседнюю улицу.'],
        ['Проект','Согласуем конструкцию и инженерные сети. Собираем фрагменты фасада в натуральную величину, проверяем цвет и фактуру на участке.'],
        ['Стройка','Сверяем узлы с чертежами на площадке. После заселения возвращаемся, чтобы узнать, как дом пережил первый сезон.']
      ].map(([title,copy],i)=>`<li><span class="label">0${i+1}</span><h3>${title}</h3><p>${copy}</p></li>`).join('')}</ol>
    </section>
  </div>`
}

export function contacts() {
  return `<div class="wrap inner contact">
    <h1>Контакты</h1>
    <div class="spread">
      <div><h2>Расскажите о месте</h2>
        <p>Где вы хотите строить? Что хотелось бы сохранить? Начните с того, что уже знаете.</p>
        <p class="label">Почта бюро</p>
        <p class="address">studio@monolith.example</p>
        <p class="fine">Бюро и адрес вымышлены. Почта не работает.</p>
      </div>
      <form hidden>
        <p id="notice">Все поля обязательны. Черновик можно скачать или скопировать. Данные остаются на вашем устройстве, отправки на сервер нет.</p>
        <label>Имя<input name="person" required maxlength="100" autocomplete="name"></label>
        <label>Электронная почта<input type="email" name="email" required maxlength="254" autocomplete="email"></label>
        <label>О проекте<textarea name="message" rows="4" required maxlength="5000"></textarea></label>
        <div><button class="action" type="submit">Скачать черновик ↓</button><button type="submit" value="copy">Скопировать</button></div>
        <p role="status"></p>
        <label hidden>Выделите текст и скопируйте вручную<textarea readonly rows="6"></textarea></label>
      </form>
      <noscript>Для сохранения черновика включите JavaScript. Отправки на сервер нет.</noscript>
    </div>
  </div>`
}
