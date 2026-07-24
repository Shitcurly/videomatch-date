"use client";

import { useCallback, useEffect, useState } from "react";
import { LifeBuoy } from "lucide-react";
import { api, ApiError, type SupportTicketDetail, type SupportTicketSummary } from "@/lib/api";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { value: "general", label: "General question" },
  { value: "account", label: "Account & login" },
  { value: "billing", label: "Billing & payments" },
  { value: "safety", label: "Safety concern" },
] as const;

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  closed: "Closed",
};

function formatWhen(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function SupportForm({ embedded = false }: { embedded?: boolean }) {
  const [tab, setTab] = useState<"new" | "history">("new");
  const [category, setCategory] = useState<string>("general");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketNumber, setTicketNumber] = useState<string | null>(null);

  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selected, setSelected] = useState<SupportTicketDetail | null>(null);

  const loadHistory = useCallback(() => {
    setHistoryLoading(true);
    api
      .getSupportTickets()
      .then((r) => setTickets(r.data))
      .catch(() => setError("Could not load your tickets."))
      .finally(() => setHistoryLoading(false));
  }, []);

  useEffect(() => {
    if (tab === "history") loadHistory();
  }, [tab, loadHistory]);

  useEffect(() => {
    if (!selectedId) {
      setSelected(null);
      return;
    }
    api
      .getSupportTicket(selectedId)
      .then((r) => setSelected(r.data))
      .catch(() => setError("Could not load ticket details."));
  }, [selectedId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const res = await api.submitSupportTicket({
        subject: subject.trim(),
        body: body.trim(),
        category,
      });
      setTicketNumber(res.data.ticket_number);
      setSubject("");
      setBody("");
      setCategory("general");
      loadHistory();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit ticket.");
    } finally {
      setBusy(false);
    }
  }

  const formBody = (
    <SupportFormBody
      tab={tab}
      setTab={setTab}
      category={category}
      setCategory={setCategory}
      subject={subject}
      setSubject={setSubject}
      body={body}
      setBody={setBody}
      busy={busy}
      error={error}
      setError={setError}
      ticketNumber={ticketNumber}
      setTicketNumber={setTicketNumber}
      tickets={tickets}
      historyLoading={historyLoading}
      selectedId={selectedId}
      setSelectedId={setSelectedId}
      selected={selected}
      handleSubmit={handleSubmit}
    />
  );

  if (embedded) {
    return formBody;
  }

  return (
    <GlassPanel className="mt-6 p-6 md:p-8">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          <LifeBuoy size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl text-ink">Contact support</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Billing, account, or safety issues — you will get an in-app notification when we reply.
          </p>
        </div>
      </div>
      {formBody}
    </GlassPanel>
  );
}

function SupportFormBody({
  tab,
  setTab,
  category,
  setCategory,
  subject,
  setSubject,
  body,
  setBody,
  busy,
  error,
  setError,
  ticketNumber,
  setTicketNumber,
  tickets,
  historyLoading,
  selectedId,
  setSelectedId,
  selected,
  handleSubmit,
}: {
  tab: "new" | "history";
  setTab: (t: "new" | "history") => void;
  category: string;
  setCategory: (v: string) => void;
  subject: string;
  setSubject: (v: string) => void;
  body: string;
  setBody: (v: string) => void;
  busy: boolean;
  error: string | null;
  setError: (v: string | null) => void;
  ticketNumber: string | null;
  setTicketNumber: (v: string | null) => void;
  tickets: SupportTicketSummary[];
  historyLoading: boolean;
  selectedId: number | null;
  setSelectedId: (v: number | null) => void;
  selected: SupportTicketDetail | null;
  handleSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <>
      <div className="mb-5 flex gap-2 border-b border-accent-soft">
        {(["new", "history"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTab(key);
              setError(null);
              setSelectedId(null);
            }}
            className={cn(
              "border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              tab === key
                ? "border-accent text-ink"
                : "border-transparent text-ink-muted hover:text-ink",
            )}
          >
            {key === "new" ? "New request" : "My tickets"}
          </button>
        ))}
      </div>

      {tab === "new" ? (
        ticketNumber ? (
          <div className="rounded-xl border border-accent-soft bg-canvas px-4 py-3 text-sm text-ink">
            <p className="font-medium">Ticket submitted</p>
            <p className="mt-1 text-ink-muted">
              Reference <span className="font-mono text-ink">{ticketNumber}</span>. Check{" "}
              <button
                type="button"
                className="text-accent hover:underline"
                onClick={() => {
                  setTicketNumber(null);
                  setTab("history");
                }}
              >
                My tickets
              </button>{" "}
              for updates.
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => setTicketNumber(null)}
            >
              Submit another request
            </Button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="block">
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted">
                Category
              </span>
              <Select
                value={category}
                onChange={setCategory}
                options={[...CATEGORIES]}
                className="mt-1.5"
                aria-label="Category"
              />
            </div>

            <label className="block">
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted">
                Subject
              </span>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                maxLength={200}
                placeholder="Brief summary of your issue"
                className="mt-1.5 w-full rounded-xl border border-accent-soft bg-canvas px-3 py-2.5 text-sm outline-none focus:border-accent"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted">
                Details
              </span>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                maxLength={5000}
                rows={4}
                placeholder="Describe what happened and how we can help"
                className="mt-1.5 w-full resize-y rounded-xl border border-accent-soft bg-canvas px-3 py-2.5 text-sm outline-none focus:border-accent"
              />
            </label>

            {error && <p className="text-sm text-danger">{error}</p>}

            <Button type="submit" size="sm" disabled={busy || !subject.trim() || !body.trim()}>
              {busy ? "Submitting…" : "Submit ticket"}
            </Button>
          </form>
        )
      ) : (
        <div className="space-y-4">
          {historyLoading ? (
            <p className="text-sm text-ink-muted">Loading tickets…</p>
          ) : tickets.length === 0 ? (
            <p className="text-sm text-ink-muted">No support tickets yet.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <ul className="divide-y divide-accent-soft rounded-xl border border-accent-soft">
                {tickets.map((ticket) => (
                  <li key={ticket.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(ticket.id)}
                      className={cn(
                        "w-full px-3 py-3 text-left transition-colors hover:bg-accent-soft/30",
                        selectedId === ticket.id && "bg-accent-soft/40",
                      )}
                    >
                      <p className="truncate text-sm font-medium text-ink">{ticket.subject}</p>
                      <p className="mt-0.5 font-mono text-xs text-ink-muted">{ticket.ticket_number}</p>
                      <p className="mt-1 text-xs text-ink-muted">
                        {STATUS_LABELS[ticket.status] ?? ticket.status} · {formatWhen(ticket.created_at)}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>

              <div className="rounded-xl border border-accent-soft bg-canvas p-4">
                {!selected ? (
                  <p className="text-sm text-ink-muted">Select a ticket to view the thread.</p>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <p className="font-mono text-xs text-ink-muted">{selected.ticket_number}</p>
                      <h3 className="mt-1 font-medium text-ink">{selected.subject}</h3>
                      <p className="mt-1 text-xs text-ink-muted">
                        {STATUS_LABELS[selected.status] ?? selected.status}
                      </p>
                    </div>
                    <div className="rounded-lg bg-accent-soft/20 px-3 py-2 text-sm text-ink">
                      <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">You</p>
                      <p className="mt-1 whitespace-pre-wrap">{selected.body}</p>
                      <p className="mt-2 text-xs text-ink-muted">{formatWhen(selected.created_at)}</p>
                    </div>
                    {selected.replies.length === 0 ? (
                      <p className="text-sm text-ink-muted">No replies yet — we will notify you here.</p>
                    ) : (
                      selected.replies.map((reply) => (
                        <div
                          key={reply.id}
                          className="rounded-lg border border-accent-soft px-3 py-2 text-sm text-ink"
                        >
                          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                            {reply.admin_name ?? "Support"}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap">{reply.body}</p>
                          <p className="mt-2 text-xs text-ink-muted">{formatWhen(reply.created_at)}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          {error && <p className="text-sm text-danger">{error}</p>}
        </div>
      )}
    </>
  );
}
