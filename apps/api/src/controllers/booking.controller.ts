import type { Request, Response } from "express";
import type { CreateBookingInput, ListBookingsQuery } from "@nocturne/shared";
import { UnauthorizedError } from "../errors/AppError.js";
import { BookingService } from "../services/booking.service.js";
import { sendSuccess } from "../utils/response.js";

export class BookingController {
  constructor(private readonly bookingService = new BookingService()) {}

  book = async (req: Request, res: Response): Promise<Response> => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }
    const booking = await this.bookingService.bookTickets(
      req.user.id,
      String(req.params.id ?? ""),
      req.body as CreateBookingInput,
    );
    return sendSuccess(res, 201, "Tickets booked successfully", { booking });
  };

  myBookings = async (req: Request, res: Response): Promise<Response> => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }
    const query = req.query as unknown as ListBookingsQuery;
    const { bookings, meta } = await this.bookingService.getMyBookings(req.user.id, query);
    return sendSuccess(res, 200, "Bookings retrieved successfully", { bookings }, meta);
  };

  cancel = async (req: Request, res: Response): Promise<Response> => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }
    const booking = await this.bookingService.cancelBooking(
      req.user.id,
      String(req.params.id ?? ""),
    );
    return sendSuccess(res, 200, "Booking cancelled and seats restored", { booking });
  };
}
