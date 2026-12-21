const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const finePointer = matchMedia('(hover: hover) and (pointer: fine)')
const nameText = profile.firstName + ' ' + profile.lastName
const animate = () => !reduced.matches && window.gsap
function make(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}
function photo(src, alt = '') {
  const image = new Image()
  image.alt = alt
  image.src = src
  return image
}
function addLinks(parent, links) {
  for (const [label, href] of Object.entries(links)) {
    if (!href) continue
    const link = make('a', '', label)
    link.href = href
    parent.append(link)
  }
}
document.title = nameText + ' — ' + profile.role
for (const key of ['role','field','intro','interests']) $('.'+key).textContent = profile[key]
$$('.fullname').forEach(el => el.textContent = nameText)
$('.brand').textContent = profile.firstName.charAt(0) + profile.lastName.charAt(0)
$('.brand').setAttribute('aria-label', nameText + ' home')
$('.portrait').src = profile.frames[0][0]
$('.landscape').src = profile.frames.at(-1)[0]
if (profile.resume) {
  $('#resume').href = profile.resume
  $('#resume').textContent = 'Download résumé'
  $('#resume').download = ''
}
const menu = $('.menu')
function setMenu(open) {
  document.body.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  $('nav').inert = !open
  $('main').inert = $('footer').inert = open
  $('.quick-links').inert = open
  if (open) $('nav a').focus({preventScroll:true})
}
menu.onclick = () => setMenu(!document.body.classList.contains('open'))
$$('header a').forEach(link => link.onclick = () => setMenu(false))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})
setMenu(false)
const sections = $$('main > section')
const navLinks = $$('header a:not(.brand)')
function updateScroll() {
  $('header').classList.toggle('scrolled', scrollY > innerHeight * .22)
  const current = sections.filter(el => el.getBoundingClientRect().top <= innerHeight * .4).at(-1)
  for (const link of navLinks) {
    if (link.hash === '#' + current?.id) link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  }
}

addEventListener('scroll', updateScroll, {passive:true})
addEventListener('resize', updateScroll)
updateScroll()

const scenery = $('.scenery')
const slideshowToggle = $('.slideshow-toggle')
const slideDelay = 6000
const fadeTime = 1400
const shots = []
const thumbs = []
let currentFrame = -1
let slideTimer
let paused = false
let heroVisible = false
scenery.style.setProperty('--zoom-time', (slideDelay + fadeTime) + 'ms')

function scheduleSlide() {
  clearTimeout(slideTimer)
  const playing = shots.length > 1 && heroVisible && !document.hidden &&
    !paused && !reduced.matches && !document.body.classList.contains('open') && !$('dialog[open]')
  scenery.classList.toggle('playing', playing)
  if (playing) {
    slideTimer = setTimeout(() => showFrame((currentFrame + 1) % shots.length, true), slideDelay)
  }
}

function showFrame(index, automatic = false) {
  if (index === currentFrame) return scheduleSlide()
  const previous = currentFrame
  currentFrame = index
  scenery.style.setProperty('--fade-time', (automatic ? fadeTime : 800) + 'ms')
  shots.forEach((shot, i) => {
    // Keep the outgoing zoom running until the photograph is transparent.
    shot.classList.toggle('previous', i === previous)
    shot.classList.toggle('current', i === index)
    thumbs[i].setAttribute('aria-pressed', String(i === index))
  })
  $('.frame-count').textContent = String(index+1).padStart(2,'0') + '   /   ' + String(shots.length).padStart(2,'0')
  scheduleSlide()
}
profile.frames.forEach(([src, alt], index) => {
  const shot = photo(src)
  if (!index) shot.fetchPriority = 'high'
  shot.ontransitionend = event => {
    if (event.propertyName === 'opacity') shot.classList.remove('previous')
  }
  scenery.append(shot)
  shots.push(shot)
  const thumb = make('button')
  thumb.setAttribute('aria-label',alt)
  thumb.append(photo(src))
  thumb.onclick = () => showFrame(index)
  $('.film').append(thumb)
  thumbs.push(thumb)
})
slideshowToggle.hidden = shots.length < 2
slideshowToggle.onclick = () => {
  paused = !paused
  slideshowToggle.classList.toggle('paused', paused)
  slideshowToggle.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow')
  scheduleSlide()
}
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting
  scheduleSlide()
}).observe($('#home'))
const coverObserver = new MutationObserver(scheduleSlide)
coverObserver.observe(document.body, {attributeFilter:['class']})
$$('dialog').forEach(dialog => coverObserver.observe(dialog, {attributeFilter:['open']}))
document.addEventListener('visibilitychange', scheduleSlide)
reduced.addEventListener('change', scheduleSlide)
showFrame(0)
let touchStart
$('#home').addEventListener('touchstart', event => {touchStart = event.touches[0]}, {passive:true})
$('#home').addEventListener('touchend', event => {
  if (!touchStart) return
  const dx = touchStart.clientX - event.changedTouches[0].clientX
  const dy = touchStart.clientY - event.changedTouches[0].clientY
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2*Math.abs(dy)) {
    showFrame((currentFrame + Math.sign(dx) + shots.length) % shots.length)
  }
}, {passive:true})

const gallery = $('#projects')
const modal = $('#project-modal')
const cursor = $('.cursor')
function artwork(parent, project) {
  parent.className = parent.className.split(' ')[0] + ' ' + project.id
  const image = photo(project.image)
  image.loading = 'lazy'
  parent.replaceChildren(image, make('span','cover-name',project.name))
}
function openProject(index) {
  const project = profile.projects[index]
  artwork($('.cover'),project)
  $('#title').textContent = project.name
  $('#details').replaceChildren(make('p','',project.role + ' · ' + project.tools))
  for (const [label,key] of [['Brief','brief'],['Approach','solution'],['Outcome','result']]) {
    $('#details').append(make('h3','',label),make('p','',project[key]))
  }
  $('.case-links').replaceChildren()
  addLinks($('.case-links'),{'Live demo':project.demo,GitHub:project.github})
  $('#another').onclick = () => { location.hash = 'project/' + profile.projects[(index+1)%profile.projects.length].id }
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  $('.close').focus({preventScroll:true})
  cursor.classList.remove('on')
  if (animate()) gsap.fromTo('.case-body',{opacity:0,y:24},{opacity:1,y:0,duration:.5})
}
function route() {
  const index = profile.projects.findIndex(item => location.hash === '#project/' + item.id)
  if (index >= 0) {
    if (!modal.open && scrollY < 30) $('#work').scrollIntoView({behavior:'instant'})
    openProject(index)
  } else if (modal.open) modal.close()
}
function closeProject() {
  history.replaceState(null,'','#work')
  modal.close()
}
modal.oncancel = event => { event.preventDefault(); closeProject() }
modal.onclick = event => { if (event.target === modal) closeProject() }
$('.close').onclick = closeProject
addEventListener('hashchange', route)
profile.projects.forEach(project => {
  const card = make('a','project')
  card.href = '#project/' + project.id
  card.setAttribute('aria-label','View ' + project.name + ' case study')
  const art = make('div','art')
  artwork(art,project)
  const caption = make('div','caption')
  caption.append(make('strong','',project.name),make('small','',project.type))
  card.append(art,caption)
  gallery.append(card)
  card.onpointermove = event => {
    if (!finePointer.matches || !animate()) return
    cursor.classList.add('on')
    cursor.style.left = event.clientX + 'px'
    cursor.style.top = event.clientY + 'px'
    const rect = card.getBoundingClientRect()
    art.style.setProperty('--rx', (0.5-(event.clientY-rect.top)/rect.height)*6+'deg')
    art.style.setProperty('--ry', ((event.clientX-rect.left)/rect.width-.5)*8+'deg')
  }
  card.onpointerleave = () => {
    cursor.classList.remove('on')
    art.removeAttribute('style')
  }
})
function updatePager() {
  const width = gallery.clientWidth
  const end = gallery.scrollWidth - width
  $('#prev').disabled = gallery.scrollLeft < 2
  $('#next').disabled = gallery.scrollLeft >= end - 2
  $('.track i').style.width = 100 * width/gallery.scrollWidth + '%'
  $('.track i').style.transform = 'translateX('+100*gallery.scrollLeft/width+'%)'
}
function moveGallery(direction) {
  const step = $('.project').offsetWidth + parseFloat(getComputedStyle(gallery).columnGap)
  gallery.scrollBy({left:direction * step,behavior:reduced.matches?'instant':'smooth'})
}
$('#prev').onclick = () => moveGallery(-1)
$('#next').onclick = () => moveGallery(1)
gallery.onscroll = updatePager
new ResizeObserver(updatePager).observe(gallery)
for (const button of $$('.switch button')) {
  button.onclick = () => {
    gallery.classList.toggle('rows',button.id === 'list')
    $$('.switch button').forEach(el => el.setAttribute('aria-pressed',String(el === button)))
    if (animate()) gsap.fromTo('.project',{opacity:.2,y:12},{opacity:1,y:0,stagger:.06,duration:.4})
    updatePager()
  }
}
route()

for (const [title,items] of profile.skills) {
  const row = make('div','reveal')
  row.append(make('strong','',title),make('p','',items))
  $('#tools').append(row)
}
for (let i=0;i<84;i++) $('.keys').append(make('i'))
let preview = 0
artwork($('.screen'), profile.projects[preview])
$('#cycle').onclick = () => {
  preview = (preview+1) % profile.projects.length
  artwork($('.screen'), profile.projects[preview])
  if (animate()) gsap.fromTo('.screen',{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:.65})
}
for (const [stage,heading,description] of profile.journey) {
  const item = make('details','reveal')
  const summary = make('summary')
  summary.append(make('small','',stage),heading)
  item.append(summary,make('p','',description))
  $('.timeline').append(item)
}
$('details').open = true
if (profile.email) addLinks($('.social'),{[profile.email]:'mailto:'+profile.email})
addLinks($('.social'),profile.links)
const form = $('form')
if (!profile.email) {
  $('form button').textContent = 'Save draft'
  $('#status').textContent = 'Preview mode. Save a draft to your device.'
}
form.onsubmit = event => {
  event.preventDefault()
  const {sender,email,message} = Object.fromEntries(new FormData(form))
  const body = message.trim() + '\n\n' + sender.trim() + '\n' + email
  if (profile.email) {
    const subject = 'Portfolio inquiry from ' + sender
    location.href = 'mailto:' + profile.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)
    $('#status').textContent = 'Send the draft in your email app, or contact ' + profile.email + '.'
  } else {
    const download = make('a')
    download.href = URL.createObjectURL(new Blob([body],{type:'text/plain'}))
    download.download = 'message-draft.txt'
    download.click()
    setTimeout(() => URL.revokeObjectURL(download.href),3000)
    $('#status').textContent = 'Draft prepared for download. Add a recipient in profile.js to enable email.'
  }
}

if (animate()) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      observer.unobserve(entry.target)
      if (!animate()) continue
      gsap.fromTo(entry.target,{opacity:.25,y:15},{opacity:1,y:0,duration:.65,ease:'power2.out',clearProps:'opacity,transform'})
      if (entry.target.matches('.studio')) gsap.from('.display',{rotationX:-50,duration:1.1,ease:'power3.out'})
    }
  },{threshold:.1})
  $$('.reveal,.studio,.prints').forEach(el => observer.observe(el))
  if (finePointer.matches) {
    document.addEventListener('pointermove',event => {
      if (!animate()) return
      const x = event.clientX/innerWidth - .5
      const y = event.clientY/innerHeight - .5
      const rect = $('.studio').getBoundingClientRect()
      if (rect.top < innerHeight && rect.bottom > 0) {
        gsap.to('.computer',{rotationY:-38+x*56,rotationX:-13-y*14,duration:.85,overwrite:'auto'})
      }
    })
    for (const button of $$('.pill,.view-work')) {
      button.onpointermove = event => {
        if (!animate()) return
        const rect = button.getBoundingClientRect()
        gsap.to(button,{x:(event.clientX-rect.left-rect.width/2)*.1,y:(event.clientY-rect.top-rect.height/2)*.17,duration:.36,overwrite:true})
      }
      button.onpointerleave = () => gsap.to(button,{x:0,y:0,duration:.55,ease:'elastic.out(1,.55)',overwrite:true})
    }
  }
}
