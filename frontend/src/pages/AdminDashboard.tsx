import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldAlert,
  Plus,
  Pencil,
  Trash2,
  Armchair,
  Calendar,
  MapPin,
  TrendingUp,
  Layers,
  AlertTriangle,
  CheckCircle2,
  X,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import type { EventItem } from '../types';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const INITIAL_FORM: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'Concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

const CATEGORIES = ['Concert', 'Conference', 'Sports', 'Theatre'];

// Helper to format ISO string into YYYY-MM-DDTHH:mm for datetime-local input
const toLocalDateTimeInput = (isoString: string) => {
  const date = new Date(isoString);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
};

export const AdminDashboard: React.FC = () => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Create / Edit Modal Form State
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [form, setForm] = useState<EventFormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Inline Add-Seats State keyed by eventId
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [addingSeatsId, setAddingSeatsId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axiosClient.get<{ events: EventItem[] }>('/events');
      setEvents(res.data.events);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to load events inventory.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const openCreateForm = () => {
    setEditingEventId(null);
    setForm(INITIAL_FORM);
    setError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (event: EventItem) => {
    setEditingEventId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalDateTimeInput(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
    setError(null);
    setIsFormOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const payload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      if (editingEventId) {
        const res = await axiosClient.put<{ event: EventItem }>(
          `/events/${editingEventId}`,
          payload
        );
        setEvents((prev) =>
          prev.map((ev) => (ev.id === editingEventId ? res.data.event : ev))
        );
        showToast(`Updated "${res.data.event.name}" successfully.`);
      } else {
        const res = await axiosClient.post<{ event: EventItem }>(
          '/events',
          payload
        );
        setEvents((prev) => [...prev, res.data.event]);
        showToast(`Published "${res.data.event.name}" (${res.data.event.eventCode}).`);
      }
      setIsFormOpen(false);
      setEditingEventId(null);
      setForm(INITIAL_FORM);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Unable to save event. Check your inputs.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async (event: EventItem) => {
    const confirmed = window.confirm(
      `Permanently delete "${event.name}" (${event.eventCode})? This cannot be undone.`
    );
    if (!confirmed) return;

    setError(null);
    try {
      await axiosClient.delete(`/events/${event.id}`);
      setEvents((prev) => prev.filter((ev) => ev.id !== event.id));
      showToast(`Deleted "${event.name}".`);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to delete event.';
      setError(message);
    }
  };

  const handleAddSeats = async (event: EventItem) => {
    const rawVal = seatInputs[event.id];
    const seats = Number(rawVal);

    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a valid whole number of seats (minimum 1).');
      return;
    }

    setAddingSeatsId(event.id);
    setError(null);

    try {
      const res = await axiosClient.post<{ event: EventItem }>(
        `/events/${event.id}/add-seats`,
        { seats }
      );
      setEvents((prev) =>
        prev.map((ev) => (ev.id === event.id ? res.data.event : ev))
      );
      setSeatInputs((prev) => ({ ...prev, [event.id]: '' }));
      showToast(
        `Added +${seats} seats to ${event.eventCode} (Now ${res.data.event.seatsAvailable} open).`
      );
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to add seats.';
      setError(message);
    } finally {
      setAddingSeatsId(null);
    }
  };

  // KPI Calculations
  const totalEvents = events.length;
  const totalOpenSeats = events.reduce((acc, ev) => acc + ev.seatsAvailable, 0);
  const lowStockCount = events.filter((ev) => ev.seatsAvailable <= 10).length;
  const avgPrice =
    totalEvents > 0
      ? Math.round(
          events.reduce((acc, ev) => acc + Number(ev.ticketPrice), 0) /
            totalEvents
        )
      : 0;

  return (
    <div className="space-y-8">
      {/* Studio Header */}
      <section className="luxury-card-glow rounded-2xl p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#DC2626] to-transparent" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.24em] text-[#DC2626] mb-1.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Command Center</span>
            </div>
            <h1 className="font-display font-extrabold text-3xl text-white tracking-tight">
              FRONTROW <span className="text-[#DC2626]">ADMIN STUDIO</span>
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Create premieres, edit schedules, allocate live seat inventory, and manage upcoming shows.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#DC2626] hover:bg-red-500 text-white font-display font-bold text-xs uppercase tracking-wider shadow-[0_0_24px_rgba(220,38,38,0.45)] transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Event</span>
          </button>
        </div>
      </section>

      {/* KPI Metrics Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="luxury-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="font-mono text-[10px] uppercase tracking-wider">
              Upcoming Shows
            </span>
            <Layers className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-mono font-bold text-2xl text-white">{totalEvents}</p>
          <p className="text-xs text-zinc-500 mt-1">Active on public catalog</p>
        </div>

        <div className="luxury-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="font-mono text-[10px] uppercase tracking-wider">
              Open Seat Inventory
            </span>
            <Armchair className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-mono font-bold text-2xl text-white">
            {totalOpenSeats.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-zinc-500 mt-1">Available across all venues</p>
        </div>

        <div className="luxury-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="font-mono text-[10px] uppercase tracking-wider">
              Low-Capacity Alerts
            </span>
            <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-mono font-bold text-2xl text-[#DC2626]">
            {lowStockCount}
          </p>
          <p className="text-xs text-zinc-500 mt-1">Events with ≤ 10 seats left</p>
        </div>

        <div className="luxury-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="font-mono text-[10px] uppercase tracking-wider">
              Avg Pass Price
            </span>
            <TrendingUp className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-mono font-bold text-2xl text-white">
            ₹{avgPrice.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-zinc-500 mt-1">Across active listings</p>
        </div>
      </section>

      {/* Toast & Error Alerts */}
      {toast && (
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{toast}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-xs text-emerald-300 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 px-4 py-3.5 rounded-xl bg-[#DC2626]/15 border border-[#DC2626]/40 text-sm text-rose-200">
          <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Create / Edit Event Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-xl luxury-card-glow rounded-2xl p-6 sm:p-8 relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#DC2626] to-transparent" />

            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#DC2626]">
              {editingEventId ? 'Modify Listing' : 'New Production'}
            </span>
            <h2 className="font-display font-extrabold text-2xl text-white mt-1 mb-6">
              {editingEventId ? 'Edit Event Details' : 'Publish New Event'}
            </h2>

            <form onSubmit={handleSaveEvent} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Unique Event Code
                  </label>
                  <input
                    type="text"
                    required
                    value={form.eventCode}
                    onChange={(e) =>
                      setForm({ ...form, eventCode: e.target.value })
                    }
                    placeholder="EVT-2026-09"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/10 font-mono text-sm text-white focus:outline-none focus:border-[#DC2626]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/10 text-sm text-white focus:outline-none focus:border-[#DC2626]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Event Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Midnight Symphony Live"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/10 text-sm text-white focus:outline-none focus:border-[#DC2626]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Venue &amp; City
                </label>
                <input
                  type="text"
                  required
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  placeholder="Royal Opera House, Mumbai"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/10 text-sm text-white focus:outline-none focus:border-[#DC2626]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.dateTime}
                    onChange={(e) =>
                      setForm({ ...form, dateTime: e.target.value })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#09090B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#DC2626]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Pass Price (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={form.ticketPrice}
                    onChange={(e) =>
                      setForm({ ...form, ticketPrice: e.target.value })
                    }
                    placeholder="1500"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/10 font-mono text-sm text-white focus:outline-none focus:border-[#DC2626]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Total Seats
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1"
                    value={form.seatsAvailable}
                    onChange={(e) =>
                      setForm({ ...form, seatsAvailable: e.target.value })
                    }
                    placeholder="100"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/10 font-mono text-sm text-white focus:outline-none focus:border-[#DC2626]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="flex-1 py-3 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-semibold text-zinc-300 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-[2] py-3 px-4 rounded-xl bg-[#DC2626] hover:bg-red-500 disabled:opacity-50 text-white font-display font-bold text-xs uppercase tracking-wider shadow-[0_0_24px_rgba(220,38,38,0.45)] transition-all cursor-pointer"
                >
                  {submitting
                    ? 'Saving...'
                    : editingEventId
                    ? 'Save Changes'
                    : 'Publish Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Inventory Management Table / Cards */}
      <section className="luxury-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-white">
            Event Inventory &amp; Seat Allocation
          </h2>
          <span className="font-mono text-xs text-zinc-400">
            {totalEvents} {totalEvents === 1 ? 'listing' : 'listings'}
          </span>
        </div>

        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-16 rounded-xl bg-white/[0.03] animate-pulse"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display font-bold text-lg text-white">
              No events in catalog
            </p>
            <p className="text-sm text-zinc-400 mt-1">
              Click &ldquo;Create Event&rdquo; above to publish your first show.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {events.map((event) => {
              const formattedDate = new Date(event.dateTime).toLocaleString(
                'en-IN',
                {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                }
              );
              const isLow = event.seatsAvailable <= 10;

              return (
                <div
                  key={event.id}
                  className="p-5 sm:px-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4 hover:bg-white/[0.015] transition-colors"
                >
                  {/* Event Core Metadata */}
                  <div className="space-y-1.5 max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/[0.05] border border-white/10 text-zinc-300">
                        {event.eventCode}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#DC2626]">
                        {event.category}
                      </span>
                      <span className="font-mono text-xs font-semibold text-white">
                        • ₹{Number(event.ticketPrice).toLocaleString('en-IN')}
                      </span>
                    </div>

                    <h3 className="font-display font-bold text-base text-white">
                      {event.name}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-zinc-400">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#DC2626]" />
                        {formattedDate}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#DC2626]" />
                        {event.venue}
                      </span>
                    </div>
                  </div>

                  {/* Right Controls: Inline Add Seats + Edit/Delete */}
                  <div className="flex flex-wrap items-center gap-3 pt-3 xl:pt-0 border-t xl:border-t-0 border-white/5">
                    {/* Current Seat Count Pill */}
                    <div
                      className={`px-3 py-1.5 rounded-xl border font-mono text-xs ${
                        isLow
                          ? 'bg-[#DC2626]/15 border-[#DC2626]/40 text-rose-200'
                          : 'bg-[#09090B] border-white/10 text-zinc-300'
                      }`}
                    >
                      <span className="font-bold">{event.seatsAvailable}</span>{' '}
                      seats
                    </div>

                    {/* Inline Add Seats Control */}
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={seatInputs[event.id] || ''}
                        onChange={(e) =>
                          setSeatInputs((prev) => ({
                            ...prev,
                            [event.id]: e.target.value,
                          }))
                        }
                        placeholder="+Seats"
                        aria-label={`Seats to add for ${event.name}`}
                        className="w-20 px-2.5 py-1.5 rounded-xl bg-[#09090B] border border-white/10 font-mono text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-[#DC2626]"
                      />
                      <button
                        type="button"
                        disabled={addingSeatsId === event.id}
                        onClick={() => handleAddSeats(event)}
                        className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-[#DC2626] text-zinc-200 hover:text-white border border-white/10 hover:border-[#DC2626] font-mono text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                      >
                        {addingSeatsId === event.id ? '...' : '+ Add'}
                      </button>
                    </div>

                    <div className="h-5 w-[1px] bg-white/10 hidden sm:block" />

                    {/* Edit & Delete Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(event)}
                        title="Edit event"
                        className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(event)}
                        title="Delete event"
                        className="p-2 rounded-xl bg-[#DC2626]/10 hover:bg-[#DC2626] border border-[#DC2626]/30 text-rose-300 hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};