export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "VideoMatch";

/** Bump when replacing public/media/logo-mark.png so browsers pick up the new file. */
export const LOGO_MARK_VERSION = "3";

export const LOGO_MARK_SRC = `/media/logo-mark.png?v=${LOGO_MARK_VERSION}`;
