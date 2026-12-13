import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/components/domain/ProtectedRoute";
import { AdminDashboardPage } from "@/features/admin/AdminDashboardPage";
import { MyBookingsPage } from "@/features/bookings/MyBookingsPage";
import { useAuthStore } from "@/stores/authStore";
import { renderWithProviders } from "../utils";

describe("My Bookings & Admin RBAC", () => {
  it("lists user bookings and executes cancellation after confirmation dialog", async () => {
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
        <Route path="/bookings" element={<MyBookingsPage />} />
      </Routes>,
      ["/bookings"],
    );

    expect(await screen.findByText("NOC-TEST8899")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /cancel booking/i }));
    expect(await screen.findByText(/cancel this reservation\?/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /yes, cancel booking/i }));

    await waitFor(() => {
      expect(screen.queryByText(/cancel this reservation\?/i)).not.toBeInTheDocument();
    });
  });

  it("blocks ordinary USER from accessing AdminDashboard and renders it for ADMIN", async () => {
    useAuthStore.setState({
      user: {
        id: "u1",
        name: "Regular User",
        email: "user@nocturne.events",
        role: "USER",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      accessToken: "mock-token",
      isHydrating: false,
    });

    renderWithProviders(
      <Routes>
        <Route path="/dashboard" element={<div>Member Dashboard</div>} />
        <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Route>
      </Routes>,
      ["/admin"],
    );

    expect(await screen.findByText("Member Dashboard")).toBeInTheDocument();
    expect(screen.queryByText("Admin Dashboard")).not.toBeInTheDocument();

    useAuthStore.setState({
      user: {
        id: "a1",
        name: "Nocturne Admin",
        email: "admin@nocturne.events",
        role: "ADMIN",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      accessToken: "mock-admin-token",
      isHydrating: false,
    });

    renderWithProviders(
      <Routes>
        <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Route>
      </Routes>,
      ["/admin"],
    );

    expect(await screen.findByText("Admin Dashboard")).toBeInTheDocument();
    expect(await screen.findByText("$160.00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create event/i })).toBeInTheDocument();
  });
});
