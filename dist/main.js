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
$('.first').textContent = profile.firstName
$('.last').textContent = profile.lastName
$('.portrait').src = profile.frames[0][0]
$('.landscape').src = profile.frames.at(-1)[0]
if (profile.resume) {
  $('#resume').href = profile.resume
  $('#resume').textContent = 'Download résumé'
  $('#resume').download = ''
}
for (const mark of $$('.mark')) {
  for (let i = 0; i < 9; i++) {
    const spoke = make('i')
    spoke.style.setProperty('--a', i * 20 + 'deg')
    mark.append(spoke)
  }
}
const menu = $('.menu')
function setMenu(open) {
  document.body.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  $('nav').inert = !open && matchMedia('(max-width:850px)').matches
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
matchMedia('(max-width:850px)').onchange = () => setMenu(false)
setMenu(false)
const sections = $$('main > section')
const navLinks = $$('header a:not(.brand)')
function updateScroll() {
  $('header').classList.toggle('scrolled', scrollY > 50)
  const current = sections.filter(el => el.getBoundingClientRect().top <= innerHeight * .4).at(-1)
  for (const link of navLinks) {
    if (link.hash === '#' + current?.id) link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  }
  if (animate() && scrollY < innerHeight * 1.2) {
    $('.scenery').style.translate = '0 ' + scrollY * .18 + 'px'
  }
}
addEventListener('scroll', updateScroll, {passive:true})
updateScroll()

// The three exposures share a camera position during each crossfade.
let currentFrame = 0
const shots = []
const thumbs = []
function showFrame(index) {
  const previous = shots[currentFrame]
  currentFrame = index
  const selected = shots[index]
  if (animate() && previous !== selected) {
    gsap.killTweensOf(shots)
    gsap.set(shots, {opacity:0,scale:1})
    gsap.set(previous,{opacity:1})
    gsap.to(previous,{opacity:0,duration:.85})
    gsap.fromTo(selected,{scale:1.13},{opacity:1,scale:1,duration:1.2,ease:'power3.out'})
  } else {
    shots.forEach((shot,i) => shot.style.opacity = i === index ? 1 : 0)
  }
  thumbs.forEach((el,i) => el.setAttribute('aria-pressed',String(index === i)))
  const number = value => String(value).padStart(2,'0')
  $('#count').replaceChildren(number(index+1), make('span','', '/  ' + number(shots.length)))
}
profile.frames.forEach(([src, alt], index) => {
  const shot = photo(src)
  if (!index) shot.fetchPriority = 'high'
  $('.scenery').append(shot)
  shots.push(shot)
  const thumb = make('button')
  thumb.setAttribute('aria-label',alt)
  thumb.append(photo(src))
  thumb.onclick = () => showFrame(index)
  $('.film').append(thumb)
  thumbs.push(thumb)
})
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

// Generate a quiet, slowly beating chord with a filtered ocean texture.
let audio, master
function buildAudio() {
  audio = new AudioContext()
  master = audio.createGain()
  master.gain.value = 0
  master.connect(audio.destination)
  for (const hz of [110,164.81,220.3,277.18,329.36]) {
    const oscillator = audio.createOscillator()
    oscillator.frequency.value = hz
    const level = audio.createGain()
    level.gain.value = .033
    oscillator.connect(level).connect(master)
    oscillator.start()
  }
  const buffer = audio.createBuffer(1,audio.sampleRate * 6,audio.sampleRate)
  const noise = buffer.getChannelData(0)
  for (let i=0; i<noise.length; i++) noise[i] = Math.random() * 2 - 1
  const source = audio.createBufferSource()
  source.buffer = buffer
  source.loop = true
  const filter = audio.createBiquadFilter()
  filter.frequency.value = 480
  const volume = audio.createGain()
  volume.gain.value = .28
  const tide = audio.createOscillator()
  tide.frequency.value = .104
  const depth = audio.createGain()
  depth.gain.value = .17
  tide.connect(depth).connect(volume.gain)
  source.connect(filter).connect(volume).connect(master)
  tide.start()
  source.start()
}
let sleepAudio
$('#sound').onclick = async () => {
  if (!audio) buildAudio()
  clearTimeout(sleepAudio)
  await audio.resume()
  const enabled = $('#sound').getAttribute('aria-pressed') !== 'true'
  master.gain.setTargetAtTime(enabled ? 1 : 0, audio.currentTime, .16)
  if (!enabled) sleepAudio = setTimeout(() => audio.suspend(), 1000)
  $('#sound').setAttribute('aria-pressed',String(enabled))
  $('#sound span:last-child').textContent = enabled ? 'Sound on' : 'Sound off'
}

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
  const progress = {value:0}
  const intro = gsap.timeline()
  intro.to(progress,{value:100,duration:.53,onUpdate:() => $('#percent').textContent = Math.round(progress.value) + '%'})
    .to('.loader',{clipPath:'inset(0% 0% 100% 0%)',duration:.62,ease:'power4.inOut'})
    .set('.loader',{display:'none'})
  if (scrollY < 30 && !location.hash) {
    intro.from('.scenery',{scale:1.085,duration:1.75,ease:'power3.out'},.45)
      .from('.hero-label, h1 span, h1 em, .actions',{opacity:0,y:45,stagger:.09,duration:.82,ease:'power3.out'},.69)
      .from('.utilities',{opacity:0,duration:.8},1)
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      observer.unobserve(entry.target)
      if (!animate()) continue
      gsap.from(entry.target,{opacity:0,y:32,duration:.85,ease:'power3.out'})
      if (entry.target.matches('.studio')) gsap.from('.display',{rotationX:-78,duration:1.35,ease:'power3.out'})
    }
  },{threshold:.1})
  $$('.reveal,.studio,.prints').forEach(el => observer.observe(el))
  if (finePointer.matches) {
    document.addEventListener('pointermove',event => {
      if (!animate()) return
      const x = event.clientX/innerWidth - .5
      const y = event.clientY/innerHeight - .5
      if (scrollY < innerHeight) gsap.to('.scenery',{x:x*20,y:y*14,duration:.85,overwrite:'auto'})
      const rect = $('.studio').getBoundingClientRect()
      if (rect.top < innerHeight && rect.bottom > 0) {
        gsap.to('.computer',{rotationY:-38+x*56,rotationX:-13-y*14,duration:.85,overwrite:'auto'})
      }
    })
    for (const button of $$('.pill')) {
      button.onpointermove = event => {
        if (!animate()) return
        const rect = button.getBoundingClientRect()
        gsap.to(button,{x:(event.clientX-rect.left-rect.width/2)*.1,y:(event.clientY-rect.top-rect.height/2)*.17,duration:.36,overwrite:true})
      }
      button.onpointerleave = () => gsap.to(button,{x:0,y:0,duration:.55,ease:'elastic.out(1,.55)',overwrite:true})
    }
  }
} else $('.loader').remove()
