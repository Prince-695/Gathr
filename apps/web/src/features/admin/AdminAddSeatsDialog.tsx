import { useState } from "react";
import type { EventDto } from "@nocturne/shared";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
} from "@/components/ui";

export function AdminAddSeatsDialog({
  event,
  onOpenChange,
  isSubmitting,
  onAddSeats,
}: {
  event: EventDto | null;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onAddSeats: (eventId: string, seats: number) => void;
}) {
  const [seatsInput, setSeatsInput] = useState("25");
  const parsed = Number.parseInt(seatsInput, 10);
  const isValid = Number.isInteger(parsed) && parsed >= 1 && parsed <= 100000;

  return (
    <Dialog open={Boolean(event)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Additional Seats</DialogTitle>
          <DialogDescription>
            {event
              ? `Expand capacity for "${event.name}". Current availability: ${event.availableSeats} / ${event.totalSeats} seats.`
              : ""}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (event && isValid) {
              onAddSeats(event.id, parsed);
            }
          }}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="add-seats-qty" className="mb-1.5 block">
              Seats to Add
            </Label>
            <Input
              id="add-seats-qty"
              type="number"
              min="1"
              max="100000"
              step="1"
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!isValid} isLoading={isSubmitting}>
              Add Seats
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
