"use client";

import Link from "next/link";
import { ArrowLeft, Focus, Maximize2 } from "lucide-react";
import {
  ThreadOptionsMenu,
  type BlockStatus,
} from "@/components/chat/thread-options-menu";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { ConversationDetail } from "@/lib/api";
import { cn } from "@/lib/utils";

type ThreadHeaderProps = {
  detail: ConversationDetail | null;
  conversationId: number;
  presenceLabel: string | null;
  online?: boolean;
  typing?: boolean;
  closed: boolean;
  showBackOnMobile?: boolean;
  focusMode?: boolean;
  onToggleFocusMode?: () => void;
  onOpenContext: () => void;
  onVideoChat: () => void;
  onCloseKindly: () => void;
  onBlocked: () => void;
  onUnblocked?: () => void;
  blockStatus?: BlockStatus | null;
  onBlockStatusChange?: (status: BlockStatus) => void;
};

export function ThreadHeader({
  detail,
  conversationId,
  presenceLabel,
  online = false,
  typing = false,
  closed,
  showBackOnMobile = true,
  focusMode = false,
  onToggleFocusMode,
  onOpenContext,
  onVideoChat,
  onCloseKindly,
  onBlocked,
  onUnblocked,
  blockStatus,
  onBlockStatusChange,
}: ThreadHeaderProps) {
  const avatar = detail ? (
    <div className="relative shrink-0">
      <UserAvatar
        src={detail.other_user.avatar_url}
        name={detail.other_user.first_name}
        size="md"
      />
      {(typing || online) && (
        <span
          className={cn(
            "absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-surface",
            typing ? "bg-accent" : "bg-sage",
          )}
          aria-hidden
        />
      )}
    </div>
  ) : null;

  const presenceRow = presenceLabel ? (
    <p
      className={cn(
        "truncate text-xs",
        typing ? "font-medium text-accent" : "text-ink-muted",
      )}
      aria-live="polite"
    >
      {presenceLabel}
    </p>
  ) : null;

  return (
    <div className="mb-3 flex items-center justify-between gap-3 border-b border-accent-soft/60 pb-3">
      <div className="flex min-w-0 items-center gap-3">
        {showBackOnMobile && (
          <Link
            href="/messages"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors duration-150 ease-out hover:bg-accent-soft/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden"
          >
            <ArrowLeft size={20} aria-hidden />
            <span className="sr-only">Back to inbox</span>
          </Link>
        )}

        {detail && (
          <button
            type="button"
            onClick={onOpenContext}
            className="flex min-w-0 items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            title="View profile"
          >
            {avatar}
            <div className="min-w-0">
              <p className="truncate font-display text-lg text-ink lg:text-xl">
                {detail.other_user.first_name}
              </p>
              {presenceRow}
            </div>
          </button>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {onToggleFocusMode && (
          <button
            type="button"
            onClick={onToggleFocusMode}
            title={focusMode ? "Exit focus mode" : "Focus mode — hide inbox"}
            aria-pressed={focusMode}
            aria-label={focusMode ? "Exit focus mode" : "Enter focus mode"}
            className={cn(
              "hidden h-10 w-10 items-center justify-center rounded-full text-ink-muted transition-colors duration-150 ease-out hover:bg-accent-soft/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:inline-flex",
              focusMode && "bg-accent-soft/60 text-ink",
            )}
          >
            {focusMode ? <Maximize2 size={16} /> : <Focus size={16} />}
          </button>
        )}

        {detail && (
          <ThreadOptionsMenu
            userId={detail.other_user.id}
            userName={detail.other_user.first_name}
            conversationId={conversationId}
            blockStatus={blockStatus}
            showCloseKindly={!closed}
            showVideoChat={!closed}
            onViewProfile={onOpenContext}
            onVideoChat={onVideoChat}
            onCloseKindly={onCloseKindly}
            onBlocked={onBlocked}
            onUnblocked={onUnblocked}
            onBlockStatusChange={onBlockStatusChange}
          />
        )}
      </div>
    </div>
  );
}
