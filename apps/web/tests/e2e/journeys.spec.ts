import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const SCREENSHOTS_DIR = path.resolve(currentDir, "../../../../screenshots");

test.describe("NOCTURNE Full-Stack E2E Journeys", () => {
  test("User journey: register, discover, search, book tickets, cancel, and verify seat restoration", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page.getByRole("heading", { name: /live culture/i })).toBeVisible();
    await expect(page.getByText("Klangwerk: Sub-Bass & Strings")).toBeVisible();
    await page.waitForFunction(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      return imgs.length > 0 && imgs.slice(0, 2).every((img) => img.complete);
    });
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, "01-landing.png"), fullPage: false });

    // Register a new user
    await page.getByRole("link", { name: "Create Account" }).click();
    await page.getByLabel("Full Name").fill("Playwright Attendee");
    await page.getByLabel("Email Address").fill("attendee.e2e@nocturne.events");
    await page.getByLabel("Password", { exact: true }).fill("StrongPass123");
    await page.getByRole("button", { name: "Create Account" }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/welcome back, playwright attendee/i)).toBeVisible();

    // Browse & search events
    await page.getByRole("link", { name: "Events", exact: true }).click();
    await expect(page).toHaveURL(/\/events/);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, "02-events.png"), fullPage: false });

    await page.getByLabel("Search").fill("Klangwerk");
    await expect(page.getByText("Klangwerk: Sub-Bass & Strings")).toBeVisible();

    // Open event details
    await page.getByText("Klangwerk: Sub-Bass & Strings").click();
    await expect(page).toHaveURL(/\/events\/.+/);
    await expect(page.getByText("320 Available")).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, "03-event-detail.png"),
      fullPage: false,
    });

    // Book 3 tickets
    await page.getByRole("button", { name: "Increase ticket quantity" }).click();
    await page.getByRole("button", { name: "Increase ticket quantity" }).click();
    await expect(page.getByTestId("ticket-quantity")).toHaveText("3");
    await expect(page.getByTestId("booking-total")).toHaveText("$255.00");

    await page.getByRole("button", { name: /confirm 3 tickets/i }).click();
    await expect(page.getByText(/reservation confirmed/i)).toBeVisible();
    await expect(page.getByText("317 Available")).toBeVisible();

    const eventUrl = page.url();

    // View booking in My Bookings and cancel it
    await page.getByRole("link", { name: /view in my bookings/i }).click();
    await expect(page).toHaveURL(/\/bookings/);
    await expect(page.getByText("Klangwerk: Sub-Bass & Strings")).toBeVisible();
    await expect(page.getByText("$255.00")).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, "04-my-bookings.png"),
      fullPage: false,
    });

    await page.getByRole("button", { name: "Cancel Booking" }).click();
    await page.getByRole("button", { name: "Yes, Cancel Booking" }).click();
    await expect(page.getByText(/and restored 3 seat\(s\)/i)).toBeVisible();
    await expect(page.getByRole("button", { name: "Cancel Booking" })).not.toBeVisible();

    // Verify seats were restored back to 320
    await page.goto(eventUrl);
    await expect(page.getByText("320 Available")).toBeVisible();
  });

  test("Admin journey: log in, create event, edit, add seats, and delete eligible event", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login");

    const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@nocturne.events";
    const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe!Nocturne2026";

    await page.getByLabel("Email Address").fill(adminEmail);
    await page.getByLabel("Password", { exact: true }).fill(adminPassword);
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByRole("heading", { name: "Admin Dashboard" })).toBeVisible();

    // Create event
    await page.getByRole("button", { name: "Create Event" }).click();
    await page.getByLabel("Event Code").fill("NOC-E2E-99");
    await page.getByLabel("Event Name").fill("E2E Nocturne Gala");
    await page.getByLabel("Venue").fill("Nocturne Hall, Berlin");
    await page.getByLabel("Ticket Price (USD)").fill("120");
    await page.getByLabel("Total Capacity").fill("100");
    await page
      .getByLabel("Description")
      .fill("End-to-end verified showcase event created from Admin Studio.");
    await page.getByRole("button", { name: "Publish Event" }).click();

    await expect(page.getByRole("link", { name: "E2E Nocturne Gala", exact: true })).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, "05-admin-dashboard.png"),
      fullPage: false,
    });

    // Edit event
    await page.getByRole("button", { name: "Edit E2E Nocturne Gala" }).click();
    await page.getByLabel("Event Name").fill("E2E Nocturne Gala Updated");
    await page.getByRole("button", { name: "Save Changes" }).click();
    await expect(
      page.getByRole("link", { name: "E2E Nocturne Gala Updated", exact: true }),
    ).toBeVisible();

    // Add 25 seats -> 125 / 125
    await page.getByRole("button", { name: "Add seats to E2E Nocturne Gala Updated" }).click();
    await page.getByLabel("Seats to Add").fill("25");
    await page.getByRole("button", { name: "Add Seats" }).click();
    await expect(page.getByText("125 / 125")).toBeVisible();

    // Delete eligible event
    await page.getByRole("button", { name: "Delete E2E Nocturne Gala Updated" }).click();
    await page.getByRole("button", { name: "Delete Event" }).click();
    await expect(
      page.getByRole("link", { name: "E2E Nocturne Gala Updated", exact: true }),
    ).not.toBeVisible();

    // Capture mobile responsive screenshot on Events page
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/events");
    await expect(page.getByText("Klangwerk: Sub-Bass & Strings")).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, "06-mobile-events.png"),
      fullPage: false,
    });
  });
});
