import { useEffect, useRef, useState, useCallback } from 'react'
import './App.css'

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const mouseRef = useRef({ x: 0, y: 0 })
  const [eyeState, setEyeState] = useState<'open' | 'closed' | 'glitch'>('open')

  const triggerBlink = useCallback(() => {
    const pattern = Math.random()

    if (pattern < 0.4) {
      // Quick blink
      setEyeState('closed')
      setTimeout(() => setEyeState('open'), 120)
    } else if (pattern < 0.7) {
      // Glitch burst: rapid toggling
      setEyeState('glitch')
      const flashes = 3 + Math.floor(Math.random() * 5)
      let i = 0
      const interval = setInterval(() => {
        setEyeState(i % 2 === 0 ? 'closed' : 'open')
        i++
        if (i >= flashes) {
          clearInterval(interval)
          setEyeState('open')
        }
      }, 50 + Math.random() * 40)
    } else if (pattern < 0.85) {
      // Slow menacing close then snap open
      setEyeState('closed')
      setTimeout(() => {
        setEyeState('glitch')
        setTimeout(() => setEyeState('open'), 60)
      }, 400 + Math.random() * 300)
    } else {
      // Double blink
      setEyeState('closed')
      setTimeout(() => {
        setEyeState('open')
        setTimeout(() => {
          setEyeState('closed')
          setTimeout(() => setEyeState('open'), 100)
        }, 150)
      }, 100)
    }
  }, [])

  useEffect(() => {
    const scheduleNext = () => {
      const delay = 2000 + Math.random() * 4000
      return setTimeout(() => {
        triggerBlink()
        timerId = scheduleNext()
      }, delay)
    }
    let timerId = scheduleNext()
    return () => clearTimeout(timerId)
  }, [triggerBlink])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!

    let w = (canvas.width = window.innerWidth)
    let h = (canvas.height = window.innerHeight)

    const CELL = 55
    const RADIUS = 180

    let cols = Math.ceil(w / CELL) + 1
    let rows = Math.ceil(h / CELL) + 1
    let grid: number[] = new Array(cols * rows).fill(0)

    const particles: {
      x: number; y: number; vx: number; vy: number
      size: number; alpha: number; decay: number
    }[] = []

    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -Math.random() * 0.6 - 0.2,
        size: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.6 + 0.1,
        decay: Math.random() * 0.003 + 0.001,
      })
    }

    let raf: number
    const draw = () => {
      ctx.clearRect(0, 0, w, h)

      const mx = mouseRef.current.x
      const my = mouseRef.current.y
      const mcol = Math.floor(mx / CELL)
      const mrow = Math.floor(my / CELL)
      const cellRadius = Math.ceil(RADIUS / CELL)

      for (let r = mrow - cellRadius; r <= mrow + cellRadius; r++) {
        for (let c = mcol - cellRadius; c <= mcol + cellRadius; c++) {
          if (c < 0 || c >= cols || r < 0 || r >= rows) continue
          const cx = c * CELL + CELL / 2
          const cy = r * CELL + CELL / 2
          const dx = mx - cx
          const dy = my - cy
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < RADIUS) {
            const intensity = (1 - dist / RADIUS) * 0.6
            const idx = r * cols + c
            grid[idx] = Math.max(grid[idx], intensity)
          }
        }
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c
          if (grid[idx] > 0.005) {
            const x = c * CELL
            const y = r * CELL
            const a = grid[idx]

            ctx.strokeStyle = `rgba(0, 255, 136, ${a * 0.5})`
            ctx.lineWidth = 1
            ctx.strokeRect(x + 0.5, y + 0.5, CELL, CELL)

            ctx.fillStyle = `rgba(0, 255, 136, ${a * 0.08})`
            ctx.fillRect(x, y, CELL, CELL)

            grid[idx] *= 0.92
          }
        }
      }

      for (const p of particles) {
        const dx = mx - p.x
        const dy = my - p.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < 150) {
          p.vx -= dx * 0.00015
          p.vy -= dy * 0.00015
        }

        p.x += p.vx
        p.y += p.vy
        p.alpha -= p.decay

        if (p.alpha <= 0 || p.y < -10 || p.x < -10 || p.x > w + 10) {
          p.x = Math.random() * w
          p.y = h + 10
          p.vx = (Math.random() - 0.5) * 0.4
          p.vy = -Math.random() * 0.6 - 0.2
          p.alpha = Math.random() * 0.6 + 0.1
        }

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(0, 255, 136, ${p.alpha})`
        ctx.fill()
      }

      raf = requestAnimationFrame(draw)
    }

    draw()

    const handleResize = () => {
      w = canvas.width = window.innerWidth
      h = canvas.height = window.innerHeight
      cols = Math.ceil(w / CELL) + 1
      rows = Math.ceil(h / CELL) + 1
      grid = new Array(cols * rows).fill(0)
    }

    const handleMouse = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY }
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('mousemove', handleMouse)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('mousemove', handleMouse)
    }
  }, [])

  const isGlitching = eyeState === 'glitch'

  return (
    <div className="page">
      <div className="bg-radial" aria-hidden="true" />
      <canvas ref={canvasRef} className="particle-canvas" aria-hidden="true" />

      <header className="header">
        <div className="logo-wrap">
          <span className="logo-text" data-text="$POTENTIAL">$POTENTIAL</span>
          <span className="logo-flare" aria-hidden="true" />
        </div>
        <nav className="nav-links">
          <a href="https://x.com/POTENTIAL_devv" target="_blank" rel="noopener noreferrer">Twitter</a>
        </nav>
      </header>

      <div className="mascot-glow" aria-hidden="true" />

      <div className={`mascot-wrap ${isGlitching ? 'mascot-glitching' : ''}`}>
        {/* Eyes open — dollar signs */}
        <img
          src="/potential-mascot.png"
          alt="Potential mascot — eyes open"
          className={`mascot mascot-open ${eyeState === 'open' || eyeState === 'glitch' ? 'visible' : ''}`}
        />
        {/* Eyes closed */}
        <img
          src="/potential-closed.png"
          alt="Potential mascot — eyes closed"
          className={`mascot mascot-closed ${eyeState === 'closed' ? 'visible' : ''}`}
        />
        {/* Glitch RGB layers */}
        <img
          src="/potential-mascot.png"
          aria-hidden="true"
          className="mascot mascot-ghost mascot-ghost-r"
        />
        <img
          src="/potential-mascot.png"
          aria-hidden="true"
          className="mascot mascot-ghost mascot-ghost-g"
        />
      </div>

      {/* Left side content */}
      <div className="side-content left">
        <h1 className="title">
          <span className="glitch" data-text="POTENTIAL">POTENTIAL</span>
        </h1>
      </div>

      {/* Right side content */}
      <div className="side-content right">
        <div className="buttons">
          <a href="https://x.com/POTENTIAL_devv" className="btn btn-primary" target="_blank" rel="noopener noreferrer">Twitter</a>
          <button className="btn btn-secondary" onClick={() => {
            navigator.clipboard.writeText('F7qHCmNRULMtAVzbxbRzfCsThiAaFTKMm2GpMH5Npump')
            const el = document.querySelector('.copy-btn-text')
            if (el) {
              el.textContent = 'Copied!'
              setTimeout(() => { el.textContent = 'Copy CA' }, 2000)
            }
          }}>
            <span className="copy-btn-text">Copy CA</span>
          </button>
        </div>
      </div>

      <div className="vignette" aria-hidden="true" />
      <div className="scan-line" aria-hidden="true" />
      <div className="flicker" aria-hidden="true" />
    </div>
  )
}

export default App
