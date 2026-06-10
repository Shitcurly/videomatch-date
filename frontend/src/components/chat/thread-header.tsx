"use client";

import Link from "next/link";
import { ArrowLeft, Wifi, WifiOff } from "lucide-react";
import { SafetyMenu } from "@/components/chat/safety-menu";
import { Button } from "@/components/ui/button";
import type { ConversationDetail } from "@/lib/api";
import type { EchoConnectionState } from "@/lib/echo";
import { isEchoEnabled } from "@/lib/echo";

type ThreadHeaderProps = {
  detail: ConversationDetail | null;
  conversationId: number;
  presenceLabel: string;
  otherOnline: boolean;
  wsConnected: boolean;
  echoConnection: EchoConnectionState;
  closed: boolean;
  showBackOnMobile?: boolean;
  onOpenContext: () => void;
  onCloseKindly: () => void;
  onBlocked: () => void;
};

export function ThreadHeader({
  detail,
  conversationId,
  presenceLabel,
  otherOnline,
  wsConnected,
  echoConnection,
  closed,
  showBackOnMobile = true,
  onOpenContext,
  onCloseKindly,
  onBlocked,
}: ThreadHeaderProps) {
  const echoConfigured = isEchoEnabled();

  const connectionLabel = wsConnected
    ? "Live"
    : echoConnection === "connecting"
      ? "Connecting…"
      : "Polling";

  const avatar = detail ? (
    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-accent-soft">
      {detail.other_user.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={detail.other_user.avatar_url}
          alt={`${detail.other_user.first_name}'s avatar`}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full items-center justify-center font-display text-accent">
          {detail.other_user.first_name[0]}
        </div>
      )}
    </div>
  ) : null;

  const presenceRow = (
    <p className="flex items-center gap-1.5 truncate text-xs text-ink-muted">
      {otherOnline && (
        <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-sage" aria-hidden />
      )}
      {presenceLabel}
    </p>
  );

  return (
    <div className="mb-4 flex items-center justify-between gap-3 border-b border-accent-soft/60 pb-4">
      <div className="flex min-w-0 items-center gap-3">
        {showBackOnMobile && (
          <Link
            href="/messages"
            className="inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink lg:hidden"
          >
            <ArrowLeft size={16} />
            Inbox
          </Link>
        )}

        {detail && (
          <button
            type="button"
            onClick={onOpenContext}
            className="flex min-w-0 items-center gap-3 text-left lg:hidden"
          >
            {avatar}
            <div className="min-w-0">
              <p className="truncate font-display text-lg text-ink">
                {detail.other_user.first_name}
              </p>
              {presenceRow}
            </div>
          </button>
        )}

        {detail && (
          <div className="hidden min-w-0 lg:block">
            <p className="font-display text-xl text-ink">{detail.other_user.first_name}</p>
            {presenceRow}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span className="flex items-center gap-1 text-xs text-ink-muted">
          {wsConnected ? (
            <Wifi size={14} className="text-sage" aria-hidden />
          ) : (
            <WifiOff size={14} aria-hidden />
          )}
          <span>{connectionLabel}</span>
        </span>
        {!closed && (
          <Button variant="ghost" size="sm" onClick={onCloseKindly}>
            Close kindly
          </Button>
        )}
        {detail && (
          <SafetyMenu
            userId={detail.other_user.id}
            userName={detail.other_user.first_name}
            conversationId={conversationId}
            onBlocked={onBlocked}
          />
        )}
      </div>
    </div>
  );
}
