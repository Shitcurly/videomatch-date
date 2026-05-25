import Link from "next/link";
import { APP_NAME, LOGO_MARK_SRC } from "@/lib/brand";
import { cn } from "@/lib/utils";

const markSizes = {
  sm: 28,
  md: 36,
  lg: 48,
} as const;

const nameSizes = {
  sm: "text-lg",
  md: "text-2xl",
  lg: "text-3xl",
} as const;

type LogoProps = {
  href?: string;
  showName?: boolean;
  size?: keyof typeof markSizes;
  className?: string;
  nameClassName?: string;
  priority?: boolean;
};

export function Logo({
  href = "/",
  showName = true,
  size = "md",
  className,
  nameClassName,
  priority = false,
}: LogoProps) {
  const mark = markSizes[size];

  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static brand asset; avoids Next image cache on replace */}
      <img
        src={LOGO_MARK_SRC}
        alt=""
        width={mark}
        height={mark}
        className="shrink-0"
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
      />
      {showName ? (
        <span
          className={cn(
            "font-display tracking-wide text-ink",
            nameSizes[size],
            nameClassName,
          )}
        >
          {APP_NAME}
        </span>
      ) : null}
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      className="inline-flex rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
      aria-label={showName ? APP_NAME : `${APP_NAME} home`}
    >
      {content}
    </Link>
  );
}
