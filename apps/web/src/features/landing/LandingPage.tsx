import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Compass, Flame, ShieldCheck, Sparkles, Ticket } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { CORE_EVENT_CATEGORIES } from "@nocturne/shared";
import {
  EmptyState,
  ErrorState,
  EventCard,
  EventPoster,
  LoadingState,
  SectionHeader,
} from "@/components/domain";
import { Badge, Button, SearchInput } from "@/components/ui";
import { useEventsList } from "@/hooks/useEvents";
import { formatCurrency, formatEventDate } from "@/lib/utils";

const CATEGORY_DESCRIPTIONS: Record<(typeof CORE_EVENT_CATEGORIES)[number], string> = {
  Concert: "Spatial audio, modular electronics & nocturnal orchestral sets.",
  Conference: "Single-track engineering & design symposia after hours.",
  Sports: "Floodlit endurance finals and championship nights.",
  Theatre: "Avant-garde stagings and architectural performances.",
};

export function LandingPage() {
  const [heroQuery, setHeroQuery] = useState("");
  const navigate = useNavigate();

  const { data, isLoading, isError, refetch } = useEventsList({
    page: 1,
    limit: 6,
    sortBy: "dateTime",
    sortOrder: "asc",
  });

  const featuredEvent = data?.events[0];
  const upcomingEvents = data?.events ?? [];

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = heroQuery.trim();
    navigate(trimmed ? `/events?q=${encodeURIComponent(trimmed)}` : "/events");
  };

  return (
    <div className="pb-20">
      {/* Editorial Hero */}
      <section className="nocturne-grid-bg relative overflow-hidden border-b border-white/[0.08]">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:items-center lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
            className="lg:col-span-7"
          >
            <Badge variant="lime" className="mb-5">
              <Sparkles className="h-3 w-3" />
              Season 2026 / 2027 Now Open
            </Badge>

            <h1 className="font-display text-4xl font-bold leading-[1.04] tracking-tight text-[#F5F3EE] sm:text-5xl lg:text-6xl">
              Live culture,{" "}
              <span className="font-serif text-[1.12em] font-normal italic text-[#C6F36A]">
                curated
              </span>{" "}
              for after hours.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A1A7B4] sm:text-lg">
              Discover architectural concerts, intimate stage productions, and design symposia with
              instant, atomic seat allocation.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row"
            >
              <SearchInput
                aria-label="Search upcoming events"
                placeholder="Search by artist, venue, or event code..."
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                onClear={() => setHeroQuery("")}
                className="h-12 bg-[#121722]"
              />
              <Button type="submit" size="lg" className="h-12 shrink-0 px-7">
                Explore Events
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs text-[#A1A7B4]">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#C6F36A]" />
                Zero-oversell transactional booking
              </span>
              <span className="inline-flex items-center gap-2">
                <Ticket className="h-4 w-4 text-[#38C98B]" />
                Instant cancellation &amp; seat restoration
              </span>
            </div>
          </motion.div>

          {/* Featured Spotlight */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.2, 0.8, 0.2, 1] }}
            className="lg:col-span-5"
          >
            {featuredEvent ? (
              <Link
                to={`/events/${featuredEvent.id}`}
                className="group block overflow-hidden rounded-2xl border border-white/[0.12] bg-[#121722] p-4 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)] transition-colors hover:border-[#C6F36A]/45"
              >
                <div className="relative">
                  <EventPoster src={featuredEvent.imageUrl} alt={featuredEvent.name} eager />
                  <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-[#08090D]/70 p-1 backdrop-blur-md">
                    <Badge variant="lime">
                      <Flame className="h-3 w-3" />
                      Featured
                    </Badge>
                    <Badge variant="neutral">{featuredEvent.category}</Badge>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-[#697181]">
                    <span>{featuredEvent.eventCode}</span>
                    <span>{formatEventDate(featuredEvent.dateTime)}</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-xl font-semibold text-[#F5F3EE] group-hover:text-[#C6F36A]">
                    {featuredEvent.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#A1A7B4]">{featuredEvent.venue}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3">
                    <span className="font-display text-lg font-bold text-[#F5F3EE] tabular-nums">
                      {formatCurrency(featuredEvent.ticketPrice)}
                    </span>
                    <span className="text-xs font-medium text-[#C6F36A]">
                      {featuredEvent.availableSeats} seats left →
                    </span>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="rounded-2xl border border-white/[0.09] bg-[#121722] p-8 text-center">
                <Compass className="mx-auto h-8 w-8 text-[#C6F36A]" />
                <p className="mt-3 font-display text-lg font-semibold text-[#F5F3EE]">
                  Upcoming Drops Loading
                </p>
                <p className="mt-1 text-xs text-[#A1A7B4]">
                  Browse the full event catalogue for live dates and availability.
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Category Collections */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Collections"
          title="Browse by discipline"
          description="Select a category to filter upcoming dates across global venues."
        />
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CORE_EVENT_CATEGORIES.map((category) => (
            <Link
              key={category}
              to={`/events?category=${encodeURIComponent(category)}`}
              className="group rounded-2xl border border-white/[0.09] bg-[#121722] p-5 transition-all hover:-translate-y-0.5 hover:border-[#C6F36A]/45"
            >
              <div className="flex items-center justify-between">
                <Badge variant="neutral">{category}</Badge>
                <ArrowRight className="h-4 w-4 text-[#697181] transition-transform group-hover:translate-x-1 group-hover:text-[#C6F36A]" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-[#F5F3EE] group-hover:text-[#C6F36A]">
                {category}s
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A1A7B4]">
                {CATEGORY_DESCRIPTIONS[category]}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Upcoming Releases */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="On Sale Now"
          title="Upcoming events"
          description="Real-time seat availability verified directly against PostgreSQL inventory."
          action={
            <Button variant="outline" asChild>
              <Link to="/events">
                View All Events
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          }
        />

        <div className="mt-8">
          {isLoading ? (
            <LoadingState count={6} />
          ) : isError ? (
            <ErrorState onRetry={() => void refetch()} />
          ) : upcomingEvents.length === 0 ? (
            <EmptyState
              title="No upcoming events scheduled"
              description="Check back soon for new season drops."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
