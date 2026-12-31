"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/marketing/lib/utils"
import styles from "../whatsapp-marketing-agent.module.css"

/**
 * Progressive scroll reveal: content is visible in the server HTML and for
 * reduced-motion users. Sections below the fold are hidden after mount and
 * revealed when they scroll into view.
 */
export function MarketingReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (!("IntersectionObserver" in window)) return
    if (node.getBoundingClientRect().top < window.innerHeight * 0.92) return

    node.dataset.reveal = "hidden"
    if (delay > 0) node.style.transitionDelay = `${delay * 1000}ms`

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          node.dataset.reveal = "shown"
          observer.disconnect()
        }
      },
      { rootMargin: "0px 0px -60px 0px" },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [delay])

  return (
    <div ref={ref} className={cn(styles.reveal, className)}>
      {children}
    </div>
  )
}
