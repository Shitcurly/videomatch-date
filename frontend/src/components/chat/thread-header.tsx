"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  ThreadOptionsMenu,
  type BlockStatus,
} from "@/components/chat/thread-options-menu";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { ConversationDetail } from "@/lib/api";

type ThreadHeaderProps = {
  detail: ConversationDetail | null;
  conversationId: number;
  presenceLabel: string | null;
  closed: boolean;
  showBackOnMobile?: boolean;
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
  closed,
  showBackOnMobile = true,
  onOpenContext,
  onVideoChat,
  onCloseKindly,
  onBlocked,
  onUnblocked,
  blockStatus,
  onBlockStatusChange,
}: ThreadHeaderProps) {
  const avatar = detail ? (
    <UserAvatar
      src={detail.other_user.avatar_url}
      name={detail.other_user.first_name}
      size="md"
    />
  ) : null;

  const presenceRow = presenceLabel ? (
    <p className="truncate text-xs text-ink-muted">{presenceLabel}</p>
  ) : null;

  return (
    <div className="mb-4 flex items-center justify-between gap-3 border-b border-accent-soft/60 pb-4">
      <div className="flex min-w-0 items-center gap-3">
        {showBackOnMobile && (
          <Link
            href="/messages"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-accent-soft/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden"
          >
            <ArrowLeft size={20} aria-hidden />
            <span className="sr-only">Back to inbox</span>
          </Link>
        )}

        {detail && (
          <button
            type="button"
            onClick={onOpenContext}
            className="flex min-w-0 items-center gap-3 text-left"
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
  );
}
