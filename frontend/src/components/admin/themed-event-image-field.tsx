"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { AdminButton } from "@/components/admin/ui/button";
import { themedEventImageUrl } from "@/lib/themed-event-images";
import { cn } from "@/lib/utils";

type ThemedEventImageFieldProps = {
  slug: string;
  imageUrl: string | null;
  onUpload?: (file: File) => Promise<void>;
  onRemove?: () => Promise<void>;
  pendingFile?: File | null;
  onPendingFileChange?: (file: File | null) => void;
  busy?: boolean;
  className?: string;
};

export function ThemedEventImageField({
  slug,
  imageUrl,
  onUpload,
  onRemove,
  pendingFile,
  onPendingFileChange,
  busy = false,
  className,
}: ThemedEventImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!pendingFile) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(pendingFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pendingFile]);

  const displayUrl = previewUrl ?? themedEventImageUrl(slug, imageUrl);
  const hasCustomImage = Boolean(previewUrl || imageUrl);

  async function handleFileChange(file: File | null) {
    if (!file) return;

    if (onPendingFileChange) {
      onPendingFileChange(file);
      return;
    }

    if (!onUpload) return;

    await onUpload(file);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-start gap-4">
        <div className="h-28 w-44 shrink-0 overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displayUrl}
            alt="Themed Event representative"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="min-w-0 space-y-2">
          <p className="text-sm font-medium text-white">Representative image</p>
          <p className="text-xs leading-relaxed text-slate-500">
            Shown on themed event cards and detail pages. JPEG, PNG, or WebP up to 5 MB.
          </p>
          <div className="flex flex-wrap gap-2">
            <AdminButton
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus size={14} className="mr-1.5" />
              {hasCustomImage ? "Replace image" : "Upload image"}
            </AdminButton>
            {hasCustomImage && onRemove && !pendingFile && (
              <AdminButton
                type="button"
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => void onRemove()}
              >
                <Trash2 size={14} className="mr-1.5" />
                Remove
              </AdminButton>
            )}
            {pendingFile && onPendingFileChange && (
              <AdminButton
                type="button"
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  onPendingFileChange(null);
                  if (inputRef.current) inputRef.current.value = "";
                }}
              >
                Clear selection
              </AdminButton>
            )}
          </div>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          void handleFileChange(file);
        }}
      />
    </div>
  );
}
