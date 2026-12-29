'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { AlertTriangle } from 'lucide-react'

import type { PhoneHealth } from '@/lib/whatsapp/phone-health'

/**
 * Red dashboard banner shown while bulk sending is paused (quality RED,
 * rate limit, failure streak) or the number is otherwise blocked. Fetches
 * the same health endpoint as the chip; renders nothing until there is a
 * reason to warn.
 */
export function WhatsAppHealthBanner() {
  const t = useTranslations('Dashboard.overview.health')
  const [health, setHealth] = useState<PhoneHealth | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/whatsapp/health')
      .then((res) => (res.ok ? (res.json() as Promise<PhoneHealth>) : null))
      .then((body) => {
        if (!cancelled && body) setHealth(body)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  if (!health) return null

  const paused =
    health.sendingPaused === true ||
    (health.state === 'connected' && health.quality === 'RED')
  if (!paused) return null

  return (
    <div
      role="alert"
      className="mb-4 flex flex-wrap items-start gap-3 rounded-xl border border-status-critical/40 bg-status-critical/10 px-4 py-3 text-sm"
    >
      <AlertTriangle
        className="mt-0.5 h-4 w-4 shrink-0 text-status-critical"
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-foreground">{t('pausedTitle')}</p>
        <p className="mt-0.5 text-muted-foreground">
          {health.sendingPauseReason || t('pausedBanner')}
        </p>
      </div>
      <Link
        href="/settings?tab=whatsapp"
        className="shrink-0 rounded font-medium text-primary-text underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {t('pausedLink')}
      </Link>
    </div>
  )
}
