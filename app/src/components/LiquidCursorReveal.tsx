import { useEffect, useRef } from 'react'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`

// GLSL SDF fluid reveal mask: warm deep-forest archival veil that parts organically
// around interpolated pointer coordinates + velocity wake, revealing the live 3D Central Hall.
const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;

  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform vec2 u_prevMouse;
  uniform float u_velocity;
  uniform float u_active;
  uniform float u_pulse;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p *= 2.02;
      amp *= 0.5;
    }
    return v;
  }

  // Smooth minimum for liquid metaball blending between cursor head and velocity tail
  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  void main() {
    float aspect = u_res.x / max(u_res.y, 1.0);
    vec2 p = vec2((v_uv.x - 0.5) * aspect, v_uv.y - 0.5);
    vec2 m = vec2((u_mouse.x - 0.5) * aspect, u_mouse.y - 0.5);
    vec2 pm = vec2((u_prevMouse.x - 0.5) * aspect, u_prevMouse.y - 0.5);

    // Organic curl-like UV warp around the fluid boundary
    float n1 = fbm(p * 3.2 + vec2(u_time * 0.14, -u_time * 0.1));
    float n2 = fbm(p * 6.0 - vec2(u_time * 0.18, u_time * 0.12));
    vec2 warp = vec2(n1 - 0.5, n2 - 0.5) * 0.085;

    // Primary SDF circle at cursor + trailing fluid droplet + keyboard/ambient breathing aperture
    float radius = mix(0.16, 0.27, clamp(u_active + u_velocity * 0.55 + u_pulse * 0.4, 0.0, 1.0));
    float dHead = length((p + warp) - m) - radius;
    float dTail = length((p + warp * 1.2) - pm) - (radius * 0.72);
    float dFluid = smin(dHead, dTail, 0.16);

    // Gentle right-side architectural window so the Central Hall sculpture always breathes
    vec2 archCenter = vec2(0.24 * aspect, 0.04);
    float dArch = length((p + warp * 0.45) - archCenter) - (0.34 + 0.025 * sin(u_time * 0.6));
    float sdf = smin(dFluid, dArch, 0.22);

    // Smooth opacity mask: 0 inside revealed aperture, 1 in veiled memory field
    float veil = smoothstep(-0.04, 0.22, sdf);

    // Subtle brushed-bronze liquid rim highlight along the reveal frontier
    float rim = exp(-abs(sdf) * 26.0) * (0.45 + 0.55 * clamp(u_active + u_velocity, 0.0, 1.0));

    // Left editorial legibility bias so typography remains effortless to read
    float leftScrim = smoothstep(0.58, 0.05, v_uv.x) * 0.52;
    float alpha = clamp(veil * 0.58 + leftScrim * (0.45 + 0.55 * veil), 0.0, 0.84);

    // Warm Living Archive palette: deep architectural forest-charcoal + warm bronze caustic edge
    vec3 deepForest = vec3(0.067, 0.149, 0.114);
    vec3 warmStone = vec3(0.145, 0.196, 0.165);
    vec3 bronzeGlow = vec3(0.84, 0.71, 0.46);

    vec3 col = mix(deepForest, warmStone, n1 * 0.65);
    col += bronzeGlow * rim * 0.55;

    // Fine architectural meridian hairlines etched into the veiled region
    float gridX = smoothstep(0.996, 1.0, cos(v_uv.x * 3.14159 * 10.0));
    float gridY = smoothstep(0.997, 1.0, cos(v_uv.y * 3.14159 * 6.0));
    col += bronzeGlow * (gridX + gridY) * 0.065 * veil;

    gl_FragColor = vec4(col, alpha);
  }
`

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

export function LiquidCursorReveal({
  pulseSignal = 0,
  cleared = false,
}: {
  pulseSignal?: number
  cleared?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reducedMotion = useEffectiveReducedMotion()
  const pulseRef = useRef(0)

  useEffect(() => {
    if (pulseSignal > 0) {
      pulseRef.current = 1
    }
  }, [pulseSignal])

  useEffect(() => {
    if (reducedMotion || cleared) return
    const canvas = canvasRef.current
    if (!canvas) return

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'low-power',
    })
    if (!gl) return

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    if (!vs || !fs) return

    const program = gl.createProgram()
    if (!program) return
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program)
      return
    }

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

    const posLoc = gl.getAttribLocation(program, 'a_pos')
    gl.enableVertexAttribArray(posLoc)
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(program, 'u_res')
    const uTime = gl.getUniformLocation(program, 'u_time')
    const uMouse = gl.getUniformLocation(program, 'u_mouse')
    const uPrevMouse = gl.getUniformLocation(program, 'u_prevMouse')
    const uVelocity = gl.getUniformLocation(program, 'u_velocity')
    const uActive = gl.getUniformLocation(program, 'u_active')
    const uPulse = gl.getUniformLocation(program, 'u_pulse')

    let targetX = 0.68
    let targetY = 0.54
    let currX = 0.68
    let currY = 0.54
    let prevX = 0.68
    let prevY = 0.54
    let velocity = 0
    let active = 0
    let targetActive = 0
    let rafId = 0
    const startTime = performance.now()

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25)
      const w = Math.max(1, Math.floor(window.innerWidth * dpr * 0.75))
      const h = Math.max(1, Math.floor(window.innerHeight * dpr * 0.75))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }
    }
    resize()

    const onPointerMove = (event: PointerEvent) => {
      targetX = event.clientX / Math.max(window.innerWidth, 1)
      targetY = 1 - event.clientY / Math.max(window.innerHeight, 1)
      targetActive = 1
    }

    const onPointerLeave = () => {
      targetActive = 0.25
    }

    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!touch) return
      targetX = touch.clientX / Math.max(window.innerWidth, 1)
      targetY = 1 - touch.clientY / Math.max(window.innerHeight, 1)
      targetActive = 1
    }

    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('touchmove', onTouchMove, { passive: true })

    gl.useProgram(program)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    const render = (now: number) => {
      const t = (now - startTime) * 0.001
      const dx = targetX - currX
      const dy = targetY - currY
      currX += dx * 0.12
      currY += dy * 0.12
      prevX += (currX - prevX) * 0.06
      prevY += (currY - prevY) * 0.06
      const instVel = Math.min(1.5, Math.hypot(dx, dy) * 9.5)
      velocity += (instVel - velocity) * 0.12
      active += (targetActive - active) * 0.08
      pulseRef.current = Math.max(0, pulseRef.current - 0.025)

      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, t)
      gl.uniform2f(uMouse, currX, currY)
      gl.uniform2f(uPrevMouse, prevX, prevY)
      gl.uniform1f(uVelocity, velocity)
      gl.uniform1f(uActive, active)
      gl.uniform1f(uPulse, pulseRef.current)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('touchmove', onTouchMove)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [reducedMotion, cleared])

  if (reducedMotion || cleared) {
    return <div className="liquid-veil-fallback" aria-hidden="true" />
  }

  return <canvas ref={canvasRef} className="liquid-veil-canvas" aria-hidden="true" />
}
