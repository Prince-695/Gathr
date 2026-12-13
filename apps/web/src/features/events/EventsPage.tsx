import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { EventCategory } from "@nocturne/shared";
import {
  EmptyState,
  ErrorState,
  EventCard,
  FilterBar,
  LoadingState,
  PageHeader,
  type EventFilterState,
} from "@/components/domain";
import { Button, Pagination } from "@/components/ui";
import { useSearchEvents } from "@/hooks/useEvents";

const DEFAULT_FILTERS: EventFilterState = {
  q: "",
  category: "ALL",
  dateFrom: "",
  dateTo: "",
  minPrice: "",
  maxPrice: "",
  sortBy: "dateTime",
  sortOrder: "asc",
};

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const filters = useMemo<EventFilterState>(
    () => ({
      q: searchParams.get("q") ?? "",
      category: (searchParams.get("category") as EventCategory | null) ?? "ALL",
      dateFrom: searchParams.get("dateFrom") ?? "",
      dateTo: searchParams.get("dateTo") ?? "",
      minPrice: searchParams.get("minPrice") ?? "",
      maxPrice: searchParams.get("maxPrice") ?? "",
      sortBy: (searchParams.get("sortBy") as EventFilterState["sortBy"] | null) ?? "dateTime",
      sortOrder: (searchParams.get("sortOrder") as EventFilterState["sortOrder"] | null) ?? "asc",
    }),
    [searchParams],
  );

  const apiParams = useMemo(() => {
    const minPriceNum = filters.minPrice !== "" ? Number(filters.minPrice) : undefined;
    const maxPriceNum = filters.maxPrice !== "" ? Number(filters.maxPrice) : undefined;
    return {
      page,
      limit: 9,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
      ...(filters.q.trim() ? { q: filters.q.trim() } : {}),
      ...(filters.category !== "ALL" ? { category: filters.category } : {}),
      ...(filters.dateFrom ? { dateFrom: new Date(`${filters.dateFrom}T00:00:00.000Z`).toISOString() } : {}),
      ...(filters.dateTo ? { dateTo: new Date(`${filters.dateTo}T23:59:59.999Z`).toISOString() } : {}),
      ...(minPriceNum !== undefined && !Number.isNaN(minPriceNum) ? { minPrice: minPriceNum } : {}),
      ...(maxPriceNum !== undefined && !Number.isNaN(maxPriceNum) ? { maxPrice: maxPriceNum } : {}),
    };
  }, [filters, page]);

  const { data, isLoading, isError, error, refetch } = useSearchEvents(apiParams);

  const updateFilters = (patch: Partial<EventFilterState>) => {
    const merged = { ...filters, ...patch };
    const next = new URLSearchParams();
    if (merged.q) next.set("q", merged.q);
    if (merged.category !== "ALL") next.set("category", merged.category);
    if (merged.dateFrom) next.set("dateFrom", merged.dateFrom);
    if (merged.dateTo) next.set("dateTo", merged.dateTo);
    if (merged.minPrice) next.set("minPrice", merged.minPrice);
    if (merged.maxPrice) next.set("maxPrice", merged.maxPrice);
    if (merged.sortBy !== DEFAULT_FILTERS.sortBy) next.set("sortBy", merged.sortBy);
    if (merged.sortOrder !== DEFAULT_FILTERS.sortOrder) next.set("sortOrder", merged.sortOrder);
    next.set("page", "1");
    setSearchParams(next);
  };

  const handlePageChange = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
  };

  const handleReset = () => {
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Catalogue"
        title="Upcoming Events"
        description="Search live performances, filter by price or schedule, and lock seats instantly."
      />

      <FilterBar filters={filters} onChange={updateFilters} onReset={handleReset} />

      <div className="mt-8">
        {isLoading ? (
          <LoadingState count={6} />
        ) : isError ? (
          <ErrorState
            title="Could not load events"
            description={error instanceof Error ? error.message : "Failed to fetch events"}
            onRetry={() => void refetch()}
          />
        ) : !data || data.events.length === 0 ? (
          <EmptyState
            title="No events match your filters"
            description="Try broadening your price range, date window, or clearing active search terms."
            action={
              <Button variant="secondary" onClick={handleReset}>
                Clear All Filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
            <div className="mt-10">
              <Pagination meta={data.meta} onPageChange={handlePageChange} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
