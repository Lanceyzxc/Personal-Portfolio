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
  const home = $('#home')
  const scene = $('.scenery')
  const copy = $('.hero-copy')
  const title = $('h1.fullname')
  const lens = $('.loupe')
  const magnified = $('.loupe img')
  const enlarge = 1.32
  const words = nameText.trim().split(/\s+/)
  title.setAttribute('aria-label',nameText)
  title.replaceChildren()
  for (const word of words) {
    if (title.children.length) title.append(' ')
    const group = make('span','word')
    group.setAttribute('aria-hidden','true')
    for (const char of word) group.append(make('span','letter',char))
    title.append(group)
  }
  const letters = $$('.letter')
  if (animate() && scrollY < 30 && (!location.hash || location.hash === '#home')) {
    gsap.from(letters, {
      opacity:0, yPercent:56, rotationX:-68, transformOrigin:'50% 90%',
      stagger:.043, duration:.82, ease:'power3.out', clearProps:'transform,opacity'
    })
    gsap.from('.hero-label,.view-work,.utilities',{
      opacity:0, y:16, duration:.68, delay:.38, stagger:.1, ease:'power2.out',clearProps:'transform,opacity'
    })
  }
  function waveTitle(event) {
    if (!animate() || gsap.isTweening(letters)) return
    const bounds = title.getBoundingClientRect()
    const from = event.clientX < bounds.left + bounds.width/2 ? 'start' : 'end'
    gsap.to(letters, {
      yPercent:-11, rotationX:25, rotationY:-12, color:'#e5d4b8', duration:.27,
      stagger:{each:.042, from, repeat:1, yoyo:true}, ease:'sine.inOut',
      onComplete:() => gsap.set(letters,{clearProps:'color,transform'})
    })
  }
  title.addEventListener('pointerenter',waveTitle)

  const pointer = {x:0,y:0}
  const camera = {x:0,y:0}
  let time = 0
  let lensX = 0, lensY = 0
  let tracking = false
  let width, height, radius
  function measure() {
    width = home.clientWidth
    height = home.clientHeight
    radius = lens.offsetWidth/2
    magnified.style.width = width + 'px'
    magnified.style.height = height + 'px'
  }
  new ResizeObserver(measure).observe(home)
  measure()
  function hideLens() {
    tracking = false
    lens.classList.remove('visible')
  }
  function reset() {
    hideLens()
    pointer.x = pointer.y = 0
  }
  home.addEventListener('pointermove',event => {
    if (event.pointerType === 'touch' || !finePointer.matches || reduced.matches) return
    const rect = home.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    pointer.x = x / width - .5
    pointer.y = y / height - .5
    if (!radius || x < width*.51 || y < 90 || y > height-90 || event.target.closest('.hero-copy,.utilities')) {
      hideLens()
      return
    }
    if (!tracking) {
      lensX = x
      lensY = y
    }
    tracking = true
    lens.classList.add('visible')
  })
  home.addEventListener('pointerleave',reset)
  window.addEventListener('blur',reset)
  window.addEventListener('scroll',reset,{passive:true})
  finePointer.addEventListener('change',reset)
  frameLoop(home,dt => {
    if (reduced.matches) {
      reset()
      scene.style.transform = copy.style.transform = ''
      return false
    }
    time += dt
    const ease = 1-Math.exp(-dt*5)
    camera.x += (pointer.x-camera.x)*ease
    camera.y += (pointer.y-camera.y)*ease
    const zoom = 1.045 + .015*Math.sin(time*.43)
    const dx = -camera.x * Math.min(width*.026,34)
    const dy = -camera.y * Math.min(height*.025,22)
    scene.style.transform = 'translate3d('+dx+'px,'+dy+'px,0) scale('+zoom+')'
    copy.style.transform = 'perspective(1000px) translate3d('+camera.x*18+'px,'+camera.y*12+'px,0) rotateX('+(-camera.y*5)+'deg) rotateY('+camera.x*8+'deg)'
    if (tracking) {
      const follow = 1-Math.exp(-dt*17)
      lensX += ((pointer.x+.5)*width-lensX)*follow
      lensY += ((pointer.y+.5)*height-lensY)*follow
      lens.style.translate = (lensX-radius)+'px '+(lensY-radius)+'px'
      // Match the full-size image box so the focus point stays aligned at every crop.
      const left = radius + (width/2 + dx - lensX)*enlarge - width/2
      const top = radius + (height/2 + dy - lensY)*enlarge - height/2
      magnified.style.transform = 'translate3d('+left+'px,'+top+'px,0) scale('+zoom*enlarge+')'
    }
    return true
  })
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
