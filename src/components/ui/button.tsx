import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border-2 border-transparent bg-clip-padding text-sm font-bold whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 active:not-aria-[haspopup]:translate-x-[1px] active:not-aria-[haspopup]:translate-y-[1px] disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-foreground bg-primary text-primary-foreground shadow-[2px_2px_0_0_var(--crm-shadow-strong)] hover:-translate-y-px hover:bg-primary-hover hover:shadow-[3px_3px_0_0_var(--crm-shadow-strong)] active:shadow-none",
        outline:
          "border-foreground/30 bg-card text-foreground shadow-[2px_2px_0_0_var(--crm-shadow)] hover:-translate-y-px hover:border-foreground hover:bg-card-2 hover:shadow-[3px_3px_0_0_var(--crm-shadow)] active:shadow-none aria-expanded:border-foreground aria-expanded:bg-card-2",
        secondary:
          "border-foreground bg-secondary text-secondary-foreground shadow-[2px_2px_0_0_var(--crm-shadow-strong)] hover:-translate-y-px hover:bg-accent hover:shadow-[3px_3px_0_0_var(--crm-shadow-strong)] active:shadow-none aria-expanded:shadow-none",
        ghost:
          "border-transparent text-foreground hover:bg-muted aria-expanded:bg-muted active:not-aria-[haspopup]:translate-x-0 active:not-aria-[haspopup]:translate-y-0",
        destructive:
          "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20",
        link: "border-transparent text-primary-text underline-offset-4 hover:underline active:not-aria-[haspopup]:translate-x-0 active:not-aria-[haspopup]:translate-y-0",
      },
      size: {
        default:
          "h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 rounded-[2px] px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[3px] px-2.5 text-[0.8rem] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[2px] [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 rounded-[3px]",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
