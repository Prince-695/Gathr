import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import {
  EVENT_CATEGORIES,
  createEventSchema,
  type CreateEventInput,
  type EventCategory,
  type EventDto,
} from "@nocturne/shared";
import {
  Button,
  DatePicker,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui";

const formSchema = createEventSchema.extend({
  dateTimeLocal: z.string().min(1, "Event date and time is required"),
}).omit({ dateTime: true });

type EventFormValues = z.infer<typeof formSchema>;

function toLocalDateTimeInput(isoString?: string): string {
  const date = isoString ? new Date(isoString) : new Date(Date.now() + 7 * 86400_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AdminEventFormDialog({
  open,
  onOpenChange,
  editingEvent,
  isSubmitting,
  onSubmitEvent,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingEvent: EventDto | null;
  isSubmitting: boolean;
  onSubmitEvent: (payload: CreateEventInput) => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      eventCode: "",
      name: "",
      description: "",
      venue: "",
      category: "Concert",
      dateTimeLocal: toLocalDateTimeInput(),
      ticketPrice: 75,
      totalSeats: 150,
      imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=85",
    },
  });

  useEffect(() => {
    if (editingEvent) {
      reset({
        eventCode: editingEvent.eventCode,
        name: editingEvent.name,
        description: editingEvent.description,
        venue: editingEvent.venue,
        category: editingEvent.category,
        dateTimeLocal: toLocalDateTimeInput(editingEvent.dateTime),
        ticketPrice: Number(editingEvent.ticketPrice),
        totalSeats: editingEvent.totalSeats,
        imageUrl: editingEvent.imageUrl,
      });
    } else if (open) {
      reset({
        eventCode: "",
        name: "",
        description: "",
        venue: "",
        category: "Concert",
        dateTimeLocal: toLocalDateTimeInput(),
        ticketPrice: 75,
        totalSeats: 150,
        imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=85",
      });
    }
  }, [editingEvent, open, reset]);

  const handleFormSubmit = (values: EventFormValues) => {
    const isoDate = new Date(values.dateTimeLocal).toISOString();
    onSubmitEvent({
      eventCode: values.eventCode,
      name: values.name,
      description: values.description,
      venue: values.venue,
      category: values.category,
      dateTime: isoDate,
      ticketPrice: Number(values.ticketPrice),
      totalSeats: Number(values.totalSeats),
      imageUrl: values.imageUrl,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editingEvent ? "Edit Event" : "Create New Event"}</DialogTitle>
          <DialogDescription>
            {editingEvent
              ? "Update catalogue metadata, pricing, or capacity (cannot go below booked seats)."
              : "Publish a new curated event with unique event code and initial seat inventory."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="evt-code" className="mb-1.5 block">
                Event Code
              </Label>
              <Input
                id="evt-code"
                placeholder="NOC-BERLIN-99"
                error={errors.eventCode?.message}
                {...register("eventCode")}
              />
              {errors.eventCode && (
                <p className="mt-1 text-xs text-[#F16D76]">{errors.eventCode.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="evt-category" className="mb-1.5 block">
                Category
              </Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => field.onChange(v as EventCategory)}
                  >
                    <SelectTrigger id="evt-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EVENT_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="evt-name" className="mb-1.5 block">
              Event Name
            </Label>
            <Input
              id="evt-name"
              placeholder="Nocturne Electronic Showcase"
              error={errors.name?.message}
              {...register("name")}
            />
            {errors.name && <p className="mt-1 text-xs text-[#F16D76]">{errors.name.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="evt-venue" className="mb-1.5 block">
                Venue
              </Label>
              <Input
                id="evt-venue"
                placeholder="Kraftwerk Berlin"
                error={errors.venue?.message}
                {...register("venue")}
              />
              {errors.venue && (
                <p className="mt-1 text-xs text-[#F16D76]">{errors.venue.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="evt-datetime" className="mb-1.5 block">
                Date &amp; Time
              </Label>
              <DatePicker
                id="evt-datetime"
                mode="datetime-local"
                error={errors.dateTimeLocal?.message}
                {...register("dateTimeLocal")}
              />
              {errors.dateTimeLocal && (
                <p className="mt-1 text-xs text-[#F16D76]">{errors.dateTimeLocal.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="evt-price" className="mb-1.5 block">
                Ticket Price (USD)
              </Label>
              <Input
                id="evt-price"
                type="number"
                step="0.01"
                min="0"
                error={errors.ticketPrice?.message}
                {...register("ticketPrice")}
              />
              {errors.ticketPrice && (
                <p className="mt-1 text-xs text-[#F16D76]">{errors.ticketPrice.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="evt-seats" className="mb-1.5 block">
                Total Capacity
              </Label>
              <Input
                id="evt-seats"
                type="number"
                step="1"
                min={editingEvent ? editingEvent.bookedSeats : 1}
                error={errors.totalSeats?.message}
                {...register("totalSeats")}
              />
              {errors.totalSeats && (
                <p className="mt-1 text-xs text-[#F16D76]">{errors.totalSeats.message}</p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="evt-image" className="mb-1.5 block">
              Poster Image URL
            </Label>
            <Input
              id="evt-image"
              type="url"
              error={errors.imageUrl?.message}
              {...register("imageUrl")}
            />
            {errors.imageUrl && (
              <p className="mt-1 text-xs text-[#F16D76]">{errors.imageUrl.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="evt-desc" className="mb-1.5 block">
              Description
            </Label>
            <Textarea
              id="evt-desc"
              placeholder="Describe the atmosphere, lineup, and stage details..."
              error={errors.description?.message}
              {...register("description")}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-[#F16D76]">{errors.description.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-white/[0.08] pt-4">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              {editingEvent ? "Save Changes" : "Publish Event"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
