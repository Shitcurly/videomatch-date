"use client";

import { sanitizeChatHtml } from "@/lib/sanitize-chat-html";
import { cn } from "@/lib/utils";

type RichMessageBodyProps = {
  html: string;
  className?: string;
};

/** Renders sanitized rich-text HTML — never unsanitized dangerouslySetInnerHTML. */
export function RichMessageBody({ html, className }: RichMessageBodyProps) {
  const safe = sanitizeChatHtml(html);

  return (
    <div
      className={cn(
        "chat-rich-text min-w-0 break-words text-sm leading-relaxed",
        "[&_a]:underline [&_a]:underline-offset-2",
        "[&_blockquote]:my-1 [&_blockquote]:border-l-2 [&_blockquote]:border-current/30 [&_blockquote]:pl-2 [&_blockquote]:opacity-90",
        "[&_code]:rounded [&_code]:bg-black/10 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em]",
        "[&_pre]:my-1 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-black/10 [&_pre]:p-2 [&_pre]:font-mono [&_pre]:text-[0.85em]",
        "[&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5",
        "[&_p]:my-0.5",
        className,
      )}
      // Sanitized immediately above — required for formatted messages.
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}
