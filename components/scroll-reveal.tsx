'use client'

import { useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/**
 * Scroll-driven animations powered by GSAP + ScrollTrigger.
 * - reveals each section and staggers its cards/rows
 * - adds light parallax to the hero sphere and background grid
 */
export function ScrollReveal() {
  useEffect(() => {
    // With reduced motion the CSS fallback simply shows every section.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelectorAll('.reveal-section').forEach((el) => el.classList.add('revealed'))
      return
    }

    gsap.registerPlugin(ScrollTrigger)

    const ctx = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>('.reveal-section')

      // Disable the CSS fallback transition so GSAP owns the animation.
      gsap.set(sections, { transition: 'none' })

      sections.forEach((section) => {
        gsap.fromTo(
          section,
          { autoAlpha: 0, y: 48 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: { trigger: section, start: 'top 88%', once: true },
          }
        )

        const items = section.querySelectorAll(
          '.capability-card, .service-list article, .process-list article, .pricing-card, .portfolio-card, .integration-chip'
        )

        if (items.length) {
          gsap.fromTo(
            items,
            { autoAlpha: 0, y: 28 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.7,
              ease: 'power3.out',
              stagger: 0.08,
              scrollTrigger: { trigger: section, start: 'top 78%', once: true },
            }
          )
        }
      })

      // Scrub-based parallax is desktop only — on touch it adds needless work
      // and can make the viewport feel like it is drifting.
      if (!window.matchMedia('(pointer: coarse), (max-width: 800px)').matches) {
        gsap.to('.sphere-stage', {
          yPercent: 14,
          ease: 'none',
          scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 },
        })

        gsap.to('.sphere-halo', {
          scale: 1.14,
          ease: 'none',
          scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 },
        })

        gsap.to('.grid-overlay', {
          yPercent: 6,
          ease: 'none',
          scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 1 },
        })
      }
    })

    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)

    return () => {
      window.removeEventListener('load', refresh)
      ctx.revert()
    }
  }, [])

  return null
}
