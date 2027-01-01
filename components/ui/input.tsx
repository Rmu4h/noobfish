import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "min-h-14 w-full min-w-0 rounded-xl border-[1.5px] border-field bg-white px-4 text-[17px] text-ink placeholder:text-muted aria-invalid:ring-3 aria-invalid:ring-blunder",
        className,
      )}
      {...props}
    />
  );
}
