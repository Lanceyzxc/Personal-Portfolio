(() => {
  const canvas = $('#sculpture')
  const names = [
    'A chrome loop folds over itself in a trefoil knot.',
    'A silver sphere opens into a rippling, six-petal bloom.',
    'Three rings turn on separate axes around a shared center.'
  ]
  const knot = new THREE.TorusKnotGeometry(.83,.29,260,52,2,3)
  const bloom = new THREE.SphereGeometry(1,144,96)
  const position = bloom.attributes.position
  const point = new THREE.Vector3()
  for (let i=0; i<position.count; i++) {
    point.fromBufferAttribute(position,i)
    const longitude = Math.atan2(point.z,point.x)
    const petals = Math.cos(6*longitude+1.8*point.y) * (1-point.y*point.y)
    const r = 1.06 + .36*petals + .09*Math.cos(13*point.y)
    position.setXYZ(i,point.x*r,point.y*r*.95,point.z*r)
  }
  bloom.computeVertexNormals()
  const rings = [1.34,1,.66].map(radius => new THREE.TorusGeometry(radius,.115,32,140))
  const sculptures = [[knot],[bloom],rings]
  let selected = 0
  let time = 0
  let paused = reduced.matches
  let yaw = .24, pitch = .32, inertia = 0, drag = null
  let reveal = reduced.matches ? 1 : 0
  const spin = $('#spin')
  const options = $$('.forms button')

  // Reflections from a virtual studio with strip lights and a silver horizon.
  function createStudio(gl) {
    const renderer = new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(39,1,.01,30)
    camera.position.z = 5.4
    const material = new THREE.ShaderMaterial({
      vertexShader:`
        varying vec3 surface;
        varying vec3 direction;
        void main() {
          vec4 p = modelViewMatrix * vec4(position,1.);
          surface = normalMatrix * normal;
          direction = p.xyz;
          gl_Position = projectionMatrix * p;
        }
      `,
      fragmentShader:`
        varying vec3 surface;
        varying vec3 direction;
        float strip(float d, float width, float blur) {
          return 1. - smoothstep(width, width+blur, abs(d));
        }
        void main() {
          vec3 n = normalize(surface);
          vec3 view = normalize(direction);
          vec3 r = reflect(view,n);
          float rim = pow(1. - max(dot(-view,n),0.),3.);
          float horizon = r.y + .28*r.x + .11*sin(4.*r.z);
          vec3 silver = vec3(.93,.95,1.);
          vec3 light = vec3(.038,.042,.045);
          light += vec3(.49,.515,.54)*smoothstep(.025,.68,horizon);
          light += vec3(.86,.88,.92)*strip(horizon-.4,.065,.17);
          light += vec3(.2,.23,.24)*strip(horizon+.5,.05,.31);
          light += vec3(.72,.74,.77)*strip(horizon+.64,.01,.06);
          light *= 1. - .9*strip(r.x-.26*r.z+.5,.07,.17)*smoothstep(0.,.65,r.y);
          light += vec3(1.)*strip(r.x+.86,.015,.08)*smoothstep(-.45,.26,r.z);
          light += silver*strip(horizon+.21,.025,.12)*smoothstep(-.55,.84,r.x);
          light += silver*strip(r.x-.82,.03,.12)*smoothstep(-.25,.64,-r.z);
          light += rim*vec3(.78,.81,.84);
          gl_FragColor = vec4(light,1.);
        }
      `
    })
    const meshes = sculptures.map(group => group.map(geometry => {
      const mesh = new THREE.Mesh(geometry,material)
      scene.add(mesh)
      return mesh
    }))
    return (size,rotations,scale) => {
      if (canvas.width !== size) renderer.setSize(size,size,false)
      meshes.forEach((group,index) => group.forEach((mesh,i) => {
        mesh.visible = selected === index
        if (!mesh.visible) return
        mesh.rotation.copy(rotations[i])
        mesh.scale.setScalar(scale)
      }))
      renderer.render(scene,camera)
    }
  }

  // The same vertices and normals become a luminous point sculpture on Canvas 2D.
  function createPointCloud() {
    const ctx = canvas.getContext('2d')
    const matrix = new THREE.Matrix4()
    const normal = new THREE.Vector3()
    const palette = Array.from({length:40},(_,i) => {
      const v = Math.round(55+i*5)
      return 'rgb('+v+','+v+','+v+')'
    })
    return (size,rotations,scale) => {
      if (canvas.width !== size) canvas.width = canvas.height = size
      ctx.clearRect(0,0,size,size)
      sculptures[selected].forEach((geometry,index) => {
        matrix.makeRotationFromEuler(rotations[index])
        const {position,normal:normals} = geometry.attributes
        for (let i=0; i<position.count; i++) {
          point.fromBufferAttribute(position,i).applyMatrix4(matrix).multiplyScalar(scale)
          normal.fromBufferAttribute(normals,i).applyMatrix4(matrix)
          const f = size*1.41/(5.4-point.z)
          const light = Math.min(39,Math.floor(39*Math.abs(normal.x*.42+normal.y*.7+normal.z*.5)))
          ctx.fillStyle = normal.y < -.64 && normal.x>.05 ? '#f0f0f0' : palette[light]
          ctx.globalAlpha = Math.min(1,.48+.25*point.z+.12*normal.z)
          const diameter = Math.max(1,size*(.003+.0014*point.z))
          ctx.fillRect(size*.5+point.x*f,size*.5-point.y*f,diameter,diameter)
        }
      })
    }
  }
  const gl = canvas.getContext('webgl2',{antialias:true,alpha:true})
  const draw = gl ? createStudio(gl) : createPointCloud()
  const invalidate = frameLoop(canvas, dt => {
    if (!paused && !drag) time += dt
    if (!drag && Math.abs(inertia)>.002) {
      yaw += inertia*dt
      inertia *= Math.exp(-dt*4.8)
    }
    reveal = Math.min(1,reveal+dt*1.5)
    const scale = 1-.52*Math.pow(1-reveal,3)
    const rotations = sculptures[selected].map((_,i) => new THREE.Euler(
      pitch + .23*Math.sin(time*.54)+i*.84,
      yaw + time*.29*(i === 1 ? -1 : 1) + i*.7 + (1-scale)*2,
      .16*Math.cos(time*.35)+i*.47,'YXZ'
    ))
    const size = Math.min(1152,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio)))
    draw(size,rotations,scale)
    return (!paused && !drag) || Math.abs(inertia)>.002 || reveal<1
  })
  function setPaused(value) {
    paused = value
    spin.textContent = value ? 'Play rotation' : 'Pause rotation'
    if (value) inertia = 0
    invalidate()
  }
  function choose(index) {
    selected = index
    options.forEach((button,i) => button.setAttribute('aria-pressed',String(i===index)))
    $('#study').textContent = names[index]
    pitch = index === 1 ? .86 : .32
    yaw = .24
    time = inertia = 0
    reveal = reduced.matches ? 1 : 0
    invalidate()
  }
  spin.onclick = () => setPaused(!paused)
  reduced.addEventListener('change',() => setPaused(reduced.matches))
  options.forEach((button,i) => button.onclick = () => choose(i))
  canvas.onpointerdown = event => {
    canvas.setPointerCapture(event.pointerId)
    drag = {x:event.clientX,y:event.clientY}
    inertia = 0
  }
  canvas.onpointermove = event => {
    if (!drag) return
    const dx = event.clientX-drag.x
    yaw += dx*.012
    pitch += (event.clientY-drag.y)*.012
    inertia = paused || reduced.matches ? 0 : Math.max(-4,Math.min(4,dx*.18))
    drag = {x:event.clientX,y:event.clientY}
    invalidate()
  }
  canvas.onlostpointercapture = () => {
    drag = null
    invalidate()
  }
  canvas.onkeydown = event => {
    const direction = {ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key]
    if (!direction) return
    event.preventDefault()
    yaw += direction[0]*.21
    pitch += direction[1]*.21
    invalidate()
  }
  canvas.addEventListener('webglcontextrestored',invalidate)
  choose(0)
  setPaused(paused)
})()
