'use client'

import { useEffect } from 'react'
import { MotionConfig } from 'motion/react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/**
 * Smooth scrolling.
 * Lenis is only used on mouse/trackpad devices — touch devices keep native
 * scrolling (handled by CSS `scroll-behavior`) so nothing fights the finger
 * and the page stays perfectly idle between taps.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Native scrolling on phones/tablets (and narrow desktop windows).
    if (window.matchMedia('(pointer: coarse), (max-width: 800px)').matches) return

    gsap.registerPlugin(ScrollTrigger)

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
    })

    lenis.on('scroll', ScrollTrigger.update)

    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    const handleAnchorClick = (event: MouseEvent) => {
      const link = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]')
      if (!link) return

      const hash = link.getAttribute('href')?.slice(1)
      if (!hash) return

      const target = document.getElementById(decodeURIComponent(hash))
      if (!target) return

      event.preventDefault()
      lenis.scrollTo(target, { offset: -88, duration: 1.2 })
      window.history.replaceState(null, '', `#${hash}`)
    }

    document.addEventListener('click', handleAnchorClick)

    return () => {
      document.removeEventListener('click', handleAnchorClick)
      gsap.ticker.remove(tick)
      lenis.destroy()
    }
  }, [])

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
