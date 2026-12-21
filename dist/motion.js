// The hero and the lab render only while visible.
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

function paintSky() {
  const canvas = $('#orbits')
  const context = canvas.getContext('2d')
  const dust = Array.from({length:85}, () => ({
    x:Math.random(), y:Math.random(), phase:Math.random()*Math.PI*2, size:.45+Math.random()*1.1
  }))
  let t = 0
  let targetX = 0, targetY = 0, x = 0, y = 0
  $('#home').addEventListener('pointermove', event => {
    if (!finePointer.matches) return
    targetX = event.clientX/innerWidth - .5
    targetY = event.clientY/innerHeight - .5
  })
  function glint(px,py,size) {
    context.save()
    context.translate(px,py)
    context.beginPath()
    context.moveTo(0,-size)
    for (let i=0; i<4; i++) {
      context.quadraticCurveTo(0,0,size*.72,0)
      context.rotate(Math.PI/2)
    }
    context.fillStyle = '#f5ffc4'
    context.shadowColor = '#d4ff55'
    context.shadowBlur = 12
    context.fill()
    context.restore()
  }
  function planet(px,py,radius) {
    const silver = context.createLinearGradient(px,py-radius,px+radius*.25,py+radius)
    for (const [at,tint] of [[0,'#363638'],[.19,'#fff'],[.41,'#959595'],[.46,'#121212'],[.65,'#252525'],[.88,'#c6ec71'],[1,'#171717']]) {
      silver.addColorStop(at,tint)
    }
    context.fillStyle = silver
    context.beginPath()
    context.arc(px,py,radius,0,Math.PI*2)
    context.fill()
  }
  frameLoop(canvas, dt => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    const dpr = Math.min(1.75,devicePixelRatio)
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
      canvas.width = Math.round(w*dpr)
      canvas.height = Math.round(h*dpr)
    }
    context.setTransform(dpr,0,0,dpr,0,0)
    context.clearRect(0,0,w,h)
    if (!reduced.matches) {
      t += dt
      x += (targetX-x)*.045
      y += (targetY-y)*.045
    }
    for (const star of dust) {
      context.globalAlpha = .3+.25*Math.sin(star.phase+t*.85)
      context.fillStyle = star.size > 1.38 ? '#e4ff89' : '#fff'
      context.fillRect(star.x*w+x*star.size*19,(star.y*h-t*star.size*4%h+h)%h,star.size,star.size)
    }
    context.globalAlpha = 1
    const compact = w <= 650
    const radius = compact ? Math.min(w*.51,h*.256) : Math.min(w*.28,h*.51)
    const cx = w*(compact ? .565 : .763)+x*20
    const cy = h*(compact ? .385 : .512)+y*16
    context.save()
    context.translate(cx,cy)
    context.rotate((compact ? -.19 : -.36)+Math.sin(t*.4)*.035+y*.13)
    // Fade the back arc behind the silhouette to keep the portrait legible.
    const fade = context.createLinearGradient(-radius,0,radius,0)
    fade.addColorStop(0,'#dbff76e8')
    fade.addColorStop(.2,'#dbff7600')
    fade.addColorStop(.84,'#dbff7600')
    fade.addColorStop(1,'#dbff76d9')
    const depth = radius*(.30+.045*Math.sin(t*.46))
    context.lineWidth = 1
    context.strokeStyle = fade
    context.beginPath()
    context.ellipse(0,0,radius,depth,0,Math.PI,Math.PI*2)
    context.stroke()
    context.strokeStyle = '#dbff76dc'
    context.beginPath()
    context.ellipse(0,0,radius,depth,0,0,Math.PI)
    context.stroke()
    const phase = (t*.34+2.28)%(2*Math.PI)
    if (phase < Math.PI || Math.abs(Math.cos(phase)) > .84) {
      glint(radius*Math.cos(phase),depth*Math.sin(phase),radius*.061)
    }
    const theta = (compact ? 2.62 : 2.87)+.17*Math.sin(t*.57)
    planet(radius*Math.cos(theta),depth*Math.sin(theta),radius*.043)
    context.restore()
    glint(w*(compact ? .21 : .53)+x*28,h*.215+y*26,9+Math.sin(t*2)*3)
    return !reduced.matches
  })
}
paintSky()

const strip = $('.ribbon div')
for (let i=0; i<6; i++) {
  const phrase = make('span','','Web development')
  phrase.append(make('em','','Information systems'))
  strip.append(phrase)
}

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
