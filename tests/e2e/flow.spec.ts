import { expect, test } from "@playwright/test";
import { latestMail, linkFrom, signIn } from "./utils";

/**
 * End-to-end acceptance flow using the clearly labelled development adapters
 * (sample AI assessment, dev email outbox, simulated checkout).
 */
test.describe.serial("customer to paid project", () => {
  let projectUrl = "";
  let adminProjectUrl = "";
  const customer = "customer@norq.test";

  test("anonymous prompt → assessment → refine → submit", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Intelligence.");
    await page.getByRole("button", { name: "Build a website" }).click();
    const composer = page.getByLabel("Describe what you would like to accomplish");
    await expect(composer).toHaveValue(/modern website/);
    await page.getByRole("button", { name: "Explore my request" }).click();

    await page.waitForURL("**/workspace");
    const card = page.getByRole("article").first();
    await expect(card).toContainText("Preliminary project assessment");
    await expect(card).toContainText("Development sample");
    await expect(page.getByText("Custom quote following professional review.")).toBeVisible();

    await page.getByLabel("Refine your request").fill("Please also add an online booking calendar.");
    await page.getByRole("button", { name: "Refine", exact: true }).click();
    await expect(page.getByText("2 refinements left")).toBeVisible();
    await expect(page.getByText("Earlier assessment")).toBeVisible();

    await page.getByRole("link", { name: /Get this built/ }).click();
    await page.waitForURL("**/submit-project");
    await expect(page.getByText("Carried forward")).toBeVisible();
    // Validation: consent is required and nothing is lost on error.
    await page.getByLabel("Full name").fill("Ada Customer");
    await page.getByLabel("Email address").fill(customer);
    await page.getByLabel("Company").fill("Ada Ltd");
    await page.getByRole("button", { name: "Submit for professional review" }).click();
    await expect(page.getByText("Please confirm you agree to the privacy notice.")).toBeVisible();
    await expect(page.getByLabel("Company")).toHaveValue("Ada Ltd");
    await page.getByLabel(/I agree that NORQ may store/).check();
    await page.getByRole("button", { name: "Submit for professional review" }).click();

    await page.waitForURL("**/submission-confirmed");
    await expect(page.getByRole("heading", { name: "Your project is in motion." })).toBeVisible();
    await expect(page.getByTestId("project-reference")).toHaveText(/^NQ-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(latestMail("team@norq.test", "team_new_project")).toBeTruthy();
    projectUrl = linkFrom(latestMail(customer, "submission_confirmation"), "/auth/verify");
  });

  test("staff reviews the request, prepares and sends a quote", async ({ page }) => {
    await signIn(page, "admin@norq.test");
    await page.goto("/admin/projects");
    await page.getByRole("link", { name: /^NQ-/ }).first().click();
    await page.waitForURL(/\/admin\/projects\/[0-9a-f-]{36}$/);
    adminProjectUrl = page.url();
    await expect(page.getByText("Please also add an online booking calendar.")).toBeVisible();

    await page.getByLabel("New note").fill("Customer looks like a good fit. Internal only.");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Note added.")).toBeVisible();

    await page.getByLabel("Fixed price").fill("2500");
    await page.getByLabel("Estimated timeline").fill("3–4 weeks from payment");
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByText("Draft version 1 saved.")).toBeVisible();
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Send to customer" }).click();
    await expect(page.getByText("Version 1 sent to the customer.")).toBeVisible();
  });

  test("customer reviews and accepts the proposal, then pays (simulated checkout)", async ({ page }) => {
    await page.context().clearCookies();
    const proposalUrl = linkFrom(latestMail(customer, "quote_delivery"), "/proposal/");
    await page.goto(proposalUrl);
    await expect(page.getByTestId("proposal-total")).toHaveText("€2,500.00");
    await expect(page.getByText("Internal only")).toHaveCount(0);
    await page.getByLabel(/I have reviewed this proposal/).check();
    await page.getByRole("button", { name: "Accept proposal" }).click();
    await page.getByRole("button", { name: /Pay €2,500.00 securely/ }).click();
    await page.waitForURL("**/dev/checkout/**");
    await expect(page.getByTestId("dev-checkout-amount")).toHaveText("€2,500.00");
    await page.getByRole("button", { name: "Simulate successful payment" }).click();
    await page.waitForURL("**/checkout/success**");
    await expect(page.getByRole("heading", { name: "Payment confirmed" })).toBeVisible();
    expect(latestMail(customer, "payment_confirmation")).toBeTruthy();
  });

  test("staff sees the verified payment and delivers", async ({ page }) => {
    await signIn(page, "admin@norq.test");
    await page.goto(adminProjectUrl);
    await expect(page.getByText("Paid · verified").first()).toBeVisible();
    await page.getByLabel("Customer-visible status").selectOption("in_progress");
    await page.getByRole("button", { name: "Update status" }).click();
    await expect(page.getByText("Status updated.")).toBeVisible();
    await page.getByLabel("Title").fill("Production website");
    await page.getByLabel("Link (https)").fill("https://example.com/handover");
    await page.getByRole("button", { name: "Add deliverable" }).click();
    await expect(page.getByText("Deliverable added.")).toBeVisible();
    await page.getByLabel("Customer-visible status").selectOption("completed");
    await page.getByRole("button", { name: "Update status" }).click();
    await expect(page.getByText("Status updated.")).toBeVisible();
    await page.goto("/admin");
    await expect(page.getByTestId("revenue")).toHaveText("€2,500.00");
  });

  test("customer sees progress and deliverables via secure link", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto(projectUrl);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/dashboard/projects/**");
    await expect(page.getByText("Production website")).toBeVisible();
    await expect(page.getByText("Completed").first()).toBeVisible();
    await expect(page.getByText("Internal only")).toHaveCount(0);
    // One-time links cannot be replayed.
    await page.context().clearCookies();
    await page.goto(projectUrl);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("already been used")).toBeVisible();
  });

  test("other users cannot access the project or admin", async ({ page }) => {
    await signIn(page, "intruder@norq.test");
    const res = await page.goto(adminProjectUrl.replace("/admin/projects/", "/dashboard/projects/"));
    expect(res?.status()).toBe(404);
    const admin = await page.goto("/admin");
    expect(admin?.status()).toBe(404);
    const adminProject = await page.goto(adminProjectUrl);
    expect(adminProject?.status()).toBe(404);
    await page.context().clearCookies();
    const anon = await page.goto("/dashboard");
    expect(new URL(page.url()).pathname).toBe("/sign-in");
    expect(anon?.ok()).toBe(true);
  });

  test("invalid and expired links are handled clearly", async ({ page }) => {
    await page.goto("/proposal/not-a-real-token");
    await expect(page.getByRole("heading", { name: "This proposal link is not valid" })).toBeVisible();
    await page.goto("/auth/verify?token=nope");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("This sign-in link is not valid.")).toBeVisible();
    const res = await page.request.post("/api/stripe/webhook", { data: "{}" });
    expect(res.status()).toBe(503);
  });
});

test("landing page works on mobile without horizontal overflow @mobile", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Explore my request" })).toBeInViewport();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile" })).toBeVisible();
});
