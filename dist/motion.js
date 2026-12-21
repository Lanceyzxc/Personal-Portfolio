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
  const stroke = title.querySelector('.signature-stroke')
  title.replaceChildren()
  for (const name of [profile.firstName, profile.lastName].filter(Boolean)) {
    const word = make('span','name-word')
    for (const char of name) word.append(make('span','name-letter',char === ' ' ? '\u00a0' : char))
    if (title.childElementCount) title.append(' ')
    title.append(word)
  }
  title.lastElementChild.append(stroke)
  const copy = $('.hero-copy')
  function fitTitle() {
    title.style.removeProperty('font-size')
    const available = copy.clientWidth * .985
    if (title.offsetWidth > available) {
      title.style.fontSize = parseFloat(getComputedStyle(title).fontSize) * available / title.offsetWidth + 'px'
    }
  }
  fitTitle()
  document.fonts.ready.then(fitTitle)
  addEventListener('resize',fitTitle)

  const scene = $('.scenery')
  const strokeStart = {clipPath:'inset(0% 100% 0% 0%)'}
  const strokeEnd = {clipPath:'inset(0% 0% 0% 0%)',duration:.85,ease:'power2.inOut',clearProps:'clipPath'}
  if (animate() && scrollY < 30 && (!location.hash || location.hash === '#home')) {
    gsap.timeline({defaults:{ease:'power3.out'}})
      .from('.eyebrow',{y:10,opacity:0,duration:.65,clearProps:'transform,opacity'})
      .from(title.querySelectorAll('.name-letter'),{
        yPercent:34,rotationX:-50,rotationZ:5,opacity:0,
        stagger:{amount:.44},duration:.95,clearProps:'transform,opacity'
      },.06)
      .fromTo(stroke,strokeStart,strokeEnd,.67)
      .from('.actions,.caption-row',{
        y:14,opacity:0,duration:.75,stagger:.1,clearProps:'transform,opacity'
      },.46)
  }
  title.onpointerenter = event => {
    if (!finePointer.matches || !animate() || event.pointerType === 'touch' || gsap.isTweening(stroke)) return
    gsap.fromTo(stroke,strokeStart,strokeEnd)
  }
  title.onpointermove = event => {
    if (!finePointer.matches || !animate() || event.pointerType === 'touch') return
    const box = title.getBoundingClientRect()
    const x = (event.clientX-box.left)/box.width-.5
    const y = (event.clientY-box.top)/box.height-.5
    gsap.to(title,{
      rotationY:x*7,rotationX:-y*7,transformPerspective:1100,
      duration:.55,ease:'power2.out',overwrite:'auto'
    })
  }
  title.onpointerleave = () => {
    if (!animate()) return
    gsap.to(title,{rotationX:0,rotationY:0,duration:.7,ease:'power3.out',overwrite:'auto',clearProps:'transform'})
  }
  $('#home').onpointermove = event => {
    if (!finePointer.matches || !animate() || event.pointerType === 'touch') return
    const x = event.clientX/innerWidth-.5
    const y = event.clientY/innerHeight-.5
    gsap.to(scene,{xPercent:-x*1.8,yPercent:-y*1.8,duration:.9,overwrite:'auto'})
  }
  $('#home').onpointerleave = () => {
    if (!animate()) return
    gsap.to(scene,{xPercent:0,yPercent:0,duration:1,overwrite:'auto'})
  }
}
setupCover()

function setupDiary() {
  const items = profile.diary
  let selected = 0
  const carousel = $('.carousel')
  const viewer = $('#photo-viewer')
  let showingCover = false
  $('.scenery').onclick = () => {
    showingCover = true
    displayPhoto()
    viewer.showModal()
  }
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
    const [src, description] = profile.frames[currentFrame]
    const item = showingCover ? {image:src,alt:description,title:description} : items[selected]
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
  function advance(step) {
    if (showingCover) {
      showFrame((currentFrame+step+shots.length)%shots.length)
      displayPhoto()
    } else select(selected+step)
  }
  for (const el of [viewer,carousel]) el.onkeydown = event => {
    suppressClick = false
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return
    event.preventDefault()
    advance(event.key === 'ArrowRight' ? 1 : -1)
    if (!viewer.open) slides[selected].focus({preventScroll:true})
  }
  $$('.back-photo').forEach(btn => btn.onclick = () => advance(-1))
  $$('.next-photo').forEach(btn => btn.onclick = () => advance(1))
  $('.dismiss').onclick = () => viewer.close()
  viewer.onclose = () => {
    const active = showingCover ? $('.scenery') : slides[selected]
    showingCover = false
    active.focus({preventScroll:true})
  }
  new ResizeObserver(() => arrange()).observe(carousel)
  select(0)
}
setupDiary()

// Keep native scrolling. Only the images ease toward their scroll positions.
function setupScrollMotion() {
  if (!window.gsap || !window.ScrollTrigger) return
  gsap.registerPlugin(ScrollTrigger)
  const media = gsap.matchMedia()
  media.add('(prefers-reduced-motion: no-preference)', () => {
    function zoom(targets, trigger, amount, start='top bottom', end='bottom top') {
      gsap.fromTo(targets,{'--photo-zoom':1},{
        '--photo-zoom':() => 1 + (innerWidth <= 700 ? amount*.75 : amount),
        ease:'none',
        scrollTrigger:{trigger,start,end,scrub:.42,invalidateOnRefresh:true}
      })
    }

    zoom('.scenery','#home',.08,'top top','bottom 15%')
    gsap.fromTo('.scenery',{'--drift':'0%',opacity:1},{
      '--drift':'10%',opacity:.5,ease:'power1.in',
      scrollTrigger:{trigger:'#home',start:'top top',end:'bottom top',scrub:true}
    })

    for (const section of $$('.section')) {
      gsap.fromTo(section,{opacity:.48},{
        opacity:1,ease:'power1.out',
        scrollTrigger:{trigger:section,start:'top bottom',end:'top 75%',scrub:.26}
      })
    }
    for (const art of $$('.art')) {
      zoom(art.querySelector('img'),art,.07)
    }
    zoom('.slide img','.carousel',.06)
    zoom('#contact','#contact',.055,'top bottom','bottom bottom')

    // Move the two prints slightly apart as they pass through the viewport.
    const prints = gsap.timeline({
      scrollTrigger:{trigger:'.prints',start:'top bottom',end:'bottom top',scrub:.45},
      defaults:{ease:'none'}
    })
    prints.fromTo('.portrait',{yPercent:-2,scale:1},{yPercent:2,scale:1.055},0)
    prints.fromTo('.landscape',{yPercent:6,scale:1},{yPercent:-6,scale:1.04},0)
    gsap.fromTo('.computer',{'--turn':'-12deg'},{
      '--turn':'12deg',ease:'none',
      scrollTrigger:{trigger:'.studio',start:'top bottom',end:'bottom top',scrub:.5}
    })

    // Switching gallery layouts and expanding the timeline change section positions.
    const refresh = gsap.delayedCall(.12,() => ScrollTrigger.refresh()).pause()
    const resize = new ResizeObserver(() => refresh.restart(true))
    resize.observe($('#projects'))
    resize.observe($('.timeline'))
    return () => resize.disconnect()
  })
}
setupScrollMotion()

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
