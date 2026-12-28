import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-xl border-[3px] border-[#071428] bg-clip-padding text-sm font-bold whitespace-nowrap shadow-[0_4px_0_#071428] transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-[3px] active:not-aria-[haspopup]:shadow-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-[#ff7a1a] text-[#1a1208] hover:bg-[#ff8d3a]",
        outline:
          "border-[#071428] bg-[#1d4f9a] text-[#f4fbff] hover:bg-[#2560b5]",
        secondary:
          "bg-[#3ec6ff] text-[#062033] hover:bg-[#63d3ff]",
        ghost:
          "border-transparent bg-transparent text-[#f4fbff] shadow-none hover:bg-white/10 hover:text-white active:translate-y-0",
        destructive:
          "bg-[#ff4d4d] text-[#2a0608] hover:bg-[#ff6b6b]",
        link: "border-transparent bg-transparent text-primary shadow-none underline-offset-4 hover:underline active:translate-y-0",
      },
      size: {
        default:
          "h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-7 gap-1 rounded-lg px-2 text-xs shadow-[0_3px_0_#071428] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 rounded-xl px-2.5 text-[0.8rem] shadow-[0_3px_0_#071428] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-9",
        "icon-xs":
          "size-7 rounded-lg shadow-[0_3px_0_#071428] [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 rounded-xl shadow-[0_3px_0_#071428]",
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
