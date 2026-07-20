"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  adminApi,
  type AdminThemedEventOccurrence,
  type AdminThemedEventRow,
  type ThemedEventFormPayload,
} from "@/lib/admin-api";
import { ThemedEventImageField } from "@/components/admin/themed-event-image-field";
import { themedEventImageUrl } from "@/lib/themed-event-images";
import { AdminButton } from "@/components/admin/ui/button";
import { Badge } from "@/components/admin/ui/badge";
import { Card } from "@/components/admin/ui/card";
import { Input, Select, Textarea } from "@/components/admin/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/admin/ui/dialog";

const DAYS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

const EMPTY_FORM: ThemedEventFormPayload = {
  title: "",
  slug: "",
  description: "",
  category: "lifestyle",
  day_of_week: 1,
  start_time: "19:00",
  end_time: "20:00",
  timezone: "America/New_York",
  price_cents: 1500,
  capacity: 24,
  is_active: true,
};

function phaseVariant(phase: string): "success" | "warning" | "info" | "default" {
  if (phase === "live") return "success";
  if (phase === "lobby") return "warning";
  if (phase === "ended") return "default";
  return "info";
}

export default function AdminThemedEventsPage() {
  const [themedEvents, setThemedEvents] = useState<AdminThemedEventRow[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [occurrences, setOccurrences] = useState<AdminThemedEventOccurrence[]>([]);
  const [form, setForm] = useState<ThemedEventFormPayload>(EMPTY_FORM);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<ThemedEventFormPayload>(EMPTY_FORM);
  const [createImageFile, setCreateImageFile] = useState<File | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [occBusyId, setOccBusyId] = useState<number | null>(null);

  const selected = themedEvents.find((s) => s.id === selectedId) ?? null;

  const loadThemedEvents = useCallback((autoSelectFirst = false) => {
    adminApi
      .listThemedEvents()
      .then((r) => {
        setThemedEvents(r.data);
        if (autoSelectFirst && r.data.length > 0) {
          setSelectedId((current) => current ?? r.data[0].id);
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load themed events"));
  }, []);

  const loadDetail = useCallback((id: number) => {
    adminApi
      .getThemedEvent(id)
      .then((r) => {
        setOccurrences(
          [...r.data.occurrences].sort((a, b) =>
            (a.starts_at ?? "").localeCompare(b.starts_at ?? ""),
          ),
        );
        const s = r.data.themed_event;
        setForm({
          title: s.title,
          slug: s.slug,
          description: s.description ?? "",
          category: s.category ?? "lifestyle",
          day_of_week: s.day_of_week,
          start_time: s.start_time,
          end_time: s.end_time,
          timezone: s.timezone,
          price_cents: s.price_cents,
          capacity: s.capacity,
          is_active: s.is_active,
        });
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load themed event"));
  }, []);

  useEffect(() => {
    loadThemedEvents(true);
  }, [loadThemedEvents]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  async function uploadThemedEventImage(themedEventId: number, file: File) {
    setImageBusy(true);
    setError(null);
    try {
      const res = await adminApi.uploadThemedEventImage(themedEventId, file);
      setMessage(res.message);
      loadThemedEvents();
      if (selectedId === themedEventId) {
        loadDetail(themedEventId);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Image upload failed");
      throw e;
    } finally {
      setImageBusy(false);
    }
  }

  async function removeThemedEventImage(themedEventId: number) {
    if (!confirm("Remove the representative image? A placeholder will be shown instead.")) {
      return;
    }

    setImageBusy(true);
    setError(null);
    try {
      const res = await adminApi.removeThemedEventImage(themedEventId);
      setMessage(res.message);
      loadThemedEvents();
      if (selectedId === themedEventId) {
        loadDetail(themedEventId);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Image removal failed");
    } finally {
      setImageBusy(false);
    }
  }

  async function saveThemedEvent() {
    if (!selectedId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await adminApi.updateThemedEvent(selectedId, form);
      setMessage("Themed Event updated.");
      loadThemedEvents();
      loadDetail(selectedId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function createThemedEvent() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await adminApi.createThemedEvent(createForm);
      const imageFile = createImageFile;

      setCreateOpen(false);
      setCreateForm(EMPTY_FORM);
      setCreateImageFile(null);
      loadThemedEvents();
      setSelectedId(res.data.id);

      if (imageFile) {
        try {
          const imageRes = await adminApi.uploadThemedEventImage(res.data.id, imageFile);
          setMessage(`${res.message} ${imageRes.message}`);
          loadThemedEvents();
          loadDetail(res.data.id);
        } catch (e) {
          setMessage(res.message);
          setError(
            e instanceof Error
              ? `Themed Event created, but image upload failed: ${e.message}`
              : "Themed Event created, but image upload failed.",
          );
        }
      } else {
        setMessage(res.message);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  async function deleteThemedEvent() {
    if (
      !selectedId ||
      !confirm(
        "Delete this themed event permanently? Occurrences and bookings for this themed event will also be removed.",
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await adminApi.deleteThemedEvent(selectedId);
      setMessage("Themed Event deleted.");
      setSelectedId(null);
      setOccurrences([]);
      setForm(EMPTY_FORM);
      loadThemedEvents(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  async function syncAll() {
    setBusy(true);
    setError(null);
    try {
      const res = await adminApi.syncAllThemedEventOccurrences();
      setMessage(res.message);
      if (selectedId) loadDetail(selectedId);
      loadThemedEvents();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sync failed");
    } finally {
      setBusy(false);
    }
  }

  async function syncSelected() {
    if (!selectedId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await adminApi.syncThemedEventOccurrences(selectedId);
      setMessage(res.message);
      loadDetail(selectedId);
      loadThemedEvents();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sync failed");
    } finally {
      setBusy(false);
    }
  }

  async function updateOccurrence(
    id: number,
    patch: Partial<{
      status: string;
      meeting_url: string | null;
      seats_total: number;
    }>,
  ) {
    setOccBusyId(id);
    setError(null);
    try {
      await adminApi.updateThemedEventOccurrence(id, patch);
      if (selectedId) loadDetail(selectedId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Room update failed");
    } finally {
      setOccBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-400">
          Manage weekly themed event series, upcoming room sessions, and meeting links.
        </p>
        <div className="flex flex-wrap gap-2">
          <AdminButton size="sm" variant="secondary" disabled={busy} onClick={() => void syncAll()}>
            Sync all occurrences
          </AdminButton>
          <AdminButton size="sm" disabled={busy} onClick={() => setCreateOpen(true)}>
            New Themed Event
          </AdminButton>
        </div>
      </div>

      {message && <p className="text-sm text-emerald-400">{message}</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Card className="divide-y divide-slate-800 overflow-hidden">
          {themedEvents.length === 0 ? (
            <p className="p-4 text-sm text-slate-400">No themed events yet.</p>
          ) : (
            themedEvents.map((themedEvent) => (
              <button
                key={themedEvent.id}
                type="button"
                onClick={() => setSelectedId(themedEvent.id)}
                className={`w-full px-4 py-3 text-left transition-colors hover:bg-slate-900 ${
                  selectedId === themedEvent.id ? "bg-slate-900" : ""
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="h-10 w-14 shrink-0 overflow-hidden rounded-md border border-slate-700 bg-slate-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={themedEventImageUrl(themedEvent.slug, themedEvent.image_url)}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-white">{themedEvent.title}</p>
                      {!themedEvent.is_active && <Badge variant="warning">Inactive</Badge>}
                    </div>
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-500">{themedEvent.schedule_label}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {themedEvent.upcoming_occurrences} upcoming · {themedEvent.price_formatted}
                </p>
              </button>
            ))
          )}
        </Card>

        {selected ? (
          <div className="space-y-4">
            <Card className="p-4">
              <h2 className="text-lg font-semibold text-white">{selected.title}</h2>
              <p className="mt-1 text-sm text-slate-400">{selected.schedule_label}</p>

              <div className="mt-4 border-b border-slate-800 pb-4">
                <ThemedEventImageField
                  slug={selected.slug}
                  imageUrl={selected.image_url}
                  busy={imageBusy || busy}
                  onUpload={(file) => uploadThemedEventImage(selected.id, file)}
                  onRemove={() => removeThemedEventImage(selected.id)}
                />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="text-slate-500">Title</span>
                  <Input
                    className="mt-1"
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-slate-500">Slug</span>
                  <Input
                    className="mt-1"
                    value={form.slug ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                  />
                </label>
                <label className="block text-sm sm:col-span-2">
                  <span className="text-slate-500">Description</span>
                  <Textarea
                    className="mt-1"
                    rows={3}
                    value={form.description ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-slate-500">Category</span>
                  <Input
                    className="mt-1"
                    value={form.category ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-slate-500">Day</span>
                  <Select
                    className="mt-1"
                    value={String(form.day_of_week)}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, day_of_week: Number(e.target.value) }))
                    }
                  >
                    {DAYS.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="block text-sm">
                  <span className="text-slate-500">Start</span>
                  <Input
                    className="mt-1"
                    type="time"
                    value={form.start_time}
                    onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-slate-500">End</span>
                  <Input
                    className="mt-1"
                    type="time"
                    value={form.end_time}
                    onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-slate-500">Timezone</span>
                  <Input
                    className="mt-1"
                    value={form.timezone}
                    onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-slate-500">Price (cents)</span>
                  <Input
                    className="mt-1"
                    type="number"
                    value={form.price_cents}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, price_cents: Number(e.target.value) }))
                    }
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-slate-500">Capacity</span>
                  <Input
                    className="mt-1"
                    type="number"
                    value={form.capacity}
                    onChange={(e) => setForm((f) => ({ ...f, capacity: Number(e.target.value) }))}
                  />
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-300 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={form.is_active ?? true}
                    onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                  />
                  Active (visible to members)
                </label>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <AdminButton size="sm" disabled={busy} onClick={() => void saveThemedEvent()}>
                  Save themed event
                </AdminButton>
                <AdminButton
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void syncSelected()}
                >
                  Generate occurrences
                </AdminButton>
                <AdminButton
                  size="sm"
                  variant="destructive"
                  disabled={busy}
                  onClick={() => void deleteThemedEvent()}
                >
                  Delete
                </AdminButton>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-slate-800 px-4 py-3">
                <h3 className="font-medium text-white">Room sessions</h3>
                <p className="text-xs text-slate-500">
                  Upcoming and recent occurrences. Set meeting URLs or cancel sessions.
                </p>
              </div>
              {occurrences.length === 0 ? (
                <p className="p-4 text-sm text-slate-400">No occurrences. Click Generate occurrences.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="bg-slate-900/80 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">When</th>
                        <th className="px-4 py-3">Seats</th>
                        <th className="px-4 py-3">Room</th>
                        <th className="px-4 py-3">Meeting URL</th>
                        <th className="px-4 py-3" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {occurrences.map((occ) => (
                        <tr key={occ.id}>
                          <td className="px-4 py-3 text-slate-300">
                            <p>{occ.starts_at_label}</p>
                            <p className="mt-1 text-xs text-slate-500">#{occ.id}</p>
                          </td>
                          <td className="px-4 py-3 text-slate-400">
                            {occ.seats_booked}/{occ.seats_total}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              <Badge variant={phaseVariant(occ.room_phase)}>{occ.room_phase}</Badge>
                              <Badge variant={occ.status === "cancelled" ? "warning" : "info"}>
                                {occ.status}
                              </Badge>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Input
                              className="min-w-[200px]"
                              defaultValue={occ.meeting_url ?? ""}
                              placeholder="https://meet.google.com/..."
                              onBlur={(e) => {
                                const value = e.target.value.trim() || null;
                                if (value !== (occ.meeting_url ?? null)) {
                                  void updateOccurrence(occ.id, { meeting_url: value });
                                }
                              }}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-2">
                              <Link
                                href={`/themed-event-room/${occ.id}`}
                                target="_blank"
                                className="text-xs text-sky-400 hover:underline"
                              >
                                Open room
                              </Link>
                              {occ.status !== "cancelled" && (
                                <button
                                  type="button"
                                  disabled={occBusyId === occ.id}
                                  className="text-xs text-red-400 hover:underline disabled:opacity-50"
                                  onClick={() =>
                                    void updateOccurrence(occ.id, { status: "cancelled" })
                                  }
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        ) : (
          <Card className="p-6 text-slate-400">Select a themed event or create a new one.</Card>
        )}
      </div>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) {
            setCreateImageFile(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Themed Event</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 p-4 pt-0">
            <ThemedEventImageField
              slug={createForm.slug?.trim() || "new-themed-event"}
              imageUrl={null}
              pendingFile={createImageFile}
              onPendingFileChange={setCreateImageFile}
              busy={busy}
            />
            <label className="block text-sm">
              <span className="text-slate-500">Title</span>
              <Input
                className="mt-1"
                value={createForm.title}
                onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}
              />
            </label>
            <label className="block text-sm">
              <span className="text-slate-500">Day</span>
              <Select
                className="mt-1"
                value={String(createForm.day_of_week)}
                onChange={(e) =>
                  setCreateForm((f) => ({ ...f, day_of_week: Number(e.target.value) }))
                }
              >
                {DAYS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </Select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">
                <span className="text-slate-500">Start</span>
                <Input
                  className="mt-1"
                  type="time"
                  value={createForm.start_time}
                  onChange={(e) => setCreateForm((f) => ({ ...f, start_time: e.target.value }))}
                />
              </label>
              <label className="block text-sm">
                <span className="text-slate-500">End</span>
                <Input
                  className="mt-1"
                  type="time"
                  value={createForm.end_time}
                  onChange={(e) => setCreateForm((f) => ({ ...f, end_time: e.target.value }))}
                />
              </label>
            </div>
            <AdminButton
              className="w-full"
              disabled={busy || !createForm.title.trim()}
              onClick={() => void createThemedEvent()}
            >
              Create themed event
            </AdminButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
