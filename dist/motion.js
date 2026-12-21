// Schedule animation only while its section is in view.
function frameLoop(element, render) {
  let visible = false
  let frame = 0
  let previous = 0
  function tick(now) {
    frame = 0
    const dt = Math.min(.05, (now - previous) / 1000)
    previous = now
    if (visible && render(dt)) invalidate()
  }
  function invalidate() {
    if (visible && !frame) frame = requestAnimationFrame(tick)
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    invalidate()
  }).observe(element)
  reduced.addEventListener('change', invalidate)
  new ResizeObserver(invalidate).observe(element)
  return invalidate
}

function setupCover() {
  const title = $('#home h1')
  title.setAttribute('aria-label',nameText)
  const first = make('span','given',profile.firstName)
  const last = make('em','surname',profile.lastName)
  title.append(first,' ',last)
  const stack = $('.stack')
  const stamp = $('.stamp')
  for (let i=0; i<6; i++) {
    const spoke = make('i')
    spoke.style.rotate = i*30+'deg'
    stamp.append(spoke)
  }
  if (animate() && scrollY < 30 && (!location.hash || location.hash === '#home')) {
    gsap.from('.eyebrow,.given,.surname,.actions',{
      y:26,opacity:0,stagger:.08,duration:.74,ease:'power3.out',clearProps:'transform,opacity'
    })
    gsap.from('.folio',{x:30,opacity:0,rotation:5,duration:1,ease:'power3.out',clearProps:'transform,opacity'})
  }
  stack.onpointermove = event => {
    if (!finePointer.matches || !animate()) return
    const bounds = stack.getBoundingClientRect()
    const x = (event.clientX-bounds.left)/bounds.width-.5
    const y = (event.clientY-bounds.top)/bounds.height-.5
    gsap.to(stack,{rotationY:x*19,rotationX:-y*16,duration:.55,overwrite:true})
    gsap.to(stamp,{rotation:x*75,duration:.55,overwrite:true})
  }
  stack.onpointerleave = () => {
    if (!animate()) return
    gsap.to(stack,{rotationX:0,rotationY:0,duration:1.1,ease:'elastic.out(1,.6)',overwrite:true})
    gsap.to(stamp,{rotation:0,duration:.8,overwrite:true})
  }
}
setupCover()

function setupDiary() {
  const items = profile.diary
  let selected = 0
  const carousel = $('.carousel')
  const viewer = $('#photo-viewer')
  const slides = items.map((item,index) => {
    const slide = make('button','slide')
    const image = photo(item.image, item.alt)
    image.loading = 'lazy'
    image.draggable = false
    if (item.image.includes('ridge') || item.image.includes('coast')) image.style.objectPosition = '73% center'
    slide.append(image)
    slide.onclick = () => {
      if (suppressClick) return
      if (index !== selected) return select(index)
      displayPhoto()
      viewer.showModal()
    }
    carousel.append(slide)
    return slide
  })
  function displayPhoto() {
    const item = items[selected]
    $('#photo-viewer img').src = item.image
    $('#photo-viewer img').alt = item.alt
    $('#photo-caption').textContent = item.title
  }
  function arrange(offset=0) {
    const count = slides.length
    const half = Math.floor(count/2)
    const width = slides[0].offsetWidth
    slides.forEach((slide,i) => {
      const distance = (i-selected+count+half)%count-half+offset
      const abs = Math.abs(distance)
      const translation = distance * width * .95
      const turn = Math.sign(distance) * Math.min(abs,1.6) * -28
      slide.style.transform = 'translate3d('+translation+'px,0,'+(-abs*width*.43)+'px) rotateY('+turn+'deg)'
      slide.style.opacity = Math.max(0,Math.min(1,2.6-abs))
      slide.style.filter = 'brightness('+Math.max(.5,1-abs*.18)+')'
      slide.style.zIndex = 10-Math.round(abs*2)
      slide.tabIndex = i === selected ? 0 : -1
      slide.setAttribute('aria-current',String(i === selected))
      slide.setAttribute('aria-label',(i === selected ? 'Enlarge ' : 'Select ')+items[i].title)
    })
  }
  function select(index) {
    selected = (index+items.length)%items.length
    $('#photo-title').textContent = items[selected].title
    $('#photo-theme').textContent = items[selected].theme
    arrange()
    if (viewer.open) displayPhoto()
  }
  let start = null, suppressClick = false
  carousel.onpointerdown = event => {
    if (event.button !== 0) return
    suppressClick = false
    start = event.clientX
  }
  carousel.onpointermove = event => {
    if (start === null) return
    const dx = event.clientX-start
    if (Math.abs(dx)<7 && !suppressClick) return
    suppressClick = true
    carousel.setPointerCapture(event.pointerId)
    carousel.classList.add('dragging')
    arrange(Math.max(-1,Math.min(1,dx/slides[0].offsetWidth)))
  }
  function release(event) {
    if (start === null) return
    const dx = event.clientX-start
    start = null
    carousel.classList.remove('dragging')
    select(event.type === 'pointerup' && Math.abs(dx)>38 ? selected-Math.sign(dx) : selected)
  }
  carousel.onpointerup = carousel.onpointercancel = release
  carousel.onpointerleave = event => {
    if (!carousel.hasPointerCapture(event.pointerId)) release(event)
  }
  for (const el of [viewer,carousel]) el.onkeydown = event => {
    suppressClick = false
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return
    event.preventDefault()
    select(selected+(event.key === 'ArrowRight' ? 1 : -1))
    if (!viewer.open) slides[selected].focus({preventScroll:true})
  }
  $$('.back-photo').forEach(btn => btn.onclick = () => select(selected-1))
  $$('.next-photo').forEach(btn => btn.onclick = () => select(selected+1))
  $('.dismiss').onclick = () => viewer.close()
  viewer.onclose = () => slides[selected].focus({preventScroll:true})
  new ResizeObserver(() => arrange()).observe(carousel)
  select(0)
}
setupDiary()

// Scroll moves the prints at different depths and nudges the laptop through a turn.
function composeScroll() {
  if (!animate()) return
  const progress = el => {
    const bounds = el.getBoundingClientRect()
    return Math.max(-.5,Math.min(.5,(innerHeight-bounds.top)/(innerHeight+bounds.height)-.5))
  }
  const prints = progress($('.prints'))
  const studio = progress($('.studio'))
  const diary = progress($('.carousel'))
  $('.portrait').style.transform = 'translateY('+prints*12+'%) rotateY('+prints*18+'deg)'
  $('.landscape').style.transform = 'translateY('+(-prints*36)+'%) rotate('+(6+prints*26)+'deg)'
  $('.computer').style.rotate = 'y '+studio*54+'deg'
  $('.carousel').style.rotate = diary*5+'deg'
  $('#contact h2').style.translate = '0 '+(-progress($('#contact'))*48)+'px'
}
addEventListener('scroll',composeScroll,{passive:true})
composeScroll()

// Load the 3D engine as the visitor approaches the lab.
const preloadLab = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return
  preloadLab.disconnect()
  const engine = document.createElement('script')
  engine.src = 'assets/three.min.js'
  engine.onload = () => {
    const script = document.createElement('script')
    script.src = 'lab.js'
    document.head.append(script)
  }
  document.head.append(engine)
}, {rootMargin:'900px'})
preloadLab.observe($('#lab'))
