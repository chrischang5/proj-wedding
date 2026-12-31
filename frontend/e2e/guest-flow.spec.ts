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

test("the Our Story link scrolls to the timeline", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Our Story" }).click();

  await expect(page).toHaveURL("/#story");
  await expect(
    page.getByRole("heading", { name: "Our story" }),
  ).toBeInViewport();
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

test("an invite code can open the registry instead", async ({ page }) => {
  await enterCode(page);
  await page
    .getByRole("button", { name: "Gift registry", exact: true })
    .click();

  await expect(page).toHaveURL(`/invite/${CODE}/registry`);
  await expect(
    page.getByRole("heading", { name: "Gift registry" }),
  ).toBeVisible();
});

test("a registry link with an emoji in its code is not found", async ({
  page,
}) => {
  await page.goto(`/invite/${CODE}✨/registry`);

  await expect(
    page.getByRole("heading", { name: "We couldn’t find that invitation" }),
  ).toBeVisible();
});

test("a guest can claim a gift and give it back", async ({ page }) => {
  await page.goto(`/invite/${CODE}/registry`);
  await page.getByRole("button", { name: "Toaster" }).click();
  const dialog = page.getByRole("dialog", { name: "Toaster" });

  await dialog.getByRole("button", { name: "Claim this gift" }).click();
  await expect(dialog.getByText("You’re giving this gift.")).toBeVisible();

  await dialog.getByRole("button", { name: "Unclaim gift" }).click();
  await expect(
    dialog.getByText("No one has claimed this gift yet."),
  ).toBeVisible();
});

test("the registry sorts by price and keeps the sort after a reload", async ({
  page,
}) => {
  await page.goto(`/invite/${CODE}/registry`);
  const gifts = page.getByRole("heading", { level: 2 });
  await expect(gifts).toHaveText(["Tea kettle", "Toaster"]);

  await page.getByLabel("Sort by").selectOption("Price, low to high");
  await expect(gifts).toHaveText(["Toaster", "Tea kettle"]);

  await page.reload();
  await expect(gifts).toHaveText(["Toaster", "Tea kettle"]);
});
