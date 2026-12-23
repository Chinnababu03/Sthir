import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLayoutEffect, type RefObject } from 'react'
import { registerMotionPlugins } from '@/lib/motion'

/**
 * Runs smooth GSAP entrance staggers (`[data-motion="reveal"]` and direct children of
 * `[data-motion="stagger"]`) plus once-only scroll reveals (`[data-motion="scroll-reveal"]`)
 * scoped strictly to `rootRef`. Automatically respects `(prefers-reduced-motion: reduce)`.
 */
export function useRouteMotion(
  rootRef: RefObject<HTMLElement | null>,
  deps: readonly unknown[] = [],
): void {
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    registerMotionPlugins()

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const reveals = root.querySelectorAll<HTMLElement>('[data-motion="reveal"]')
        if (reveals.length > 0) {
          gsap.fromTo(
            reveals,
            { opacity: 0, y: 22, scale: 0.985 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.58,
              stagger: 0.065,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
          )
        }

        const staggerGroups = root.querySelectorAll<HTMLElement>('[data-motion="stagger"]')
        staggerGroups.forEach((group) => {
          const children = Array.from(group.children) as HTMLElement[]
          if (children.length === 0) return
          gsap.fromTo(
            children,
            { opacity: 0, y: 20, scale: 0.98 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.55,
              stagger: 0.07,
              delay: 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
          )
        })

        const scrollTargets = root.querySelectorAll<HTMLElement>('[data-motion="scroll-reveal"]')
        scrollTargets.forEach((el) => {
          gsap.fromTo(
            el,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.6,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: el,
                start: 'top 92%',
                once: true,
              },
            },
          )
        })
      }, root)

      return () => ctx.revert()
    })

    ScrollTrigger.refresh()
    return () => {
      mm.revert()
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
