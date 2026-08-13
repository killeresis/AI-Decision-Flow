import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
  {
    variants: {
      variant: {
        idle: 'border-slate-200 bg-slate-50 text-slate-600',
        running: 'border-amber-200 bg-amber-50 text-amber-700',
        yes: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        no: 'border-red-200 bg-red-50 text-red-700',
        error: 'border-red-300 bg-red-100 text-red-800',
      },
    },
    defaultVariants: { variant: 'idle' },
  },
)

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
