import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "flex items-center justify-center gap-2 no-underline transition-colors disabled:opacity-60",
  {
    variants: {
      variant: {
        cta: "rounded-xl bg-gold px-6 font-display font-extrabold text-navy hover:bg-[#ffd25f]",
        ghost: "rounded-[10px] border-[1.5px] border-line bg-raise px-4 font-medium text-ink hover:border-ink",
      },
      size: { md: "min-h-12", lg: "min-h-14 text-lg", xl: "min-h-[58px] text-xl" },
    },
    defaultVariants: { variant: "ghost", size: "md" },
  },
);

type Props = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, type = "button", ...props }: Props) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
