import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Calendar,
  MapPin,
  Clock,
  XCircle,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  Ban,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import type { BookingItem } from '../types';

export const MyBookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axiosClient.get<{ bookings: BookingItem[] }>(
        '/bookings/me'
      );
      setBookings(res.data.bookings);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Unable to load your bookings.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancelBooking = async (booking: BookingItem) => {
    const confirmed = window.confirm(
      `Cancel your ${booking.tickets} ${
        booking.tickets === 1 ? 'pass' : 'passes'
      } for "${booking.event.name}"? Seats will be released immediately.`
    );
    if (!confirmed) return;

    setCancellingId(booking.id);
    setError(null);

    try {
      await axiosClient.post(`/bookings/${booking.id}/cancel`);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id ? { ...item, status: 'CANCELLED' } : item
        )
      );
      setToastMessage(
        `Booking cancelled. ${booking.tickets} ${
          booking.tickets === 1 ? 'seat has' : 'seats have'
        } been returned to availability.`
      );
      setTimeout(() => setToastMessage(null), 5000);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to cancel booking.';
      setError(message);
    } finally {
      setCancellingId(null);
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
  const totalPasses = bookings
    .filter((b) => b.status === 'CONFIRMED')
    .reduce((sum, b) => sum + b.tickets, 0);

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <section className="luxury-card-glow rounded-2xl p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#DC2626] to-transparent" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#DC2626]">
              Digital Pass Vault
            </span>
            <h1 className="font-display font-extrabold text-3xl text-white tracking-tight mt-1">
              MY <span className="text-[#DC2626]">BOOKINGS</span>
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Manage your confirmed event passes and cancel upcoming reservations before showtime.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2.5 rounded-xl bg-[#09090B]/90 border border-white/10 text-right">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Active Passes
              </span>
              <span className="font-mono font-bold text-lg text-white">
                {totalPasses}{' '}
                <span className="text-xs font-normal text-zinc-400">
                  ({confirmedCount} {confirmedCount === 1 ? 'order' : 'orders'})
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Feedback Banners */}
      {toastMessage && (
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-xs text-emerald-300 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 px-4 py-3.5 rounded-xl bg-[#DC2626]/15 border border-[#DC2626]/40 text-sm text-rose-200">
          <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Bookings List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="luxury-card rounded-2xl p-6 h-36 animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="luxury-card rounded-2xl p-12 text-center">
          <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center mx-auto mb-4">
            <Ticket className="w-6 h-6 text-[#DC2626]" />
          </div>
          <h2 className="font-display font-bold text-xl text-white">
            No passes reserved yet
          </h2>
          <p className="text-sm text-zinc-400 mt-1 max-w-md mx-auto">
            Explore upcoming concerts, conferences, sports, and theatre shows to lock in your front-row seats.
          </p>
          <Link
            to="/events"
            className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-xl bg-[#DC2626] hover:bg-red-500 text-white font-display font-bold text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(220,38,38,0.4)] transition-all"
          >
            <span>Browse Events</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isCancelled = booking.status === 'CANCELLED';
            const eventStarted = new Date(booking.event.dateTime) <= new Date();
            const canCancel = !isCancelled && !eventStarted;

            const eventDate = new Date(booking.event.dateTime).toLocaleString(
              'en-IN',
              {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }
            );

            const bookedOn = new Date(booking.bookedAt).toLocaleDateString(
              'en-IN',
              {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              }
            );

            return (
              <article
                key={booking.id}
                className={`rounded-2xl p-6 transition-all border ${
                  isCancelled
                    ? 'bg-[#09090B]/70 border-white/5 opacity-75'
                    : 'luxury-card hover:border-[#DC2626]/40'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  {/* Left: Event Info */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-white/[0.05] border border-white/10 text-zinc-300">
                        {booking.event.eventCode}
                      </span>

                      {isCancelled ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-white/10 uppercase">
                          <Ban className="w-3 h-3" />
                          Cancelled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 uppercase">
                          <CheckCircle2 className="w-3 h-3" />
                          Confirmed
                        </span>
                      )}

                      <span className="font-mono text-[11px] text-zinc-500">
                        Booked on {bookedOn}
                      </span>
                    </div>

                    <h2
                      className={`font-display font-bold text-xl tracking-tight ${
                        isCancelled ? 'text-zinc-400 line-through' : 'text-white'
                      }`}
                    >
                      {booking.event.name}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-zinc-400">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#DC2626]" />
                        {eventDate}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#DC2626]" />
                        {booking.event.venue}
                      </span>
                    </div>
                  </div>

                  {/* Right: Ticket Summary & Cancel CTA */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/10">
                    <div className="flex items-center gap-6">
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          Passes
                        </span>
                        <span className="font-mono font-bold text-base text-white">
                          {booking.tickets}{' '}
                          {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
                        </span>
                      </div>

                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          Total Paid
                        </span>
                        <span className="font-mono font-bold text-lg text-[#DC2626]">
                          ₹{Number(booking.totalPrice).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    {canCancel ? (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => handleCancelBooking(booking)}
                        className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#DC2626]/15 hover:bg-[#DC2626] text-rose-200 hover:text-white border border-[#DC2626]/40 text-xs font-display font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>
                          {cancellingId === booking.id
                            ? 'Cancelling...'
                            : 'Cancel Pass'}
                        </span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.02] border border-white/5 font-mono text-[11px] text-zinc-500">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {isCancelled ? 'Refunded / Void' : 'Event Started'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};