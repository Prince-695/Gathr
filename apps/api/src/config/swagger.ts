import type { JsonObject } from "swagger-ui-express";

export const openApiSpec: JsonObject = {
  openapi: "3.0.3",
  info: {
    title: "NOCTURNE Event Ticket Booking API",
    version: "1.0.0",
    description:
      "Production REST API for NOCTURNE — event discovery, transactional ticket booking, cancellation with atomic seat restoration, and administrative inventory management.",
  },
  servers: [{ url: "/api", description: "API Base Path" }],
  tags: [
    { name: "Health", description: "Service health checks" },
    { name: "Auth", description: "Authentication & session management" },
    { name: "Events", description: "Event discovery, search, and admin management" },
    { name: "Bookings", description: "Transactional ticket booking & cancellation" },
    { name: "Admin", description: "Administrative analytics and platform oversight" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "API and PostgreSQL health check",
        responses: { "200": { description: "Healthy" } },
      },
    },
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register a new user account",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string", example: "Elena Vance" },
                  email: { type: "string", format: "email", example: "elena@nocturne.events" },
                  password: { type: "string", example: "StrongPass123" },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Account created with accessToken and httpOnly refresh cookie" },
          "409": { description: "Email already registered" },
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Authenticate with email and password",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email" },
                  password: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Authenticated" },
          "401": { description: "Invalid credentials" },
        },
      },
    },
    "/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Rotate refresh cookie and issue new access token",
        responses: {
          "200": { description: "Token rotated" },
          "401": { description: "Invalid or revoked refresh token" },
        },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Revoke active refresh session and clear cookie",
        responses: { "200": { description: "Logged out" } },
      },
    },
    "/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Get current authenticated user",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Authenticated user profile" },
          "401": { description: "Unauthorized" },
        },
      },
    },
    "/events": {
      get: {
        tags: ["Events"],
        summary: "List upcoming events with pagination and sorting",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 12 } },
          { name: "sortBy", in: "query", schema: { type: "string", default: "dateTime" } },
          { name: "sortOrder", in: "query", schema: { type: "string", enum: ["asc", "desc"] } },
          { name: "includePast", in: "query", schema: { type: "boolean", default: false } },
        ],
        responses: { "200": { description: "Paginated event list" } },
      },
      post: {
        tags: ["Events"],
        summary: "Create a new event (ADMIN)",
        security: [{ bearerAuth: [] }],
        responses: {
          "201": { description: "Event created" },
          "403": { description: "Admin access required" },
          "409": { description: "Duplicate eventCode" },
        },
      },
    },
    "/events/search": {
      get: {
        tags: ["Events"],
        summary: "Search and filter events",
        parameters: [
          { name: "q", in: "query", schema: { type: "string" } },
          { name: "venue", in: "query", schema: { type: "string" } },
          { name: "category", in: "query", schema: { type: "string" } },
          { name: "dateFrom", in: "query", schema: { type: "string", format: "date-time" } },
          { name: "dateTo", in: "query", schema: { type: "string", format: "date-time" } },
          { name: "minPrice", in: "query", schema: { type: "number" } },
          { name: "maxPrice", in: "query", schema: { type: "number" } },
        ],
        responses: { "200": { description: "Filtered event list" } },
      },
    },
    "/events/{id}": {
      get: {
        tags: ["Events"],
        summary: "Get event details by UUID",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Event details" }, "404": { description: "Not found" } },
      },
      put: {
        tags: ["Events"],
        summary: "Update event details (ADMIN)",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Updated" }, "400": { description: "Invalid capacity" } },
      },
      delete: {
        tags: ["Events"],
        summary: "Delete an eligible event with no bookings (ADMIN)",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Deleted" }, "409": { description: "Event has existing bookings" } },
      },
    },
    "/events/{id}/add-seats": {
      post: {
        tags: ["Events"],
        summary: "Add capacity seats to an event (ADMIN)",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Seats added" } },
      },
    },
    "/events/{id}/book": {
      post: {
        tags: ["Bookings"],
        summary: "Book tickets transactionally with row-level inventory locking",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["tickets"],
                properties: { tickets: { type: "integer", minimum: 1, maximum: 20 } },
              },
            },
          },
        },
        responses: {
          "201": { description: "Booking confirmed" },
          "409": { description: "Insufficient seats or event already started" },
        },
      },
    },
    "/bookings/me": {
      get: {
        tags: ["Bookings"],
        summary: "List authenticated user's bookings",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "User bookings" } },
      },
    },
    "/bookings/{id}/cancel": {
      post: {
        tags: ["Bookings"],
        summary: "Cancel a confirmed booking and restore seats transactionally",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: {
          "200": { description: "Booking cancelled" },
          "403": { description: "Cannot cancel another user's booking" },
          "409": { description: "Already cancelled or event already started" },
        },
      },
    },
    "/admin/overview": {
      get: {
        tags: ["Admin"],
        summary: "Platform inventory and revenue overview (ADMIN)",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Admin overview metrics" } },
      },
    },
    "/admin/bookings": {
      get: {
        tags: ["Admin"],
        summary: "List all bookings across users (ADMIN)",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Paginated bookings" } },
      },
    },
  },
};
