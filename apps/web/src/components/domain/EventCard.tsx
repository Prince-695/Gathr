import { motion } from "framer-motion";
import { ArrowUpRight, CalendarDays, MapPin, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import type { EventDto } from "@nocturne/shared";
import { Badge } from "@/components/ui";
import { formatCurrency, formatEventDate, formatEventTime } from "@/lib/utils";
import { EventPoster } from "./EventPoster";

export function EventCard({ event }: { event: EventDto }) {
  const isSoldOut = event.availableSeats === 0;
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isLowStock = !isSoldOut && event.availableSeats <= Math.max(10, Math.floor(event.totalSeats * 0.15));

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121722] transition-colors hover:border-white/[0.2]"
    >
      <Link to={`/events/${event.id}`} className="flex h-full flex-col">
        <div className="relative p-3 pb-0">
          <EventPoster src={event.imageUrl} alt={event.name} />
          <div className="absolute left-5 top-5 flex flex-wrap items-center gap-1.5">
            <Badge variant="lime">{event.category}</Badge>
            {isSoldOut && <Badge variant="danger">Sold Out</Badge>}
            {!isSoldOut && isLowStock && <Badge variant="warning">Low Inventory</Badge>}
            {isPast && <Badge variant="neutral">Past</Badge>}
          </div>
          <span className="absolute right-5 bottom-3 rounded-lg border border-white/[0.12] bg-[#08090D]/85 px-2.5 py-1 text-xs font-semibold text-[#F5F3EE] backdrop-blur-md tabular-nums">
            {formatCurrency(event.ticketPrice)}
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-between p-5 pt-4">
          <div>
            <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-[#697181]">
              <span>{event.eventCode}</span>
              <span className="tabular-nums">{formatEventTime(event.dateTime)}</span>
            </div>
            <h3 className="mt-1.5 line-clamp-2 font-display text-lg font-semibold text-[#F5F3EE] transition-colors group-hover:text-[#C6F36A]">
              {event.name}
            </h3>
            <div className="mt-3 space-y-1.5 text-xs text-[#A1A7B4]">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#C6F36A]" aria-hidden="true" />
                <span>{formatEventDate(event.dateTime)}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#A1A7B4]" aria-hidden="true" />
                <span className="truncate">{event.venue}</span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#A1A7B4] tabular-nums">
              <Ticket className="h-3.5 w-3.5 text-[#38C98B]" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-[#F5F3EE]">{event.availableSeats}</strong> /{" "}
                {event.totalSeats} seats
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C6F36A]">
              {isSoldOut || isPast ? "View details" : "Reserve"}
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
