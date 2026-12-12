'use client'

import { useEffect, useRef } from 'react'

type Pixel = {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  life: number
  delay: number
  color: 'ink' | 'orange' | 'grey'
}

/**
 * Explodes the active quote into ordered-dither pixels whenever `trigger`
 * changes. Pixels start on a grid across the quote block, then fly outward
 * with a short deceleration and fade, leaving the new quote behind.
 */
export function DitherBurst({ trigger }: { trigger: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const frameRef = useRef<number | null>(null)
  const lastTriggerRef = useRef(trigger)

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    const ctx = canvas?.getContext('2d')
    if (!canvas || !parent || !ctx) return

    const isFirstPaint = lastTriggerRef.current === trigger
    lastTriggerRef.current = trigger

    let width = 0
    let height = 0

    const resize = () => {
      const rect = parent.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingEnabled = false
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(parent)

    // The first paint is not a slide change.
    if (isFirstPaint) {
      return () => observer.disconnect()
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return () => observer.disconnect()
    }

    const grid = 7
    const originX = width * 0.5
    const originY = Math.min(height * 0.42, 220)
    const spreadX = Math.min(width * 0.76, 1000)
    const spreadY = Math.min(height * 0.44, 260)
    const count = Math.max(140, Math.min(760, Math.round((spreadX * spreadY) / 280)))
    const lifetime = 1150
    const maxDistance = Math.hypot(spreadX / 2, spreadY) || 1
    const pixels: Pixel[] = []

    for (let i = 0; i < count; i += 1) {
      const startX = originX - spreadX / 2 + Math.random() * spreadX
      const startY = Math.min(height * 0.05, 16) + Math.random() * spreadY
      const cellX = Math.round(startX / grid) * grid
      const cellY = Math.round(startY / grid) * grid
      const distance = Math.hypot(cellX - originX, cellY - originY)
      const angle = Math.atan2(cellY - originY, cellX - originX) + (Math.random() - 0.5) * 1.05
      const speed = 30 + Math.random() * 190
      const life = 0.55 + Math.random() * 0.55
      const roll = Math.random()
      pixels.push({
        x: cellX,
        y: cellY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20 - Math.random() * 50,
        size: grid * (0.7 + Math.random() * 0.85),
        life,
        delay: (distance / maxDistance) * 120 + Math.random() * 60,
        color: roll > 0.8 ? 'orange' : roll > 0.42 ? 'ink' : 'grey',
      })
    }

    const start = performance.now()

    const draw = (now: number) => {
      const elapsed = now - start
      ctx.clearRect(0, 0, width, height)

      for (const pixel of pixels) {
        const time = (elapsed - pixel.delay) / (pixel.life * 1000)
        if (time <= 0 || time >= 1) continue

        const ease = 1 - Math.pow(1 - time, 2.4)
        const gravity = 70 * ease * ease
        const x = pixel.x + pixel.vx * pixel.life * ease
        const y = pixel.y + pixel.vy * pixel.life * ease + gravity
        const alpha = Math.pow(1 - time, 1.1)
        const size = Math.max(2, Math.round(pixel.size * (0.7 + (1 - time) * 0.5)))
        const color =
          pixel.color === 'orange'
            ? `rgba(227,110,34,${alpha})`
            : pixel.color === 'ink'
              ? `rgba(24,24,24,${alpha * 0.92})`
              : `rgba(150,150,145,${alpha * 0.75})`

        ctx.fillStyle = color
        ctx.fillRect(Math.round(x / 3) * 3, Math.round(y / 3) * 3, size, size)
      }

      if (elapsed < lifetime) {
        frameRef.current = requestAnimationFrame(draw)
      } else {
        ctx.clearRect(0, 0, width, height)
      }
    }

    frameRef.current = requestAnimationFrame(draw)

    return () => {
      observer.disconnect()
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
    }
  }, [trigger])

  return <canvas ref={canvasRef} className="dither-burst" aria-hidden="true" />
}
