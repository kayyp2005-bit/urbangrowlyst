import { siteConfig } from "@/marketing/config/site"

/**
 * Final prices, exclusive of GST (WhatsApp message charges are extra). Both
 * product sites read from here so the WhatsApp Marketing Agent page and the
 * WACRM overview never disagree.
 *
 * Two plans, priced per shop for 3 months or 6 months:
 * - All Three: GBP Agent + WhatsApp Agent + WhatsApp Marketing Agent
 * - WhatsApp Agent + WhatsApp Marketing Agent
 */
export const wacrmPricing = {
  allThree: {
    threeMonths: 15000,
    sixMonths: 25000,
  },
  waAgentAndMarketing: {
    threeMonths: 8000,
    sixMonths: 15000,
  },
} as const

export const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`

export const multiBranchUrl = `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(
  "Hi Urban Growlyst! I run more than one shop and I'd like to know about WACRM multi-branch pricing.",
)}`
