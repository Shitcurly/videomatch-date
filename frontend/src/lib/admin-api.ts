import { clearAdminAuthed, type AdminUser } from "@/lib/admin-auth";
import { formatValidationSummary } from "@/lib/validation-errors";

export class AdminApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;

  let res: Response;
  try {
    // Same-origin (proxied to the API); the httpOnly admin cookie rides along.
    res = await fetch(path, {
      ...options,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...options.headers,
      },
    });
  } catch {
    throw new AdminApiError(
      `Cannot reach the API. Is the backend running?`,
      0,
    );
  }

  const data = await res.json().catch(() => ({}));

  if (res.status === 401) {
    clearAdminAuthed();
    if (typeof window !== "undefined") {
      window.location.href = "/admin/login";
    }
  }

  if (!res.ok) {
    const errors = data.errors as Record<string, string[]> | undefined;
    const msg =
      formatValidationSummary(errors) ?? data.message ?? "Request failed";
    throw new AdminApiError(msg, res.status, errors);
  }

  return data as T;
}

export type DashboardOverview = {
  open_reports: number;
  open_appeals: number;
  pending_media_reviews: number;
  reports_today: number;
  new_users_today: number;
  suspended_users: number;
  banned_users: number;
  shadowbanned_users: number;
  sla_breaches: number;
  open_support_tickets: number;
  open_ai_flags: number;
  fraud_ip_clusters: number;
  rollup: {
    yesterday: KpiRollup | null;
    today: KpiRollup | null;
  };
  recent_activity: ActivityFeedItem[];
};

export type ActivityFeedItem = {
  id: number;
  actor_label: string | null;
  action: string;
  resource_type: string | null;
  resource_id: number | null;
  created_at: string;
};

export type KpiRollup = {
  date: string;
  active_users: number;
  new_users: number;
  matches_created: number;
  messages_sent: number;
  revenue_cents: number;
  reports_created: number;
};

export type SafetyReportRow = {
  id: number;
  reason: string;
  details: string | null;
  status: "open" | "reviewed" | "actioned" | "dismissed";
  priority: "P0" | "P1" | "P2" | "P3";
  conversation_id: number | null;
  internal_notes: string | null;
  reporter: { id: number; name: string; email: string } | null;
  reported: {
    id: number;
    name: string;
    email: string;
    status?: string;
  } | null;
  assigned_admin: { id: number; name: string } | null;
  reviewed_by_admin: { id: number; name: string } | null;
  created_at: string;
  reviewed_at: string | null;
  sla_due_at: string | null;
  sla_breached: boolean;
  case_number: string | null;
};

export type AdminUserRow = {
  id: number;
  name: string;
  email: string;
  status: "active" | "suspended" | "banned" | "shadowbanned";
  headline?: string | null;
  created_at: string;
  email_verified: boolean;
};

export type AdminUserSession = {
  id: number;
  device_name: string;
  last_used_at: string | null;
  created_at: string;
  expires_at: string | null;
};

export type AdminUserLoginEvent = {
  id: number;
  device_name: string | null;
  ip_address: string | null;
  logged_in_at: string;
};

export type AdminUserBooking = {
  id: number;
  status: string;
  amount_cents: number;
  currency: string;
  paid_at: string | null;
  themed_event_title?: string;
};

export type AdminUserReport = {
  id: number;
  reason: string;
  status: string;
  priority: string;
  reporter_name: string | null;
  created_at: string;
};

export type AdminUserDetail = AdminUserRow & {
  first_name: string | null;
  last_name: string | null;
  status_reason: string | null;
  suspended_until: string | null;
  country_code: string | null;
  timezone: string | null;
  profile: {
    headline: string | null;
    bio: string | null;
    completion_percent: number;
  } | null;
  stats: {
    reports_received: number;
    reports_filed: number;
    blocks_received: number;
  };
  sessions: AdminUserSession[];
  login_history: AdminUserLoginEvent[];
  bookings: AdminUserBooking[];
  reports_received_list: AdminUserReport[];
  verification: {
    avatar_status: string;
    intro_reel_status: string;
  };
  risk: UserRiskProfile;
  fraud_links: FraudLink[];
};

export type UserRiskProfile = {
  score: number;
  band: "low" | "medium" | "high" | "critical";
  signals: string[];
};

export type FraudLink = {
  user_id: number;
  name: string;
  email: string;
  status: string;
  shared_ips: string[];
  link_strength: number;
  last_seen_at: string | null;
};

export type SupportTicketRow = {
  id: number;
  ticket_number: string;
  subject: string;
  body: string;
  category: string;
  status: string;
  priority: string;
  created_at: string;
  resolved_at: string | null;
  user: { id: number; name: string; email: string; status?: string } | null;
  assigned_admin: { id: number; name: string } | null;
  replies?: Array<{
    id: number;
    body: string;
    is_internal: boolean;
    admin_name: string | null;
    created_at: string;
  }>;
};

export type AiModerationFlagRow = {
  id: number;
  message_id: number;
  conversation_id: number;
  flag_type: string;
  score: number;
  status: string;
  signals: string[];
  snippet: string | null;
  created_at: string;
  user: { id: number; name: string; email: string; status?: string } | null;
};

export type FraudCluster = {
  ip_address: string;
  user_count: number;
  users: Array<{ id: number; name: string; email: string }>;
};

export type AdminThemedEventRow = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  category: string | null;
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
  image_url: string | null;
  upcoming_occurrences: number;
  next_occurrence_at: string | null;
};

export type AdminThemedEventOccurrence = {
  id: number;
  themed_event_id: number;
  starts_at: string | null;
  ends_at: string | null;
  starts_at_label: string;
  seats_total: number;
  seats_booked: number;
  seats_available: number;
  status: string;
  room_phase: "lobby" | "live" | "ended";
  meeting_url: string | null;
  video_provider: string | null;
  video_room_name: string | null;
};

export type AdminThemedEventDetail = {
  themed_event: AdminThemedEventRow;
  occurrences: AdminThemedEventOccurrence[];
};

export type ThemedEventFormPayload = {
  title: string;
  slug?: string;
  description?: string;
  category?: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  timezone: string;
  state?: string;
  city?: string;
  postal_code?: string;
  price_cents: number;
  capacity: number;
  is_active?: boolean;
};

export type ModerationCaseRow = {
  id: number;
  case_number: string;
  type: string;
  status: string;
  priority: string;
  summary: string | null;
  subject: { id: number; name: string; email: string; status: string } | null;
  reporter: { id: number; name: string; email: string } | null;
  assigned_admin: { id: number; name: string } | null;
  created_at: string;
  sla_due_at: string | null;
  sla_breached: boolean;
};

export type BillingPaymentRow = {
  id: number;
  status: string;
  amount_cents: number;
  currency: string;
  paid_at: string | null;
  stripe_payment_intent_id: string | null;
  user: { id: number; name: string; email: string } | null;
  themed_event_title?: string;
  occurrence_starts_at?: string;
};

export type AuditLogRow = {
  id: number;
  actor_type: string;
  actor_label: string | null;
  action: string;
  resource_type: string | null;
  resource_id: number | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

export type ReportMessage = {
  id: number;
  user_id: number;
  sender_name: string;
  body: string;
  type: string;
  attachment: { url: string; mime: string } | null;
  created_at: string;
};

export type MediaReviewItem = {
  id: number;
  type: "avatar" | "photo" | "intro_reel" | "message_image";
  user: { id: number; name: string; email: string };
  url: string | null;
  review_status: string;
  conversation_id?: number;
  source?: string;
  updated_at: string;
};

export type MediaReviewHistoryItem = {
  id: number;
  actor: string | null;
  media_type: string | null;
  media_id: number | null;
  decision: string | null;
  created_at: string | null;
};

export type AppealRow = {
  id: number;
  reason: string;
  status: "open" | "approved" | "denied";
  admin_notes: string | null;
  user: {
    id: number;
    name: string;
    email: string;
    status: string;
    status_reason: string | null;
  } | null;
  created_at: string;
  resolved_at: string | null;
};

export type LoginResponse =
  | { mfa_required: true; mfa_token: string; message: string }
  | { mfa_required: false; token: string; admin: AdminUser; message: string };

async function publicRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    // Same-origin so the Set-Cookie from admin login is stored; credentials
    // "include" is required for the browser to persist it.
    res = await fetch(path, {
      ...options,
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    throw new AdminApiError(`Cannot reach the API. Is the backend running?`, 0);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors = data.errors as Record<string, string[]> | undefined;
    throw new AdminApiError(
      formatValidationSummary(errors) ?? data.message ?? "Request failed",
      res.status,
      errors,
    );
  }
  return data as T;
}

export const adminApi = {
  login: (email: string, password: string) =>
    publicRequest<LoginResponse>("/api/v1/admin/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  verifyMfa: (mfaToken: string, code: string) =>
    publicRequest<{ token: string; admin: AdminUser }>("/api/v1/admin/auth/mfa", {
      method: "POST",
      body: JSON.stringify({ mfa_token: mfaToken, code }),
    }),

  mfaSetup: () =>
    request<{ secret: string; provisioning_uri: string; totp_enabled: boolean }>(
      "/api/v1/admin/auth/mfa/setup",
    ),

  enableMfa: (code: string) =>
    request<{ message: string }>("/api/v1/admin/auth/mfa/enable", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),

  disableMfa: (code: string) =>
    request<{ message: string }>("/api/v1/admin/auth/mfa/disable", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),

  me: () => request<{ admin: AdminUser }>("/api/v1/admin/auth/me"),

  overview: () =>
    request<{ data: DashboardOverview }>("/api/v1/admin/dashboard/overview"),

  listReports: (params?: { status?: string; priority?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.priority) qs.set("priority", params.priority);
    const query = qs.toString();
    return request<{ data: SafetyReportRow[] }>(
      `/api/v1/admin/moderation/reports${query ? `?${query}` : ""}`,
    );
  },

  getReport: (id: number) =>
    request<{ data: SafetyReportRow }>(`/api/v1/admin/moderation/reports/${id}`),

  updateReport: (
    id: number,
    body: Partial<{
      status: SafetyReportRow["status"];
      priority: SafetyReportRow["priority"];
      internal_notes: string | null;
    }>,
  ) =>
    request<{ data: SafetyReportRow }>(`/api/v1/admin/moderation/reports/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  assignReport: (id: number) =>
    request<{ data: SafetyReportRow }>(
      `/api/v1/admin/moderation/reports/${id}/assign`,
      { method: "POST" },
    ),

  getReportMessages: (id: number) =>
    request<{ data: ReportMessage[] }>(
      `/api/v1/admin/moderation/reports/${id}/messages`,
    ),

  listMediaReviews: (status = "pending") =>
    request<{
      data: {
        avatars: MediaReviewItem[];
        photos: MediaReviewItem[];
        intro_reels: MediaReviewItem[];
        message_images: MediaReviewItem[];
        history: MediaReviewHistoryItem[];
      };
      meta: { total: number };
    }>(`/api/v1/admin/moderation/media?status=${status}`),

  decideMedia: (
    type: "avatar" | "photo" | "intro_reel" | "message_image",
    id: number,
    decision: "approved" | "rejected",
  ) =>
    request(`/api/v1/admin/moderation/media/${type}/${id}`, {
      method: "POST",
      body: JSON.stringify({ decision }),
    }),

  listAppeals: (status = "open") =>
    request<{ data: AppealRow[] }>(`/api/v1/admin/appeals?status=${status}`),

  resolveAppeal: (
    id: number,
    body: { decision: "approved" | "denied"; admin_notes?: string },
  ) =>
    request<{ data: AppealRow }>(`/api/v1/admin/appeals/${id}/resolve`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  searchUsers: (q?: string, status?: string) => {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (status) qs.set("status", status);
    const query = qs.toString();
    return request<{ data: AdminUserRow[] }>(
      `/api/v1/admin/users${query ? `?${query}` : ""}`,
    );
  },

  getUser: (id: number) =>
    request<{ data: AdminUserDetail }>(`/api/v1/admin/users/${id}`),

  updateUserStatus: (
    id: number,
    body: {
      status: "active" | "suspended" | "banned" | "shadowbanned";
      reason?: string;
      suspended_until?: string;
    },
  ) =>
    request<{ data: AdminUserDetail }>(`/api/v1/admin/users/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  auditLogs: (params?: { resource_type?: string; resource_id?: number }) => {
    const qs = new URLSearchParams();
    if (params?.resource_type) qs.set("resource_type", params.resource_type);
    if (params?.resource_id) qs.set("resource_id", String(params.resource_id));
    const query = qs.toString();
    return request<{ data: AuditLogRow[] }>(
      `/api/v1/admin/audit/logs${query ? `?${query}` : ""}`,
    );
  },

  listCases: (params?: { status?: string; priority?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.priority) qs.set("priority", params.priority);
    const query = qs.toString();
    return request<{ data: ModerationCaseRow[] }>(
      `/api/v1/admin/moderation/cases${query ? `?${query}` : ""}`,
    );
  },

  escalateCase: (id: number) =>
    request<{ data: ModerationCaseRow }>(
      `/api/v1/admin/moderation/cases/${id}/escalate`,
      { method: "POST" },
    ),

  listPayments: (params?: { status?: string; user_id?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.user_id) qs.set("user_id", String(params.user_id));
    const query = qs.toString();
    return request<{ data: BillingPaymentRow[] }>(
      `/api/v1/admin/billing/payments${query ? `?${query}` : ""}`,
    );
  },

  refundPayment: (id: number) =>
    request<{ message: string }>(`/api/v1/admin/billing/payments/${id}/refund`, {
      method: "POST",
    }),

  listSupportTickets: (status = "open") =>
    request<{ data: SupportTicketRow[] }>(`/api/v1/admin/support/tickets?status=${status}`),

  getSupportTicket: (id: number) =>
    request<{ data: SupportTicketRow }>(`/api/v1/admin/support/tickets/${id}`),

  updateSupportTicket: (
    id: number,
    body: Partial<{ status: string; priority: string }>,
  ) =>
    request<{ data: SupportTicketRow }>(`/api/v1/admin/support/tickets/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  assignSupportTicket: (id: number) =>
    request<{ data: SupportTicketRow }>(`/api/v1/admin/support/tickets/${id}/assign`, {
      method: "POST",
    }),

  replySupportTicket: (id: number, body: string, isInternal = false) =>
    request<{ data: SupportTicketRow }>(`/api/v1/admin/support/tickets/${id}/reply`, {
      method: "POST",
      body: JSON.stringify({ body, is_internal: isInternal }),
    }),

  listAiFlags: (status = "open") =>
    request<{ data: AiModerationFlagRow[] }>(
      `/api/v1/admin/moderation/ai-flags?status=${status}`,
    ),

  decideAiFlag: (id: number, decision: "reviewed" | "dismissed" | "actioned") =>
    request<{ data: AiModerationFlagRow }>(
      `/api/v1/admin/moderation/ai-flags/${id}/decide`,
      { method: "POST", body: JSON.stringify({ decision }) },
    ),

  listFraudClusters: () =>
    request<{ data: FraudCluster[] }>("/api/v1/admin/fraud/clusters"),

  listThemedEvents: () => request<{ data: AdminThemedEventRow[] }>("/api/v1/admin/themed-events"),

  getThemedEvent: (id: number) =>
    request<{ data: AdminThemedEventDetail }>(`/api/v1/admin/themed-events/${id}`),

  createThemedEvent: (body: ThemedEventFormPayload) =>
    request<{ message: string; data: AdminThemedEventRow }>("/api/v1/admin/themed-events", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateThemedEvent: (id: number, body: Partial<ThemedEventFormPayload>) =>
    request<{ data: AdminThemedEventRow }>(`/api/v1/admin/themed-events/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  uploadThemedEventImage: (id: number, file: File) => {
    const form = new FormData();
    form.append("image", file);
    return request<{ message: string; data: AdminThemedEventRow }>(
      `/api/v1/admin/themed-events/${id}/image`,
      { method: "POST", body: form },
    );
  },

  removeThemedEventImage: (id: number) =>
    request<{ message: string; data: AdminThemedEventRow }>(
      `/api/v1/admin/themed-events/${id}/image`,
      { method: "DELETE" },
    ),

  deleteThemedEvent: (id: number) =>
    request<{ message: string }>(`/api/v1/admin/themed-events/${id}`, {
      method: "DELETE",
    }),

  syncAllThemedEventOccurrences: () =>
    request<{ message: string; generated: number }>(
      "/api/v1/admin/themed-events/sync-occurrences",
      { method: "POST" },
    ),

  syncThemedEventOccurrences: (id: number) =>
    request<{ message: string; generated: number }>(
      `/api/v1/admin/themed-events/${id}/sync-occurrences`,
      { method: "POST" },
    ),

  updateThemedEventOccurrence: (
    id: number,
    body: Partial<{
      status: string;
      seats_total: number;
      meeting_url: string | null;
      video_provider: string | null;
      video_room_name: string | null;
    }>,
  ) =>
    request<{ data: AdminThemedEventOccurrence }>(`/api/v1/admin/themed-event-occurrences/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};
