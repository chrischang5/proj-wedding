import { expect, test, type Page } from "@playwright/test";

const CODE = "e2e00000-0000-4000-8000-000000000001";

async function enterCode(page: Page) {
  await page.goto("/invite");
  await page.getByLabel("Enter your personal invite code").fill(CODE);
}

test("a correct invite code opens the invitation", async ({ page }) => {
  await enterCode(page);
  await page.getByRole("button", { name: "RSVP", exact: true }).click();

  await expect(page).toHaveURL(`/invite/${CODE}`);
  await expect(
    page.getByRole("heading", { name: "The Bennet Family" }),
  ).toBeVisible();
});

test("opening an invitation offline asks to try again", async ({
  page,
  context,
}) => {
  await enterCode(page);
  await context.setOffline(true);
  await page.getByRole("button", { name: "RSVP", exact: true }).click();

  await expect(
    page.getByText("We couldn’t check your code just now. Please try again."),
  ).toBeVisible();
});

test("sending an RSVP offline keeps the answers", async ({ page, context }) => {
  await page.goto(`/invite/${CODE}`);
  const jane = page.getByRole("group", { name: "Jane Bennet" });
  const charles = page.getByRole("group", { name: "Charles Bingley" });
  const dietary = page.getByLabel("Dietary needs (optional)");
  const email = page.getByLabel("Email", { exact: true });

  await jane.getByText("Joyfully accepts").click();
  await dietary.fill("Vegetarian");
  await charles.getByText("Regretfully declines").click();
  await email.fill("jane@example.com");

  await context.setOffline(true);
  await page.getByRole("button", { name: "Send RSVP" }).click();

  await expect(
    page.getByText("We couldn’t save your response. Please try again."),
  ).toBeVisible();
  await expect(jane.getByLabel("Joyfully accepts")).toBeChecked();
  await expect(dietary).toHaveValue("Vegetarian");
  await expect(charles.getByLabel("Regretfully declines")).toBeChecked();
  await expect(email).toHaveValue("jane@example.com");
});
