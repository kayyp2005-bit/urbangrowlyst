"use client"

import * as React from "react"
import { Switch as SwitchPrimitive } from "@base-ui/react/switch"

import { cn } from "@/lib/utils"

// Root: primary token when checked (responds to the active color theme),
// muted paper when unchecked. Squared track + hard-shadow thumb so the
// control reads as a physical counter toggle, not a pill.
function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-[3px] border-2 border-foreground/85 p-0 transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "data-[checked]:bg-primary data-[unchecked]:bg-muted",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block h-3.5 w-3.5 rounded-[2px] border border-foreground/60 bg-card shadow-[1px_1px_0_0_var(--crm-shadow)] ring-0 transition-transform",
          "data-[checked]:translate-x-[15px] data-[unchecked]:translate-x-[1px]",
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
