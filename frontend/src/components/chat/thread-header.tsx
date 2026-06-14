"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  ThreadOptionsMenu,
  type BlockStatus,
} from "@/components/chat/thread-options-menu";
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

  const presenceRow = presenceLabel ? (
    <p className="truncate text-xs text-ink-muted">{presenceLabel}</p>
  ) : null;

  return (
    <div className="mb-4 flex items-center justify-between gap-3 border-b border-accent-soft/60 pb-4">
      <div className="flex min-w-0 items-center gap-3">
        {showBackOnMobile && (
          <Link
            href="/messages"
            className="inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink lg:hidden"
          >
            <ArrowLeft size={18} aria-hidden />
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
