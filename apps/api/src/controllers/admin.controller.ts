import type { Request, Response } from "express";
import type { ListBookingsQuery } from "@nocturne/shared";
import { AdminService } from "../services/admin.service.js";
import { sendSuccess } from "../utils/response.js";

export class AdminController {
  constructor(private readonly adminService = new AdminService()) {}

  overview = async (_req: Request, res: Response): Promise<Response> => {
    const overview = await this.adminService.getOverview();
    return sendSuccess(res, 200, "Admin overview retrieved successfully", { overview });
  };

  bookings = async (req: Request, res: Response): Promise<Response> => {
    const query = req.query as unknown as ListBookingsQuery;
    const { bookings, meta } = await this.adminService.listAllBookings(query);
    return sendSuccess(res, 200, "All platform bookings retrieved", { bookings }, meta);
  };
}
