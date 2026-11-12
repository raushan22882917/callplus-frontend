import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-md bg-[linear-gradient(90deg,rgba(255,255,255,0.05)_25%,rgba(255,255,255,0.10)_50%,rgba(255,255,255,0.05)_75%)] bg-[length:200%_100%] animate-[shimmer-x_1.4s_linear_infinite] motion-reduce:animate-none", className)}
      {...props}
    />
  )
}

export { Skeleton }
