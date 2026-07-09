import { cn } from "@/lib/utils";

type UserAvatarProps = {
  src: string | null | undefined;
  name: string;
  size?: "sm" | "md" | "lg";
  online?: boolean;
  className?: string;
};

const sizeClasses = {
  sm: "h-8 w-8 text-sm",
  md: "h-10 w-10 text-base",
  lg: "h-12 w-12 text-lg",
} as const;

export function UserAvatar({
  src,
  name,
  size = "md",
  online = false,
  className,
}: UserAvatarProps) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <div className={cn("relative shrink-0", sizeClasses[size])}>
      <div
        className={cn(
          "h-full w-full overflow-hidden rounded-full bg-accent-soft",
          className,
        )}
        aria-hidden
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-display text-accent">
            {initial}
          </div>
        )}
      </div>
      {online && (
        <span
          className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface bg-success"
          aria-label="Online"
        />
      )}
    </div>
  );
}
