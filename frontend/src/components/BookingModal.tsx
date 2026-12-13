import React, { useState } from 'react';
import {X, Ticket, Calendar, MapPin, Minus, Plus, Sparkles, AlertCircle } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import type { EventItem } from '../types';

interface BookingModalProps {
  event: EventItem | null;
  onClose: () => void;
  onBookingSuccess: (eventId: string, bookedTickets: number) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  event,
  onClose,
  onBookingSuccess,
}) => {
  const [tickets, setTickets] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!event) return null;

  const unitPrice = Number(event.ticketPrice);
  const totalAmount = unitPrice * tickets;
  const maxSelectable = Math.max(1, event.seatsAvailable);

  const handleDecrement = () => {
    setTickets((prev) => Math.max(1, prev - 1));
    setError(null);
  };

  const handleIncrement = () => {
    setTickets((prev) => Math.min(maxSelectable, prev + 1));
    setError(null);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await axiosClient.post(`/events/${event.id}/book`, { tickets });
      onBookingSuccess(event.id, tickets);
      onClose();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Unable to complete reservation. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const formattedDate = new Date(event.dateTime).toLocaleString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-lg luxury-card-glow rounded-2xl p-6 sm:p-8 relative overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Top Crimson Accent Line */}
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#DC2626] to-transparent" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Close booking modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="mb-6 pr-8">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-[#DC2626]/15 border border-[#DC2626]/40 text-[#DC2626] tracking-wider">
              {event.eventCode}
            </span>
            <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-400">
              {event.category}
            </span>
          </div>
          <h2 className="font-display font-extrabold text-2xl text-white tracking-tight">
            {event.name}
          </h2>
          <div className="mt-3 space-y-1.5 text-xs text-zinc-400">
            <p className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-[#DC2626]" />
              <span>{formattedDate}</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#DC2626]" />
              <span>{event.venue}</span>
            </p>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-5 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#DC2626]/15 border border-[#DC2626]/40 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Booking Form */}
        <form onSubmit={handleConfirmBooking} className="space-y-6">
          {/* Ticket Quantity Selector */}
          <div className="p-4 rounded-xl bg-[#09090B]/90 border border-white/10 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-white">Select Passes</p>
              <p className="font-mono text-xs text-zinc-400 mt-0.5">
                {event.seatsAvailable} seats remaining
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleDecrement}
                disabled={tickets <= 1 || loading}
                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 border border-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>

              <span className="font-mono font-bold text-lg text-white w-8 text-center">
                {tickets}
              </span>

              <button
                type="button"
                onClick={handleIncrement}
                disabled={tickets >= maxSelectable || loading}
                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 border border-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Price Breakdown */}
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Unit Pass Price</span>
              <span className="font-mono text-zinc-200">
                ₹{unitPrice.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Quantity</span>
              <span className="font-mono text-zinc-200">× {tickets}</span>
            </div>
            <div className="pt-2.5 border-t border-white/10 flex items-center justify-between">
              <span className="text-sm font-semibold text-white">
                Total Payable
              </span>
              <span className="font-mono font-bold text-xl text-[#DC2626]">
                ₹{totalAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-3 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-semibold text-zinc-300 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || event.seatsAvailable < 1}
              className="flex-[2] flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#DC2626] hover:bg-red-500 disabled:opacity-50 text-white font-display font-bold text-sm tracking-wide shadow-[0_0_24px_rgba(220,38,38,0.45)] transition-all cursor-pointer"
            >
              <Ticket className="w-4 h-4" />
              <span>
                {loading
                  ? 'Locking Seats...'
                  : `Confirm ${tickets} ${tickets === 1 ? 'Pass' : 'Passes'}`}
              </span>
              {!loading && <Sparkles className="w-3.5 h-3.5" />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};