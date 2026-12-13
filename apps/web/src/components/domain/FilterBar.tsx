import { RotateCcw } from "lucide-react";
import { EVENT_CATEGORIES, type EventCategory } from "@nocturne/shared";
import {
  Button,
  DatePicker,
  Input,
  Label,
  SearchInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";

export interface EventFilterState {
  q: string;
  category: EventCategory | "ALL";
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
  sortBy: "dateTime" | "ticketPrice" | "availableSeats" | "name";
  sortOrder: "asc" | "desc";
}

export function FilterBar({
  filters,
  onChange,
  onReset,
}: {
  filters: EventFilterState;
  onChange: (next: Partial<EventFilterState>) => void;
  onReset: () => void;
}) {
  const hasActiveFilters =
    Boolean(filters.q) ||
    filters.category !== "ALL" ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    Boolean(filters.minPrice) ||
    Boolean(filters.maxPrice);

  return (
    <section
      aria-label="Event filters"
      className="rounded-2xl border border-white/[0.09] bg-[#121722] p-4 sm:p-5"
    >
      <div className="grid gap-3.5 md:grid-cols-12">
        <div className="md:col-span-4">
          <Label htmlFor="filter-search" className="mb-1.5 block">
            Search
          </Label>
          <SearchInput
            id="filter-search"
            placeholder="Event, venue, or code..."
            value={filters.q}
            onChange={(e) => onChange({ q: e.target.value })}
            onClear={() => onChange({ q: "" })}
          />
        </div>

        <div className="md:col-span-2">
          <Label htmlFor="filter-category" className="mb-1.5 block">
            Category
          </Label>
          <Select
            value={filters.category}
            onValueChange={(value) => onChange({ category: value as EventCategory | "ALL" })}
          >
            <SelectTrigger id="filter-category" aria-label="Filter by category">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Categories</SelectItem>
              {EVENT_CATEGORIES.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="md:col-span-2">
          <Label htmlFor="filter-date-from" className="mb-1.5 block">
            From Date
          </Label>
          <DatePicker
            id="filter-date-from"
            value={filters.dateFrom}
            onChange={(e) => onChange({ dateFrom: e.target.value })}
          />
        </div>

        <div className="md:col-span-2">
          <Label htmlFor="filter-date-to" className="mb-1.5 block">
            To Date
          </Label>
          <DatePicker
            id="filter-date-to"
            value={filters.dateTo}
            onChange={(e) => onChange({ dateTo: e.target.value })}
          />
        </div>

        <div className="md:col-span-2">
          <Label htmlFor="filter-sort" className="mb-1.5 block">
            Sort By
          </Label>
          <Select
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onValueChange={(value) => {
              const [sortBy, sortOrder] = value.split(":") as [
                EventFilterState["sortBy"],
                EventFilterState["sortOrder"],
              ];
              onChange({ sortBy, sortOrder });
            }}
          >
            <SelectTrigger id="filter-sort" aria-label="Sort events">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dateTime:asc">Soonest First</SelectItem>
              <SelectItem value="dateTime:desc">Latest First</SelectItem>
              <SelectItem value="ticketPrice:asc">Price: Low to High</SelectItem>
              <SelectItem value="ticketPrice:desc">Price: High to Low</SelectItem>
              <SelectItem value="availableSeats:desc">Most Seats Left</SelectItem>
              <SelectItem value="name:asc">Name (A-Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-end justify-between gap-3 border-t border-white/[0.07] pt-3.5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-32">
            <Label htmlFor="filter-min-price" className="mb-1 block">
              Min Price ($)
            </Label>
            <Input
              id="filter-min-price"
              type="number"
              min="0"
              step="1"
              placeholder="0"
              value={filters.minPrice}
              onChange={(e) => onChange({ minPrice: e.target.value })}
            />
          </div>
          <div className="w-32">
            <Label htmlFor="filter-max-price" className="mb-1 block">
              Max Price ($)
            </Label>
            <Input
              id="filter-max-price"
              type="number"
              min="0"
              step="1"
              placeholder="500"
              value={filters.maxPrice}
              onChange={(e) => onChange({ maxPrice: e.target.value })}
            />
          </div>
        </div>

        {hasActiveFilters && (
          <Button type="button" variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </Button>
        )}
      </div>
    </section>
  );
}
