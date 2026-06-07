import { API_URL } from "@/lib/utils";
import { clearToken, getToken } from "@/lib/auth";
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
  const token = auth ? getToken() : null;

  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      Accept: "application/json",
      ...(rest.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && auth) {
    clearToken();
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
  };
  profile: {
    headline: string | null;
    bio: string | null;
    birth_date: string | null;
    gender: string | null;
    avatar_url: string | null;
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

export type Salon = {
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
  price_cents: number;
  price_formatted: string;
  capacity: number;
  is_active: boolean;
};

export type SalonOccurrence = {
  id: number;
  salon_id: number;
  starts_at: string;
  ends_at: string;
  starts_at_label: string;
  seats_total: number;
  seats_available: number;
  status: string;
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
  salon: Salon | null;
  occurrence: SalonOccurrence | null;
};

export const api = {
  logout: () =>
    request<{ message: string }>("/api/v1/auth/logout", { method: "POST" }),

  getProfile: () => request<{ data: ProfileData }>("/api/v1/profile"),
  updateProfile: (body: Record<string, unknown>) =>
    request<{ data: ProfileData; message: string }>("/api/v1/profile", {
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

  getSalons: (params?: { category?: string; day?: number }) => {
    const q = new URLSearchParams();
    if (params?.category) q.set("category", params.category);
    if (params?.day !== undefined) q.set("day", String(params.day));
    const query = q.toString() ? `?${q}` : "";
    return request<{ data: Salon[] }>(`/api/v1/salons${query}`, { auth: false });
  },
  getSalon: (slug: string) =>
    request<{ data: { salon: Salon; occurrences: SalonOccurrence[] } }>(
      `/api/v1/salons/${slug}`,
      { auth: false },
    ),
  getBookings: () => request<{ data: Booking[] }>("/api/v1/bookings"),
  checkout: (occurrence_id: number) =>
    request<{
      message: string;
      data: Booking;
      checkout_url: string | null;
      dev_mode: boolean;
    }>("/api/v1/bookings/checkout", {
      method: "POST",
      body: JSON.stringify({ occurrence_id }),
    }),
  confirmBooking: (session_id: string) =>
    request<{ data: Booking }>("/api/v1/bookings/confirm", {
      method: "POST",
      body: JSON.stringify({ session_id }),
    }),
  cancelBooking: (id: number) =>
    request<{ message: string }>(`/api/v1/bookings/${id}`, { method: "DELETE" }),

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

  getConversations: () => request<{ data: Conversation[] }>("/api/v1/conversations"),
  getMessages: (id: number) =>
    request<{ data: Message[] }>(`/api/v1/conversations/${id}/messages`),
  sendMessage: (id: number, body: string) =>
    request<{ data: Message }>(`/api/v1/conversations/${id}/messages`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),
  closeConversation: (id: number, body?: string) =>
    request<{ message: string }>(`/api/v1/conversations/${id}/close`, {
      method: "POST",
      body: JSON.stringify(body ? { body } : {}),
    }),
  getStarters: (id: number) =>
    request<{ data: string[] }>(`/api/v1/conversations/${id}/starters`),
  getMeetLinks: (conversationId: number) =>
    request<{ data: MeetLink[] }>(`/api/v1/conversations/${conversationId}/meet-links`),
  createMeetLink: (
    conversationId: number,
    payload: { url?: string; meeting_code?: string; expires_in_minutes?: number },
  ) =>
    request<{ data: MeetLink; chat_message: Message }>(
      `/api/v1/conversations/${conversationId}/meet-links`,
      { method: "POST", body: JSON.stringify(payload) },
    ),
  revokeMeetLink: (conversationId: number, linkId: number) =>
    request<{ message: string }>(
      `/api/v1/conversations/${conversationId}/meet-links/${linkId}`,
      { method: "DELETE" },
    ),

  getSalonRoom: (occurrenceId: number) =>
    request<{ data: SalonRoom }>(`/api/v1/salon-rooms/${occurrenceId}`),
  getSalonVideo: (occurrenceId: number) =>
    request<{
      data: { provider: string; room_url: string; token: string | null } | null;
      message?: string;
    }>(`/api/v1/salon-rooms/${occurrenceId}/video`),
  salonRoomInterest: (occurrenceId: number, target_id: number) =>
    request<{
      message: string;
      mutual: boolean;
      match: { match_id: number; conversation_id: number } | null;
    }>(`/api/v1/salon-rooms/${occurrenceId}/interest`, {
      method: "POST",
      body: JSON.stringify({ target_id }),
    }),
};

export type DiscoverProfile = {
  id: number;
  first_name: string;
  headline: string | null;
  bio: string | null;
  avatar_url: string | null;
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
  other_user: DiscoverProfile;
};

export type Conversation = {
  id: number;
  closed_at: string | null;
  other_user: { id: number; first_name: string; avatar_url: string | null };
  last_message: { body: string; type: string; created_at: string } | null;
  unread_count: number;
};

export type MeetLink = {
  id: number;
  conversation_id: number;
  url: string;
  meeting_code: string;
  expires_at: string | null;
  revoked_at: string | null;
  is_active: boolean;
  is_mine: boolean;
  created_by_user_id: number;
  created_at: string;
};

export type Message = {
  id: number;
  user_id: number;
  body: string;
  type: string;
  is_mine: boolean;
  read_at: string | null;
  created_at: string;
  meet_link?: MeetLink;
};

export type SalonRoomParticipant = DiscoverProfile & {
  gender: string | null;
  ethnicity_slug: string | null;
  appearance: Record<string, string>;
  education: Record<string, string>;
  personality: Record<string, string>;
  skills: Record<string, string>;
  you_interested: boolean;
  interested_in_you: boolean;
  mutual: boolean;
};

export type SalonRoom = {
  occurrence: {
    id: number;
    starts_at_label: string;
    meeting_url: string | null;
    video_provider: string | null;
    video_room_name: string | null;
    status: "lobby" | "live" | "ended";
  };
  video_available: boolean;
  salon: { title: string; slug: string };
  participants: SalonRoomParticipant[];
  your_interests: number[];
};
