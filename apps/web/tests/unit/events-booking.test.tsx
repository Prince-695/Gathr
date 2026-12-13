import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { Route, Routes } from "react-router-dom";
import { EventDetailPage } from "@/features/events/EventDetailPage";
import { EventsPage } from "@/features/events/EventsPage";
import { useAuthStore } from "@/stores/authStore";
import { mockEvents, server } from "../mocks/server";
import { renderWithProviders } from "../utils";

describe("Events Discovery & Booking UI", () => {
  it("renders event listing, supports search filtering, and handles API errors", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/events" element={<EventsPage />} />
      </Routes>,
      ["/events"],
    );

    expect(await screen.findByText("Klangwerk Live")).toBeInTheDocument();
    expect(screen.getByText("Systems After Dark")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/search/i), "Klangwerk");
    await waitFor(() => {
      expect(screen.getByText("Klangwerk Live")).toBeInTheDocument();
      expect(screen.queryByText("Systems After Dark")).not.toBeInTheDocument();
    });

    server.use(
      http.get("*/api/events/search", () =>
        HttpResponse.json({ success: false, message: "Server failure" }, { status: 500 }),
      ),
    );
    renderWithProviders(
      <Routes>
        <Route path="/events" element={<EventsPage />} />
      </Routes>,
      ["/events?q=TriggerError"],
    );
    expect(await screen.findByText(/could not load events/i)).toBeInTheDocument();
  });

  it("updates booking total with ticket quantity and confirms booking", async () => {
    const user = userEvent.setup();
    useAuthStore.setState({
      user: {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Elena Vance",
        email: "elena@nocturne.events",
        role: "USER",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      accessToken: "mock-access-token",
      isHydrating: false,
    });

    renderWithProviders(
      <Routes>
        <Route path="/events/:id" element={<EventDetailPage />} />
      </Routes>,
      [`/events/${mockEvents[0]!.id}`],
    );

    expect(await screen.findByText("Klangwerk Live")).toBeInTheDocument();
    expect(screen.getByTestId("booking-total")).toHaveTextContent("$80.00");

    await user.click(screen.getByRole("button", { name: /increase ticket quantity/i }));
    await user.click(screen.getByRole("button", { name: /increase ticket quantity/i }));

    expect(screen.getByTestId("ticket-quantity")).toHaveTextContent("3");
    expect(screen.getByTestId("booking-total")).toHaveTextContent("$240.00");

    await user.click(screen.getByRole("button", { name: /confirm 3 tickets/i }));

    expect(await screen.findByText(/reservation confirmed — noc-new1234/i)).toBeInTheDocument();
  });

  it("disables booking button for sold-out events", async () => {
    useAuthStore.setState({
      user: {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Elena Vance",
        email: "elena@nocturne.events",
        role: "USER",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      accessToken: "mock-access-token",
      isHydrating: false,
    });

    renderWithProviders(
      <Routes>
        <Route path="/events/:id" element={<EventDetailPage />} />
      </Routes>,
      [`/events/${mockEvents[1]!.id}`],
    );

    const soldOutBtn = await screen.findByRole("button", { name: /sold out/i });
    expect(soldOutBtn).toBeDisabled();
  });
});
