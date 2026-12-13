import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  MapPin,
  Calendar,
  Tag,
  Ticket,
  SlidersHorizontal,
  RotateCcw,
  Armchair,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { BookingModal } from '../components/BookingModal';
import type { EventItem, EventSearchParams } from '../types';

const CATEGORIES = ['All', 'Concert', 'Conference', 'Sports', 'Theatre'];

export const EventsDashboard: React.FC = () => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Search & Filter states
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Active Event in Booking Modal
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const hasActiveFilters = Boolean(
    name.trim() ||
      venue.trim() ||
      category !== 'All' ||
      fromDate ||
      toDate ||
      minPrice ||
      maxPrice
  );

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      if (!hasActiveFilters) {
        const res = await axiosClient.get<{ events: EventItem[] }>('/events');
        setEvents(res.data.events);
      } else {
        const params: EventSearchParams = {};
        if (name.trim()) params.name = name.trim();
        if (venue.trim()) params.venue = venue.trim();
        if (category !== 'All') params.category = category;
        if (fromDate) params.from = new Date(fromDate).toISOString();
        if (toDate) params.to = new Date(toDate).toISOString();
        if (minPrice) params.minPrice = minPrice;
        if (maxPrice) params.maxPrice = maxPrice;

        const res = await axiosClient.get<{ events: EventItem[] }>(
          '/events/search',
          { params }
        );
        setEvents(res.data.events);
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to load events.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [
    hasActiveFilters,
    name,
    venue,
    category,
    fromDate,
    toDate,
    minPrice,
    maxPrice,
  ]);

  // Debounce live search queries by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 300);

    return () => clearTimeout(timer);
  }, [fetchEvents]);

  const handleResetFilters = () => {
    setName('');
    setVenue('');
    setCategory('All');
    setFromDate('');
    setToDate('');
    setMinPrice('');
    setMaxPrice('');
  };

  const handleBookingSuccess = (eventId: string, bookedTickets: number) => {
    // Optimistically decrement seatsAvailable in UI immediately
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? { ...ev, seatsAvailable: Math.max(0, ev.seatsAvailable - bookedTickets) }
          : ev
      )
    );
    setToastMessage(
      `Reserved ${bookedTickets} ${bookedTickets === 1 ? 'pass' : 'passes'}! View details in My Bookings.`
    );
    setTimeout(() => setToastMessage(null), 5000);
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="luxury-card-glow rounded-2xl p-6 sm:p-10 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#DC2626] to-transparent" />
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DC2626]/15 border border-[#DC2626]/30 text-[#DC2626] font-mono text-[11px] uppercase tracking-widest mb-4">
            <Armchair className="w-3.5 h-3.5" />
            <span>Curated Live Experiences</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight leading-tight">
            FRONT<span className="text-[#DC2626]">ROW</span> ACCESS TO PREMIER SHOWS
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 mt-2.5">
            Discover upcoming concerts, tech summits, championship finals, and theatre premieres with instant atomic seat reservation.
          </p>
        </div>
      </section>

      {/* Success Toast */}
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

      {/* Search & Filter Control Bar */}
      <section className="luxury-card rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Event Name Search */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Search event name..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#09090B] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#DC2626] transition-colors"
            />
          </div>

          {/* Venue Search */}
          <div className="md:col-span-4 relative">
            <MapPin className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Filter by city or venue..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#09090B] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#DC2626] transition-colors"
            />
          </div>

          {/* Toggle Date/Price Filters & Reset */}
          <div className="md:col-span-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAdvancedFilters((prev) => !prev)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                showAdvancedFilters
                  ? 'bg-[#DC2626]/15 border-[#DC2626]/40 text-white'
                  : 'bg-[#09090B] border-white/10 text-zinc-300 hover:border-white/20'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#DC2626]" />
              <span>Date &amp; Price</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                title="Reset all filters"
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-[#DC2626] text-white shadow-[0_0_16px_rgba(220,38,38,0.45)]'
                    : 'bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.08] border border-white/10'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Expandable Date & Price Range Row */}
        {showAdvancedFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-white/10">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                From Date
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#09090B] border border-white/10 text-xs text-zinc-200 focus:outline-none focus:border-[#DC2626]"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                To Date
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#09090B] border border-white/10 text-xs text-zinc-200 focus:outline-none focus:border-[#DC2626]"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Min Price (₹)
              </label>
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 rounded-xl bg-[#09090B] border border-white/10 font-mono text-xs text-zinc-200 focus:outline-none focus:border-[#DC2626]"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Max Price (₹)
              </label>
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="10000"
                className="w-full px-3 py-2 rounded-xl bg-[#09090B] border border-white/10 font-mono text-xs text-zinc-200 focus:outline-none focus:border-[#DC2626]"
              />
            </div>
          </div>
        )}
      </section>

      {/* Error State */}
      {error && (
        <div className="px-4 py-3.5 rounded-xl bg-[#DC2626]/15 border border-[#DC2626]/40 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Events Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="luxury-card rounded-2xl p-6 h-72 animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-4 w-24 bg-white/10 rounded" />
                <div className="h-6 w-3/4 bg-white/10 rounded" />
                <div className="h-4 w-1/2 bg-white/5 rounded" />
              </div>
              <div className="h-10 w-full bg-white/10 rounded-xl" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="luxury-card rounded-2xl p-12 text-center">
          <p className="font-display font-bold text-lg text-white">
            No matching events found
          </p>
          <p className="text-sm text-zinc-400 mt-1">
            Try adjusting your search keywords, date window, or price range.
          </p>
          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="mt-4 px-4 py-2 rounded-xl bg-[#DC2626] text-white text-xs font-semibold cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => {
            const isPast = new Date(event.dateTime) <= new Date();
            const isSoldOut = event.seatsAvailable <= 0;
            const isLowSeats = event.seatsAvailable > 0 && event.seatsAvailable <= 10;
            const isDisabled = isPast || isSoldOut;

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

            return (
              <article
                key={event.id}
                className="luxury-card hover:border-[#DC2626]/40 rounded-2xl p-6 flex flex-col justify-between transition-all group relative overflow-hidden"
              >
                {/* Subtle Crimson Hover Top Glow */}
                <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#DC2626]/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                <div>
                  {/* Top Row: Event Code & Category */}
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="font-mono text-[11px] px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10 text-zinc-300">
                      {event.eventCode}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[#DC2626]">
                      <Tag className="w-3 h-3" />
                      {event.category}
                    </span>
                  </div>

                  {/* Event Title */}
                  <h2 className="font-display font-bold text-xl text-white tracking-tight group-hover:text-rose-100 transition-colors line-clamp-2">
                    {event.name}
                  </h2>


                  {/* Venue & Date Metadata */}
                  <div className="mt-4 space-y-2 text-xs text-zinc-400">
                    <p className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                      <span>{formattedDate}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                      <span className="line-clamp-1">{event.venue}</span>
                    </p>
                  </div>
                </div>

                {/* Footer: Price, Scarcity Badge, and Book CTA */}
                <div className="mt-6 pt-5 border-t border-white/10">
                  <div className="flex items-end justify-between mb-4">
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        Pass Price
                      </span>
                      <span className="font-mono font-bold text-xl text-white">
                        ₹{Number(event.ticketPrice).toLocaleString('en-IN')}
                      </span>
                    </div>

                    {/* Availability / Scarcity Badge */}
                    {isSoldOut ? (
                      <span className="font-mono text-[11px] px-2.5 py-1 rounded-full bg-zinc-800/90 text-zinc-400 border border-white/10">
                        SOLD OUT
                      </span>
                    ) : isLowSeats ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] px-2.5 py-1 rounded-full bg-[#DC2626]/20 text-rose-200 border border-[#DC2626]/40 animate-pulse">
                        <AlertTriangle className="w-3 h-3 text-[#DC2626]" />
                        Only {event.seatsAvailable} left
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-zinc-400">
                        {event.seatsAvailable} seats open
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => setSelectedEvent(event)}
                    className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-display font-bold text-xs tracking-wide uppercase transition-all ${
                      isDisabled
                        ? 'bg-zinc-900 text-zinc-600 border border-white/5 cursor-not-allowed'
                        : 'bg-[#DC2626] hover:bg-red-500 text-white shadow-[0_0_20px_rgba(220,38,38,0.35)] cursor-pointer'
                    }`}
                  >
                    <Ticket className="w-4 h-4" />
                    <span>
                      {isPast
                        ? 'Event Started'
                        : isSoldOut
                        ? 'Sold Out'
                        : 'Book Tickets'}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Atomic Booking Modal */}
      <BookingModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBookingSuccess={handleBookingSuccess}
      />
    </div>
  );
};