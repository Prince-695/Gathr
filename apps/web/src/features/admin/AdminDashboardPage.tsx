import { useState } from "react";
import {
  CalendarDays,
  DollarSign,
  Edit3,
  Layers,
  Plus,
  PlusCircle,
  Ticket,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BookingDto, CreateEventInput, EventDto } from "@nocturne/shared";
import {
  ConfirmationDialog,
  DataTable,
  EmptyState,
  ErrorState,
  PageHeader,
  StatCard,
  type DataTableColumn,
} from "@/components/domain";
import {
  Badge,
  Button,
  IconButton,
  Pagination,
  SearchInput,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { useAdminBookings, useAdminOverview } from "@/hooks/useAdmin";
import {
  useAddSeatsMutation,
  useCreateEventMutation,
  useDeleteEventMutation,
  useSearchEvents,
  useUpdateEventMutation,
} from "@/hooks/useEvents";
import { formatCurrency, formatEventDate } from "@/lib/utils";
import { AdminAddSeatsDialog } from "./AdminAddSeatsDialog";
import { AdminEventFormDialog } from "./AdminEventFormDialog";

export function AdminDashboardPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [eventsPage, setEventsPage] = useState(1);
  const [bookingsPage, setBookingsPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventDto | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventDto | null>(null);

  const overviewQuery = useAdminOverview();
  const eventsQuery = useSearchEvents({
    page: eventsPage,
    limit: 10,
    includePast: true,
    sortBy: "dateTime",
    sortOrder: "asc",
    ...(searchQuery.trim() ? { q: searchQuery.trim() } : {}),
  });
  const bookingsQuery = useAdminBookings({ page: bookingsPage, limit: 10 });

  const createMutation = useCreateEventMutation();
  const updateMutation = useUpdateEventMutation();
  const addSeatsMutation = useAddSeatsMutation();
  const deleteMutation = useDeleteEventMutation();

  const handleSaveEvent = (payload: CreateEventInput) => {
    if (editingEvent) {
      updateMutation.mutate(
        { id: editingEvent.id, input: payload },
        {
          onSuccess: () => {
            setFormOpen(false);
            setEditingEvent(null);
          },
        },
      );
      return;
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        setFormOpen(false);
      },
    });
  };

  const handleAddSeats = (eventId: string, seats: number) => {
    addSeatsMutation.mutate(
      { id: eventId, input: { seats } },
      {
        onSuccess: () => {
          setSeatsTarget(null);
        },
      },
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null);
      },
    });
  };

  const eventColumns: DataTableColumn<EventDto>[] = [
    {
      key: "event",
      header: "Event",
      render: (evt) => (
        <div>
          <Link
            to={`/events/${evt.id}`}
            className="font-medium text-[#F5F3EE] hover:text-[#C6F36A]"
          >
            {evt.name}
          </Link>
          <p className="mt-0.5 font-mono text-[11px] text-[#697181]">
            {evt.eventCode} · {evt.venue}
          </p>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (evt) => <Badge variant="neutral">{evt.category}</Badge>,
    },
    {
      key: "date",
      header: "Schedule",
      render: (evt) => <span className="text-xs text-[#A1A7B4]">{formatEventDate(evt.dateTime)}</span>,
    },
    {
      key: "price",
      header: "Price",
      align: "right",
      render: (evt) => <span className="tabular-nums">{formatCurrency(evt.ticketPrice)}</span>,
    },
    {
      key: "inventory",
      header: "Inventory",
      align: "right",
      render: (evt) => (
        <span className="tabular-nums text-xs">
          <strong className="text-[#38C98B]">{evt.availableSeats}</strong> / {evt.totalSeats}{" "}
          <span className="text-[#697181]">({evt.bookedSeats} sold)</span>
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (evt) => (
        <div className="flex items-center justify-end gap-1">
          <IconButton
            label={`Add seats to ${evt.name}`}
            size="sm"
            onClick={() => setSeatsTarget(evt)}
          >
            <PlusCircle className="h-4 w-4 text-[#C6F36A]" />
          </IconButton>
          <IconButton
            label={`Edit ${evt.name}`}
            size="sm"
            onClick={() => {
              setEditingEvent(evt);
              setFormOpen(true);
            }}
          >
            <Edit3 className="h-4 w-4" />
          </IconButton>
          <IconButton
            label={`Delete ${evt.name}`}
            size="sm"
            onClick={() => setDeleteTarget(evt)}
          >
            <Trash2 className="h-4 w-4 text-[#F16D76]" />
          </IconButton>
        </div>
      ),
    },
  ];

  const bookingColumns: DataTableColumn<BookingDto>[] = [
    {
      key: "ref",
      header: "Reference",
      render: (b) => <span className="font-mono text-xs text-[#C6F36A]">{b.bookingReference}</span>,
    },
    {
      key: "attendee",
      header: "Attendee",
      render: (b) => (
        <div>
          <p className="text-sm text-[#F5F3EE]">{b.user?.name ?? "Member"}</p>
          <p className="text-xs text-[#697181]">{b.user?.email ?? b.userId}</p>
        </div>
      ),
    },
    {
      key: "event",
      header: "Event",
      render: (b) => <span className="text-sm text-[#F5F3EE]">{b.event.name}</span>,
    },
    {
      key: "tickets",
      header: "Tickets",
      align: "right",
      render: (b) => <span className="tabular-nums">{b.tickets}</span>,
    },
    {
      key: "total",
      header: "Amount",
      align: "right",
      render: (b) => <span className="tabular-nums">{formatCurrency(b.totalPrice)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (b) => (
        <Badge variant={b.status === "CONFIRMED" ? "success" : "danger"}>{b.status}</Badge>
      ),
    },
  ];

  const overview = overviewQuery.data;
  const chartData =
    overview?.categoryBreakdown.map((item) => ({
      category: item.category,
      revenue: Number(item.revenue),
      ticketsSold: item.ticketsSold,
    })) ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Operations Studio"
        title="Admin Dashboard"
        description="Monitor live ticket inventory, confirmed revenue, and manage the event catalogue."
        actions={
          <Button
            onClick={() => {
              setEditingEvent(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Create Event
          </Button>
        }
      />

      {overviewQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : overviewQuery.isError ? (
        <ErrorState onRetry={() => void overviewQuery.refetch()} />
      ) : overview ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Confirmed Revenue"
              value={formatCurrency(overview.confirmedRevenue)}
              hint={`${overview.confirmedBookings} confirmed · ${overview.cancelledBookings} cancelled`}
              icon={<DollarSign className="h-4 w-4" />}
              accent
            />
            <StatCard
              label="Tickets Sold"
              value={overview.ticketsSold}
              hint={`Across ${overview.totalBookings} total booking(s)`}
              icon={<Ticket className="h-4 w-4" />}
            />
            <StatCard
              label="Seat Inventory"
              value={`${overview.availableInventorySeats} / ${overview.totalInventorySeats}`}
              hint="Available vs total capacity"
              icon={<Layers className="h-4 w-4" />}
            />
            <StatCard
              label="Events Catalogue"
              value={overview.totalEvents}
              hint={`${overview.upcomingEvents} upcoming on schedule`}
              icon={<CalendarDays className="h-4 w-4" />}
            />
          </div>

          {chartData.length > 0 && (
            <section className="mt-8 rounded-2xl border border-white/[0.09] bg-[#121722] p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
                    Revenue by Category
                  </h2>
                  <p className="text-xs text-[#A1A7B4]">
                    Confirmed ticket revenue across active event disciplines
                  </p>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
                    <XAxis dataKey="category" stroke="#A1A7B4" fontSize={12} tickLine={false} />
                    <YAxis
                      stroke="#A1A7B4"
                      fontSize={12}
                      tickLine={false}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <RechartsTooltip
                      cursor={{ fill: "rgba(198, 243, 106, 0.06)" }}
                      contentStyle={{
                        backgroundColor: "#0D1017",
                        borderColor: "rgba(255,255,255,0.12)",
                        borderRadius: "12px",
                        color: "#F5F3EE",
                      }}
                    />
                    <Bar dataKey="revenue" name="Revenue ($)" fill="#C6F36A" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </>
      ) : null}

      <Tabs defaultValue="catalogue" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <TabsList>
            <TabsTrigger value="catalogue">Event Catalogue</TabsTrigger>
            <TabsTrigger value="bookings">Platform Bookings</TabsTrigger>
          </TabsList>

          <div className="w-full sm:w-72">
            <SearchInput
              placeholder="Search catalogue..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setEventsPage(1);
              }}
              onClear={() => {
                setSearchQuery("");
                setEventsPage(1);
              }}
            />
          </div>
        </div>

        <TabsContent value="catalogue">
          {eventsQuery.isLoading ? (
            <Skeleton className="h-64 w-full rounded-2xl" />
          ) : eventsQuery.isError ? (
            <ErrorState onRetry={() => void eventsQuery.refetch()} />
          ) : !eventsQuery.data || eventsQuery.data.events.length === 0 ? (
            <EmptyState
              title="No events in catalogue"
              description="Create your first event to start accepting ticket reservations."
              action={
                <Button onClick={() => setFormOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Create Event
                </Button>
              }
            />
          ) : (
            <>
              <DataTable
                columns={eventColumns}
                rows={eventsQuery.data.events}
                getRowKey={(evt) => evt.id}
              />
              <div className="mt-6">
                <Pagination meta={eventsQuery.data.meta} onPageChange={setEventsPage} />
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="bookings">
          {bookingsQuery.isLoading ? (
            <Skeleton className="h-64 w-full rounded-2xl" />
          ) : bookingsQuery.isError ? (
            <ErrorState onRetry={() => void bookingsQuery.refetch()} />
          ) : !bookingsQuery.data || bookingsQuery.data.bookings.length === 0 ? (
            <EmptyState
              title="No bookings recorded yet"
              description="Customer ticket reservations will appear here in real time."
            />
          ) : (
            <>
              <DataTable
                columns={bookingColumns}
                rows={bookingsQuery.data.bookings}
                getRowKey={(b) => b.id}
              />
              <div className="mt-6">
                <Pagination meta={bookingsQuery.data.meta} onPageChange={setBookingsPage} />
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>

      <AdminEventFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingEvent(null);
        }}
        editingEvent={editingEvent}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onSubmitEvent={handleSaveEvent}
      />

      <AdminAddSeatsDialog
        event={seatsTarget}
        onOpenChange={(open) => {
          if (!open) setSeatsTarget(null);
        }}
        isSubmitting={addSeatsMutation.isPending}
        onAddSeats={handleAddSeats}
      />

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete event?"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}" (${deleteTarget.eventCode})? Events with historical bookings are protected and cannot be deleted.`
            : ""
        }
        confirmLabel="Delete Event"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
