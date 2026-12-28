const menu = document.querySelector('#menu')
const opener = document.querySelector('.menu-open')
opener.hidden = false
opener.onclick = () => {
  opener.focus({ preventScroll: true })
  menu.showModal()
}
matchMedia('(min-width: 701px)').onchange = e => {
  if (e.matches) menu.close()
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('[data-close]').onclick = () => dialog.close()
  // Do not restore an open overlay from the back/forward cache.
  addEventListener('pagehide', () => dialog.close())
}

const toolbar = document.querySelector('.toolbar')
if (toolbar) {
  const catalog = document.querySelector('.catalog')
  const entries = [...catalog.querySelectorAll('a')]
  const [filters, views] = toolbar.children
  toolbar.hidden = false
  function select(group, active) {
    for (const button of group.children) {
      button.setAttribute('aria-pressed', button === active)
    }
  }
  function display(category, list) {
    select(filters, [...filters.children].find(b => b.textContent === category) || filters.firstElementChild)
    select(views, views.children[Number(list)])
    catalog.classList.toggle('list', list)
    let count = 0
    for (const entry of entries) {
      entry.hidden = category && category !== entry.dataset.category
      if (!entry.hidden) entry.dataset.position = count++ % 4
    }
    catalog.querySelector('h2').textContent = 'Проектов — ' + count
  }

  const params = new URLSearchParams(location.search)
  let category = entries.find(a => a.dataset.category === params.get('type'))?.dataset.category || ''
  let list = params.get('view') === 'list'
  display(category, list)
  toolbar.onclick = event => {
    const button = event.target.closest('button')
    if (!button) return
    if (filters.contains(button)) category = button === filters.firstElementChild ? '' : button.textContent
    if (views.contains(button)) list = button === views.lastElementChild
    const url = new URL(location.href)
    if (category) url.searchParams.set('type', category)
    else url.searchParams.delete('type')
    if (list) url.searchParams.set('view', 'list')
    else url.searchParams.delete('view')
    history.replaceState(null, '', url)
    display(category, list)
  }
}

const gallery = document.querySelector('#gallery')
if (gallery) {
  const slides = [...document.querySelectorAll('.slide')]
  const image = gallery.querySelector('img')
  const [prev, next] = gallery.querySelectorAll('div button')
  let current = 0
  function show(index) {
    current = (index + slides.length) % slides.length
    const link = slides[current]
    image.src = link.href
    image.alt = link.querySelector('img').alt
    gallery.querySelector('p').textContent = `0${current + 1} / 0${slides.length}   ${image.alt}`
  }
  slides.forEach((link, index) => {
    link.setAttribute('aria-haspopup', 'dialog')
    link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      link.focus({ preventScroll: true })
      show(index)
      gallery.showModal()
    }
  })
  prev.onclick = () => show(current - 1)
  next.onclick = () => show(current + 1)
  gallery.onkeydown = event => {
    if (event.key === 'ArrowLeft') prev.click()
    if (event.key === 'ArrowRight') next.click()
  }
  let start
  image.ontouchstart = event => {
    start = event.touches.length === 1 ? event.touches[0] : null
  }
  image.ontouchend = event => {
    if (!start) return
    const end = event.changedTouches[0]
    const dx = end.clientX - start.clientX
    if (Math.abs(dx) > Math.max(45, Math.abs(end.clientY - start.clientY))) {
      show(current + (dx > 0 ? -1 : 1))
    }
    start = null
  }
}

const form = document.querySelector('form')
if (form) {
  const status = form.querySelector('[role=status]')
  const fallback = form.querySelector('[readonly]')
  const { person, email, message } = form.elements
  function validate(field) {
    let error = ''
    if (!field.value.trim()) error = 'Заполните поле.'
    else if (field.validity.typeMismatch) error = 'Введите адрес электронной почты.'
    field.setCustomValidity(error)
  }
  form.addEventListener('invalid', event => validate(event.target), true)
  form.oninput = event => {
    validate(event.target)
    status.textContent = ''
    fallback.parentElement.hidden = true
  }
  form.onsubmit = async event => {
    event.preventDefault()
    const draft = [person.value, email.value, '', message.value].map(v => v.trim()).join('\n')
    fallback.parentElement.hidden = true
    if (event.submitter?.value === 'copy') {
      try {
        await navigator.clipboard.writeText(draft)
        status.textContent = 'Черновик скопирован. Письмо не отправлено.'
      } catch {
        status.textContent = 'Нет доступа к буферу обмена.'
        fallback.value = draft
        fallback.parentElement.hidden = false
        fallback.select()
      }
    } else {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([draft], { type: 'text/plain;charset=utf-8' }))
      link.download = 'monolith.txt'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
      status.textContent = 'Запрошено скачивание черновика. Письмо не отправлено.'
    }
  }
  form.hidden = false
}
