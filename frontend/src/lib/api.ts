import { clearAuthed } from "@/lib/auth";
import { formatValidationSummary } from "@/lib/validation-errors";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

type RequestOptions = RequestInit & { auth?: boolean };

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = true, headers, ...rest } = options;

  let res: Response;
  try {
    // Same-origin (proxied to the API in next.config.ts); the httpOnly auth
    // cookie rides along via credentials: "include".
    res = await fetch(path, {
      ...rest,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(rest.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
    });
  } catch {
    throw new ApiError(
      `Cannot reach the API. Is the backend running?`,
      0,
    );
  }

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && auth) {
    clearAuthed();
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }

  if (!res.ok) {
    const errors = data.errors as Record<string, string[]> | undefined;
    const msg =
      formatValidationSummary(errors) ??
      data.message ??
      "Request failed";
    throw new ApiError(msg, res.status, errors);
  }

  return data as T;
}

export type ProfileSectionKey =
  | "appearance"
  | "education"
  | "personality"
  | "skills";

export type CompletionSection = {
  label: string;
  weight: number;
  complete: boolean;
};

export type AuthUser = {
  id: number;
  name: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  country_code: string | null;
  ethnicity_slug: string | null;
  timezone: string | null;
  state: string | null;
  city: string | null;
  postal_code: string | null;
  has_google: boolean;
  has_password_login: boolean;
  email_verified: boolean;
  membership_tier: "guest" | "member" | "atelier";
  membership_tier_label: string;
  avatar_url: string | null;
};

export type ProfilePhoto = {
  id: number;
  url: string;
  is_primary: boolean;
  review_status: string;
};

export type ProfileData = {
  user: {
    id: number;
    name: string;
    first_name: string | null;
    last_name: string | null;
    email: string;
    country_code: string | null;
    ethnicity_slug: string | null;
    timezone: string | null;
    state: string | null;
    city: string | null;
    postal_code: string | null;
  };
  profile: {
    headline: string | null;
    bio: string | null;
    birth_date: string | null;
    age: number | null;
    gender: string | null;
    seeking_genders: string[];
    pref_age_min: number | null;
    pref_age_max: number | null;
    avatar_url: string | null;
    photos: ProfilePhoto[];
    appearance: Record<string, string>;
    education: Record<string, string>;
    personality: Record<string, string>;
    skills: Record<string, string>;
    completion_percent: number;
  } | null;
  intro_reel: {
    source: string;
    status: string;
    status_message: string | null;
    external_url: string | null;
    video_url: string | null;
    duration_seconds: number | null;
  } | null;
  completion: {
    percent: number;
    sections: Record<string, CompletionSection>;
  };
};

export type ThemedEvent = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  category: string | null;
  image_url: string | null;
  schedule_label: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  timezone: string;
  state: string | null;
  city: string | null;
  postal_code: string | null;
  price_cents: number;
  price_formatted: string;
  capacity: number;
  is_active: boolean;
};

export type ThemedEventOccurrence = {
  id: number;
  themed_event_id: number;
  starts_at: string;
  ends_at: string;
  starts_at_label: string;
  seats_total: number;
  seats_available: number;
  status: string;
  room_phase: "lobby" | "live" | "ended";
  is_bookable: boolean;
  meeting_url: string | null;
  price_cents: number;
  price_formatted: string;
};

export type Booking = {
  id: number;
  status: string;
  amount_cents: number;
  amount_formatted: string;
  currency: string;
  paid_at: string | null;
  card_brand: string | null;
  card_last4: string | null;
  card_exp_month: number | null;
  card_exp_year: number | null;
  card_display: string | null;
  themed_event: ThemedEvent | null;
  occurrence: ThemedEventOccurrence | null;
};

export type MembershipPlan = {
  tier: "member" | "atelier";
  label: string;
  amount_cents: number;
  price_formatted: string;
};

export type MembershipStatus = {
  tier: "guest" | "member" | "atelier";
  tier_label: string;
  is_paid: boolean;
  stripe_enabled: boolean;
  plans: MembershipPlan[];
  subscription: {
    status: string;
    tier: string;
    current_period_end: string | null;
    cancelled_at: string | null;
  } | null;
};

export const api = {
  logout: () =>
    request<{ message: string }>("/api/v1/auth/logout", { method: "POST" }),

  getMe: () => request<{ user: AuthUser }>("/api/v1/auth/me"),
  subscribePush: (payload: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  }) =>
    request<{ message: string }>("/api/v1/push/subscribe", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  unsubscribePush: (endpoint: string) =>
    request<{ message: string }>("/api/v1/push/subscribe", {
      method: "DELETE",
      body: JSON.stringify({ endpoint }),
    }),
  getPushConfig: () =>
    request<{ enabled: boolean; public_key: string | null }>(
      "/api/v1/push/config",
    ),
  resendVerificationEmail: () =>
    request<{ message: string }>("/api/v1/auth/email/verification-notification", {
      method: "POST",
    }),
  requestOtp: (email: string) =>
    request<{ message: string }>("/api/v1/auth/otp/request", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ email }),
    }),
  verifyOtp: (email: string, code: string) =>
    request<{
      message: string;
      user: AuthUser;
      needs_onboarding?: boolean;
      token: string;
    }>("/api/v1/auth/otp/verify", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ email, code }),
    }),
  forgotPassword: (email: string) =>
    request<{ message: string }>("/api/v1/auth/password/forgot", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ email }),
    }),
  resetPassword: (payload: {
    token: string;
    email: string;
    password: string;
    password_confirmation: string;
  }) =>
    request<{ message: string }>("/api/v1/auth/password/reset", {
      method: "POST",
      auth: false,
      body: JSON.stringify(payload),
    }),

  getProfile: () => request<{ data: ProfileData }>("/api/v1/profile"),
  updateProfile: (body: Record<string, unknown>) =>
    request<{ data: ProfileData; message: string }>("/api/v1/profile", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  updateLocation: (body: {
    timezone?: string | null;
    state?: string | null;
    city?: string | null;
    postal_code?: string | null;
  }) =>
    request<{ data: ProfileData; message: string }>("/api/v1/profile/location", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  updateSection: (section: ProfileSectionKey, data: Record<string, string>) =>
    request<{ data: ProfileData; message: string }>(
      `/api/v1/profile/sections/${section}`,
      { method: "PATCH", body: JSON.stringify({ data }) },
    ),
  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append("avatar", file);
    return request<{ data: ProfileData; message: string }>("/api/v1/profile/avatar", {
      method: "POST",
      body: form,
    });
  },
  getPhotos: () =>
    request<{ data: ProfilePhoto[]; meta: { max: number } }>("/api/v1/profile/photos"),
  uploadPhoto: (file: File) => {
    const form = new FormData();
    form.append("photo", file);
    return request<{ data: ProfilePhoto[]; message: string }>("/api/v1/profile/photos", {
      method: "POST",
      body: form,
    });
  },
  setPrimaryPhoto: (id: number) =>
    request<{ data: ProfilePhoto[]; message: string }>(
      `/api/v1/profile/photos/${id}/primary`,
      { method: "PATCH" },
    ),
  deletePhoto: (id: number) =>
    request<{ data: ProfilePhoto[]; message: string }>(`/api/v1/profile/photos/${id}`, {
      method: "DELETE",
    }),
  uploadIntroReel: (file: File) => {
    const form = new FormData();
    form.append("video", file);
    return request<{ data: unknown; message: string }>("/api/v1/intro-reel", {
      method: "POST",
      body: form,
    });
  },
  saveIntroReelUrl: (external_url: string) =>
    request<{ data: unknown; message: string }>("/api/v1/intro-reel", {
      method: "POST",
      body: JSON.stringify({ external_url }),
    }),
  deleteIntroReel: () =>
    request<{ message: string }>("/api/v1/intro-reel", { method: "DELETE" }),

  getThemedEvents: (params?: {
    category?: string;
    day?: number;
    timezone?: string;
    state?: string;
    city?: string;
    postal_code?: string;
  }) => {
    const q = new URLSearchParams();
    if (params?.category) q.set("category", params.category);
    if (params?.day !== undefined) q.set("day", String(params.day));
    if (params?.timezone) q.set("timezone", params.timezone);
    if (params?.state) q.set("state", params.state);
    if (params?.city) q.set("city", params.city);
    if (params?.postal_code) q.set("postal_code", params.postal_code);
    const query = q.toString() ? `?${q}` : "";
    return request<{ data: ThemedEvent[] }>(`/api/v1/themed-events${query}`, { auth: false });
  },
  getTimezones: () =>
    request<{ data: Array<{ id: number; iana: string; label: string; offset: string }> }>(
      "/api/v1/reference/timezones",
      { auth: false },
    ),
  getThemedEvent: (slug: string) =>
    request<{ data: { themed_event: ThemedEvent; occurrences: ThemedEventOccurrence[] } }>(
      `/api/v1/themed-events/${slug}`,
      { auth: false },
    ),
  getPaymentConfig: () =>
    request<{
      data: {
        stripe_enabled: boolean;
        publishable_key: string | null;
        currency: string;
        provider: "stripe_checkout" | "dev_mode";
        message: string;
      };
    }>("/api/v1/payments/config", { auth: false }),
  getBookings: () => request<{ data: Booking[] }>("/api/v1/bookings"),
  checkout: (occurrence_id: number) =>
    request<{
      message: string;
      data: Booking;
      client_secret: string | null;
      publishable_key: string | null;
      dev_mode: boolean;
    }>("/api/v1/bookings/checkout", {
      method: "POST",
      body: JSON.stringify({ occurrence_id }),
    }),
  confirmBookingPayment: (payment_intent_id: string) =>
    request<{ data: Booking }>("/api/v1/bookings/confirm", {
      method: "POST",
      body: JSON.stringify({ payment_intent_id }),
    }),
  cancelBooking: (id: number) =>
    request<{ message: string }>(`/api/v1/bookings/${id}`, { method: "DELETE" }),

  getMembership: () =>
    request<{ data: MembershipStatus }>("/api/v1/membership"),
  checkoutMembership: (tier: "member" | "atelier") =>
    request<{
      message: string;
      checkout_url: string | null;
      dev_mode: boolean;
      data?: MembershipStatus;
    }>("/api/v1/membership/checkout", {
      method: "POST",
      body: JSON.stringify({ tier }),
    }),
  confirmMembership: (session_id: string) =>
    request<{ data: MembershipStatus }>("/api/v1/membership/confirm", {
      method: "POST",
      body: JSON.stringify({ session_id }),
    }),
  openMembershipPortal: () =>
    request<{ portal_url: string }>("/api/v1/membership/portal", { method: "POST" }),

  getDiscoverToday: () =>
    request<{ data: DiscoverProfile[]; meta: { limit: number; remaining: number } }>(
      "/api/v1/discover/today",
    ),
  discoverAction: (targetId: number, action: "curious" | "not_now") =>
    request<{
      message: string;
      match: { matched: boolean; match_id: number; conversation_id: number } | null;
    }>(`/api/v1/discover/${targetId}/action`, {
      method: "POST",
      body: JSON.stringify({ action }),
    }),

  getMatches: () => request<{ data: UserMatch[] }>("/api/v1/matches"),
  getLikes: () =>
    request<{ data: DiscoverProfile[]; meta: { count: number } }>(
      "/api/v1/discover/likes",
    ),

  getConversations: (opts?: { q?: string }) => {
    const q = new URLSearchParams();
    if (opts?.q?.trim()) q.set("q", opts.q.trim());
    const query = q.toString() ? `?${q.toString()}` : "";
    return request<{ data: Conversation[] }>(`/api/v1/conversations${query}`);
  },
  getConversation: (id: number) =>
    request<{ data: ConversationDetail }>(`/api/v1/conversations/${id}`),
  markConversationRead: (id: number) =>
    request<{ message: string }>(`/api/v1/conversations/${id}/read`, {
      method: "POST",
    }),
  sendAttachment: (id: number, file: File, caption?: string) => {
    const form = new FormData();
    form.append("file", file);
    if (caption) form.append("caption", caption);
    return request<{ data: Message }>(`/api/v1/conversations/${id}/attachments`, {
      method: "POST",
      body: form,
    });
  },

  getMessages: (
    id: number,
    opts?: {
      sinceId?: number;
      beforeId?: number;
      limit?: number;
      markRead?: boolean;
    },
  ) => {
    const q = new URLSearchParams();
    if (opts?.sinceId) q.set("since_id", String(opts.sinceId));
    if (opts?.beforeId) q.set("before_id", String(opts.beforeId));
    if (opts?.limit) q.set("limit", String(opts.limit));
    if (opts?.markRead === false) q.set("mark_read", "0");
    const query = q.toString() ? `?${q.toString()}` : "";
    return request<{ data: Message[]; meta?: { has_more: boolean } }>(
      `/api/v1/conversations/${id}/messages${query}`,
    );
  },
  sendMessage: (
    id: number,
    body: string,
    opts?: {
      replyToMessageId?: number;
      clientMessageId?: string;
      type?: "text" | "rich_text" | "gif";
      payload?: Record<string, unknown> | null;
    },
  ) =>
    request<{ data: Message }>(`/api/v1/conversations/${id}/messages`, {
      method: "POST",
      body: JSON.stringify({
        body,
        type: opts?.type ?? "text",
        payload: opts?.payload ?? null,
        reply_to_message_id: opts?.replyToMessageId ?? null,
        client_message_id: opts?.clientMessageId ?? null,
      }),
    }),
  trendingGiphy: (opts?: { offset?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (opts?.offset != null) q.set("offset", String(opts.offset));
    if (opts?.limit != null) q.set("limit", String(opts.limit));
    const query = q.toString() ? `?${q.toString()}` : "";
    return request<{
      data: Array<{
        id: string;
        title: string;
        preview_url: string;
        url: string;
        width: number;
        height: number;
      }>;
      meta?: {
        offset: number;
        total_count: number;
        count: number;
        source?: string;
      };
    }>(`/api/v1/giphy/trending${query}`);
  },
  searchGiphy: (opts: { q: string; offset?: number; limit?: number }) => {
    const q = new URLSearchParams({ q: opts.q });
    if (opts.offset != null) q.set("offset", String(opts.offset));
    if (opts.limit != null) q.set("limit", String(opts.limit));
    return request<{
      data: Array<{
        id: string;
        title: string;
        preview_url: string;
        url: string;
        width: number;
        height: number;
      }>;
      meta?: {
        offset: number;
        total_count: number;
        count: number;
        source?: string;
      };
    }>(`/api/v1/giphy/search?${q.toString()}`);
  },
  updateMessage: (conversationId: number, messageId: number, body: string) =>
    request<{ data: Message }>(
      `/api/v1/conversations/${conversationId}/messages/${messageId}`,
      { method: "PATCH", body: JSON.stringify({ body }) },
    ),
  deleteMessage: (conversationId: number, messageId: number) =>
    request<{ data: Message }>(
      `/api/v1/conversations/${conversationId}/messages/${messageId}`,
      { method: "DELETE" },
    ),
  reactToMessage: (id: number, messageId: number, emoji: string) =>
    request<{ data: Message }>(
      `/api/v1/conversations/${id}/messages/${messageId}/react`,
      { method: "POST", body: JSON.stringify({ emoji }) },
    ),
  closeConversation: (id: number, body?: string) =>
    request<{ message: string }>(`/api/v1/conversations/${id}/close`, {
      method: "POST",
      body: JSON.stringify(body ? { body } : {}),
    }),
  getStarters: (id: number) =>
    request<{ data: string[] }>(`/api/v1/conversations/${id}/starters`),
  getSuggestions: (id: number) =>
    request<{ data: string[] }>(`/api/v1/conversations/${id}/suggestions`),
  getConversationMedia: (id: number) =>
    request<{ data: Message[] }>(`/api/v1/conversations/${id}/media`),
  pinConversation: (id: number) =>
    request<{ message: string; is_pinned: boolean }>(`/api/v1/conversations/${id}/pin`, {
      method: "POST",
    }),
  unpinConversation: (id: number) =>
    request<{ message: string; is_pinned: boolean }>(`/api/v1/conversations/${id}/pin`, {
      method: "DELETE",
    }),
  getMeetLinks: (conversationId: number) =>
    request<{ data: MeetLink[] }>(`/api/v1/conversations/${conversationId}/meet-links`),
  createMeetLink: (
    conversationId: number,
    payload: {
      url?: string;
      meeting_code?: string;
      expires_in_minutes?: number;
      notify_message?: string;
    },
  ) =>
    request<{ data: MeetLink; chat_message: Message }>(
      `/api/v1/conversations/${conversationId}/meet-links`,
      { method: "POST", body: JSON.stringify(payload) },
    ),
  joinMeetLink: (conversationId: number, linkId: number) =>
    request<{
      data: { provider: "daily"; room_url: string; token: string };
    }>(`/api/v1/conversations/${conversationId}/meet-links/${linkId}/join`, {
      method: "POST",
    }),
  revokeMeetLink: (conversationId: number, linkId: number) =>
    request<{ message: string }>(
      `/api/v1/conversations/${conversationId}/meet-links/${linkId}`,
      { method: "DELETE" },
    ),

  getThemedEventRoom: (occurrenceId: number) =>
    request<{ data: ThemedEventRoom }>(`/api/v1/themed-event-rooms/${occurrenceId}`),
  getThemedEventVideo: (occurrenceId: number) =>
    request<{
      data: { provider: string; room_url: string; token: string | null } | null;
      message?: string;
    }>(`/api/v1/themed-event-rooms/${occurrenceId}/video`),
  themedEventRoomInterest: (occurrenceId: number, target_id: number) =>
    request<{
      message: string;
      mutual: boolean;
      match: { match_id: number; conversation_id: number } | null;
    }>(`/api/v1/themed-event-rooms/${occurrenceId}/interest`, {
      method: "POST",
      body: JSON.stringify({ target_id }),
    }),

  getBlockedUsers: () =>
    request<{
      data: { user_id: number; first_name: string; blocked_at: string }[];
    }>("/api/v1/safety/blocks"),
  getBlockStatus: (userId: number) =>
    request<{ blocked_by_me: boolean; has_blocked_me: boolean }>(
      `/api/v1/safety/block/${userId}/status`,
    ),
  blockUser: (userId: number) =>
    request<{ message: string }>("/api/v1/safety/block", {
      method: "POST",
      body: JSON.stringify({ user_id: userId }),
    }),
  unblockUser: (userId: number) =>
    request<{ message: string }>(`/api/v1/safety/block/${userId}`, {
      method: "DELETE",
    }),
    reportUser: (payload: {
    user_id: number;
    reason: string;
    details?: string;
    conversation_id?: number;
  }) =>
    request<{ message: string }>("/api/v1/safety/report", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  submitSupportTicket: (payload: {
    subject: string;
    body: string;
    category?: string;
  }) =>
    request<{
      message: string;
      data: { id: number; ticket_number: string; status: string };
    }>("/api/v1/support/tickets", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getSupportTickets: () =>
    request<{ data: SupportTicketSummary[] }>("/api/v1/support/tickets"),

  getSupportTicket: (id: number) =>
    request<{ data: SupportTicketDetail }>(`/api/v1/support/tickets/${id}`),

  getNotifications: () =>
    request<{ data: AppNotificationItem[]; unread_count: number }>("/api/v1/notifications"),
  markNotificationRead: (id: string) =>
    request<{ message: string; unread_count: number }>(`/api/v1/notifications/${id}/read`, {
      method: "PATCH",
    }),
  markAllNotificationsRead: () =>
    request<{ message: string; unread_count: number }>("/api/v1/notifications/read-all", {
      method: "PATCH",
    }),
  deleteNotification: (id: string) =>
    request<{ message: string; unread_count: number }>(`/api/v1/notifications/${id}`, {
      method: "DELETE",
    }),
  clearAllNotifications: () =>
    request<{ message: string; unread_count: number }>("/api/v1/notifications", {
      method: "DELETE",
    }),
};

export type SupportTicketSummary = {
  id: number;
  ticket_number: string;
  subject: string;
  body: string;
  category: string;
  status: string;
  priority: string;
  created_at: string | null;
  resolved_at: string | null;
};

export type SupportTicketDetail = SupportTicketSummary & {
  replies: {
    id: number;
    body: string;
    admin_name: string | null;
    created_at: string | null;
  }[];
};

export type AppNotificationItem = {
  id: string;
  type: "match" | "meet_link" | "message" | "interest" | "support" | "reaction" | "event_reminder";
  title: string;
  body: string;
  href: string | null;
  meta: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
};

export type DiscoverProfile = {
  id: number;
  first_name: string;
  age?: number | null;
  headline: string | null;
  bio: string | null;
  avatar_url: string | null;
  photos?: { id: number; url: string; is_primary: boolean }[];
  completion_percent: number;
  intro_reel: {
    video_url: string | null;
    external_url: string | null;
    source: string;
  } | null;
  reasons: string[];
};

export type UserMatch = {
  id: number;
  source: string;
  matched_at: string;
  conversation_id: number | null;
  has_messages?: boolean;
  other_user: DiscoverProfile;
};

export type Conversation = {
  id: number;
  is_pinned?: boolean;
  closed_at: string | null;
  match_source: "discover" | "themed_event" | string;
  matched_at: string;
  your_turn: boolean;
  other_user: {
    id: number;
    first_name: string;
    headline: string | null;
    avatar_url: string | null;
  };
  last_message: {
    body: string;
    type: string;
    user_id: number;
    created_at: string;
  } | null;
  unread_count: number;
};

export type ConversationDetail = Conversation & {
  message_count: number;
  other_user: DiscoverProfile;
  viewer?: {
    id: number;
    first_name: string | null;
    avatar_url: string | null;
  };
  conversation_health: {
    label: string;
    tone: "warm" | "cool" | "muted";
  };
};

export type MeetLink = {
  id: number;
  conversation_id: number;
  provider: "daily" | "google";
  room_name: string | null;
  url: string;
  meeting_code: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  is_active: boolean;
  is_mine: boolean;
  created_by_user_id: number;
  created_at: string;
};

export type MessageAttachment = {
  url: string;
  mime: string | null;
  name: string | null;
  size: number | null;
};

export type MessageReaction = {
  emoji: string;
  count: number;
  reacted: boolean;
};

export type MessageReplyContext = {
  id: number;
  user_id: number;
  type: string;
  preview: string;
};

export type Message = {
  id: number;
  client_message_id?: string | null;
  user_id: number;
  body: string;
  payload?: Record<string, unknown> | null;
  type: string;
  is_mine: boolean;
  read_at: string | null;
  edited_at?: string | null;
  deleted_at?: string | null;
  created_at: string;
  meet_link?: MeetLink;
  attachment?: MessageAttachment | null;
  reactions?: MessageReaction[];
  reply_to?: MessageReplyContext | null;
};

export type ThemedEventRoomParticipant = DiscoverProfile & {
  gender: string | null;
  ethnicity_slug: string | null;
  timezone: string | null;
  state: string | null;
  city: string | null;
  postal_code: string | null;
  appearance: Record<string, string>;
  education: Record<string, string>;
  personality: Record<string, string>;
  skills: Record<string, string>;
  you_interested: boolean;
  interested_in_you: boolean;
  mutual: boolean;
};

export type ThemedEventRoom = {
  occurrence: {
    id: number;
    starts_at: string;
    ends_at: string;
    starts_at_label: string;
    meeting_url: string | null;
    video_provider: string | null;
    video_room_name: string | null;
    status: "lobby" | "live" | "ended";
  };
  video_available: boolean;
  themed_event: { title: string; slug: string; image_url: string | null };
  participants: ThemedEventRoomParticipant[];
  your_interests: number[];
};
