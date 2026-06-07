import { ExternalLink, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      <div className={cn("rounded-2xl bg-surface border border-accent-soft px-4 py-3 text-sm", className)}>
        {message.body}
      </div>
    );
  }

  const expiry = formatExpiry(link.expires_at);

  return (
    <div
      className={cn(
        "max-w-sm rounded-2xl border border-accent-soft bg-gradient-to-br from-surface to-accent-soft/30 p-4 shadow-sm",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
          <Video size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-ink">Google Meet</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">{message.body}</p>
          <p className="mt-2 font-mono text-xs text-ink">{link.meeting_code}</p>
          {expiry && (
            <p className="mt-1 text-[10px] text-ink-muted">Expires {expiry}</p>
          )}
        </div>
      </div>
      {link.is_active && (
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 block"
        >
          <Button size="sm" className="w-full gap-2">
            <ExternalLink size={14} />
            Join video chat
          </Button>
        </a>
      )}
      {!link.is_active && (
        <p className="mt-3 text-xs text-ink-muted">This link has expired or been revoked.</p>
      )}
    </div>
  );
}
