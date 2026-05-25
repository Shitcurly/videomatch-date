import { cn } from "@/lib/utils";

export function FormErrors({
  title = "Please fix the following:",
  messages,
  className,
}: {
  title?: string;
  messages: string[];
  className?: string;
}) {
  if (messages.length === 0) return null;

  return (
    <div
      role="alert"
      className={cn(
        "rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger",
        className,
      )}
    >
      <p className="font-medium">{title}</p>
      <ul className="mt-2 list-inside list-disc space-y-1">
        {messages.map((msg) => (
          <li key={msg}>{msg}</li>
        ))}
      </ul>
    </div>
  );
}
