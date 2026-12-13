import type { Request, Response } from "express";
import type {
  AddSeatsInput,
  CreateEventInput,
  ListEventsQuery,
  SearchEventsQuery,
  UpdateEventInput,
} from "@nocturne/shared";
import { EventService } from "../services/event.service.js";
import { sendSuccess } from "../utils/response.js";

export class EventController {
  constructor(private readonly eventService = new EventService()) {}

  list = async (req: Request, res: Response): Promise<Response> => {
    const query = req.query as unknown as ListEventsQuery;
    const { events, meta } = await this.eventService.listUpcomingEvents(query);
    return sendSuccess(res, 200, "Events retrieved successfully", { events }, meta);
  };

  search = async (req: Request, res: Response): Promise<Response> => {
    const query = req.query as unknown as SearchEventsQuery;
    const { events, meta } = await this.eventService.searchEvents(query);
    return sendSuccess(res, 200, "Events search completed", { events }, meta);
  };

  getById = async (req: Request, res: Response): Promise<Response> => {
    const event = await this.eventService.getEventById(String(req.params.id ?? ""));
    return sendSuccess(res, 200, "Event retrieved successfully", { event });
  };

  create = async (req: Request, res: Response): Promise<Response> => {
    const event = await this.eventService.createEvent(req.body as CreateEventInput);
    return sendSuccess(res, 201, "Event created successfully", { event });
  };

  update = async (req: Request, res: Response): Promise<Response> => {
    const event = await this.eventService.updateEvent(
      String(req.params.id ?? ""),
      req.body as UpdateEventInput,
    );
    return sendSuccess(res, 200, "Event updated successfully", { event });
  };

  addSeats = async (req: Request, res: Response): Promise<Response> => {
    const event = await this.eventService.addSeats(
      String(req.params.id ?? ""),
      req.body as AddSeatsInput,
    );
    return sendSuccess(res, 200, "Seats added successfully", { event });
  };

  remove = async (req: Request, res: Response): Promise<Response> => {
    await this.eventService.deleteEvent(String(req.params.id ?? ""));
    return sendSuccess(res, 200, "Event deleted successfully", { deleted: true });
  };
}
