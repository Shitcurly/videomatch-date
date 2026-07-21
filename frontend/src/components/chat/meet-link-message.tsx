import { ExternalLink, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DailyVideoCallButton } from "@/components/chat/daily-video-call-button";
import type { MeetLink, Message } from "@/lib/api";
import { cn } from "@/lib/utils";

function formatExpiry(expiresAt: string | null | undefined): string | null {
  if (!expiresAt) return null;
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function MeetLinkMessage({
  message,
  className,
}: {
  message: Message;
  className?: string;
}) {
  const link: MeetLink | undefined = message.meet_link;
  if (!link) {
    return (
      <div
        className={cn(
          "w-full max-w-sm rounded-2xl border border-accent-soft bg-surface px-4 py-3 text-sm",
          className,
        )}
      >
        {message.body}
      </div>
    );
  }

  const expiry = formatExpiry(link.expires_at);

  return (
    <div
      className={cn(
        "w-[min(100%,20rem)] rounded-2xl border border-accent-soft bg-gradient-to-br from-surface to-accent-soft/30 p-3.5 shadow-sm sm:p-4",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
          <Video size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-ink">
            {link.provider === "daily" ? "Private video call" : "Google Meet"}
          </p>
          <p className="mt-1 text-xs leading-relaxed break-words text-ink-muted">
            {message.body}
          </p>
          {link.meeting_code && (
            <p className="mt-2 truncate font-mono text-xs tracking-wide text-ink">
              {link.meeting_code}
            </p>
          )}
          {expiry && (
            <p className="mt-1 text-[10px] leading-snug text-ink-muted">
              Expires {expiry}
            </p>
          )}
        </div>
      </div>
      {link.is_active && (
        link.provider === "daily" ? (
          <DailyVideoCallButton
            link={link}
            className="mt-3.5 w-full"
          />
        ) : (
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3.5 block"
          >
            <Button
              size="sm"
              className="h-auto min-h-9 w-full gap-2 whitespace-normal px-3 py-2"
            >
              <ExternalLink size={14} className="shrink-0" />
              <span>Join video chat</span>
            </Button>
          </a>
        )
      )}
      {!link.is_active && (
        <p className="mt-3 text-xs text-ink-muted">
          This link has expired or been revoked.
        </p>
      )}
    </div>
  );
}
