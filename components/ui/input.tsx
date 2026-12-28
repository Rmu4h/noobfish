import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "min-h-14 w-full min-w-0 rounded-[10px] bg-white px-4 text-[17px] text-navy placeholder:text-[#5b6678] aria-invalid:ring-3 aria-invalid:ring-blunder",
        className,
      )}
      {...props}
    />
  );
}
