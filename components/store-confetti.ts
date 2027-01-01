type Particle = { x: number; y: number; vx: number; vy: number; color: string; life: number }

const COLORS = ['#ff8a3d', '#ff4f8b', '#8b5cf6', '#14b8a6', '#f59e0b', '#22d3ee']

export function burstStoreConfetti(originX: number, originY: number) {
  if (typeof window === 'undefined') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const canvas = document.createElement('canvas')
  canvas.className = 'store-confetti'
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    canvas.remove()
    return
  }
  const particles: Particle[] = Array.from({ length: 28 }, () => ({
    x: originX,
    y: originY,
    vx: (Math.random() - 0.5) * 8,
    vy: Math.random() * -7 - 2,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    life: 1,
  }))
  const start = performance.now()
  const tick = (now: number) => {
    const elapsed = now - start
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const particle of particles) {
      particle.x += particle.vx
      particle.y += particle.vy
      particle.vy += 0.18
      particle.life = Math.max(0, 1 - elapsed / 700)
      ctx.globalAlpha = particle.life
      ctx.fillStyle = particle.color
      ctx.fillRect(particle.x, particle.y, 6, 6)
    }
    if (elapsed < 700) requestAnimationFrame(tick)
    else canvas.remove()
  }
  requestAnimationFrame(tick)
}
