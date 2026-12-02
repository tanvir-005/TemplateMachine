import { forwardRef } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export const Sheet = DialogPrimitive.Root
export const SheetTrigger = DialogPrimitive.Trigger
export const SheetClose = DialogPrimitive.Close

export const SheetContent = forwardRef(function SheetContent(
  { side = 'left', className, children, title = 'Panel', ...props },
  ref,
) {
  const sideClasses =
    side === 'right'
      ? 'right-0 top-0 bottom-0 border-l w-[85vw] max-w-xs'
      : 'left-0 top-0 bottom-0 border-r w-[85vw] max-w-xs'

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/30" />
      <DialogPrimitive.Content
        ref={ref}
        aria-describedby={undefined}
        className={cn(
          'fixed z-50 flex flex-col border-neutral-200 bg-white shadow-lg focus:outline-none',
          sideClasses,
          className,
        )}
        {...props}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
          <DialogPrimitive.Title className="text-sm font-semibold text-neutral-900">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Close
            aria-label="Close panel"
            className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
})
