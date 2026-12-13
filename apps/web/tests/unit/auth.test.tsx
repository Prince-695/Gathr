import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Route, Routes } from "react-router-dom";
import { LoginPage } from "@/features/auth/LoginPage";
import { RegisterPage } from "@/features/auth/RegisterPage";
import { useAuthStore } from "@/stores/authStore";
import { renderWithProviders } from "../utils";

describe("Authentication forms", () => {
  it("validates login form inputs and signs in a valid user", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<div>Dashboard Landing</div>} />
      </Routes>,
      ["/login"],
    );

    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText(/valid email address/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email address/i), "elena@nocturne.events");
    await user.type(screen.getByLabelText(/password/i, { selector: "input" }), "Password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText("Dashboard Landing")).toBeInTheDocument();
      expect(useAuthStore.getState().user?.email).toBe("elena@nocturne.events");
    });
  });

  it("validates registration password strength and registers successfully", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<div>User Dashboard</div>} />
      </Routes>,
      ["/register"],
    );

    await user.type(screen.getByLabelText(/full name/i), "Ada Lovelace");
    await user.type(screen.getByLabelText(/email address/i), "ada@nocturne.events");
    await user.type(screen.getByLabelText(/password/i, { selector: "input" }), "weak");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument();

    const pwdInput = screen.getByLabelText(/password/i, { selector: "input" });
    await user.clear(pwdInput);
    await user.type(pwdInput, "StrongPass123");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText("User Dashboard")).toBeInTheDocument();
    });
  });
});
