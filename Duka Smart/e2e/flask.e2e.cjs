const { chromium } = require("playwright");
const fs = require("fs");

const BASE = process.env.FRONTEND_URL || "http://localhost:5173";
const API = process.env.API_URL || "http://127.0.0.1:5000";
const stamp = String(Date.now());
const email = `owner+${stamp}@duka.co.ke`;
const errors = [];
const check = (condition, message) => {
  console.log(`${condition ? "PASS" : "FAIL"} ${message}`);
  if (!condition) process.exitCode = 1;
};

(async () => {
  const browser = await chromium.launch({ args: ["--no-sandbox"] });
  const context = await browser.newContext({
    viewport: { width: 1366, height: 800 },
    timezoneId: "Africa/Nairobi",
    acceptDownloads: true,
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.route("https://world.openfoodfacts.org/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        status: 1,
        product: { product_name: "Sugar 1kg", categories_tags: ["en:beverages"] },
      }),
    }),
  );

  const api = async (path, method = "GET", body) => {
    const token = await page.evaluate(() => localStorage.getItem("duka_token"));
    const response = await fetch(`${API}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${JSON.stringify(data)}`);
    return data;
  };

  try {
    await page.goto(`${BASE}/register`);
    await page.locator("#name").fill("Wanjiru Kamau");
    await page.locator("#email").fill(email);
    await page.locator("#shop").fill("Mama Wanjiru Stores");
    await page.locator("#phone").fill(`07${stamp.slice(-8)}`);
    await page.locator("#address").fill("Eldoret");
    await page.locator("#password").fill("secret123");
    await page.locator("#confirm").fill("secret123");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL(/dashboard/);
    try {
      await page.locator("h1").first().waitFor({ timeout: 5000 });
    } catch (error) {
      console.error("Dashboard did not render:", {
        url: page.url(),
        body: await page.locator("body").innerText(),
        tokenStored: await page.evaluate(() => Boolean(localStorage.getItem("duka_token"))),
        browserErrors: errors,
      });
      throw error;
    }
    check((await page.locator("h1").first().textContent()).includes("Wanjiru"), "registration creates and opens the shop");

    await page.goto(`${BASE}/inventory`);
    await page.getByRole("button", { name: "Add product" }).click();
    check(
      await page.locator('select[name="supplier"]').isVisible()
        && await page.locator('select[name="supplier"]').isDisabled()
        && (await page.getByText("Add a supplier first", { exact: false }).count()) === 1
        && await page.getByRole("button", { name: "Save product" }).isDisabled(),
      "supplier selector stays visible and guides users when none exist",
    );
    await page.getByRole("button", { name: "Cancel" }).click();
    check((await api("/api/suppliers")).suppliers.length === 0, "no placeholder supplier was created");

    await page.goto(`${BASE}/suppliers`);
    await page.getByRole("button", { name: "Add supplier" }).click();
    await page.locator(".modal input").nth(0).fill("Baraka Foods");
    await page.locator(".modal input[type=tel]").fill("0722111222");
    await page.getByRole("button", { name: "Save supplier" }).click();
    await page.getByText("Baraka Foods").waitFor();
    const supplier = (await api("/api/suppliers")).suppliers[0];
    check(supplier.phone_number === "0722111222", "supplier saved with the entered phone");

    await page.goto(`${BASE}/inventory`);
    await page.getByRole("button", { name: "Add product" }).click();
    await page.locator('input[name="barcode"]').fill("6161100000555");
    await page.getByRole("button", { name: "Look up" }).click();
    await page.getByText("Product details found.").waitFor();
    await page.locator('input[name="description"]').fill("White sugar, 1kg packet");
    await page.locator('input[name="sku"]').fill("SUG-001");
    await page.locator(".form-grid label").filter({ hasText: "Category" }).locator("..").locator("input").fill("Grocery");
    await page.locator('select[name="supplier"]').selectOption(String(supplier.id));
    await page.locator('input[name="buying"]').fill("130");
    await page.locator('input[name="selling"]').fill("165");
    await page.locator('input[name="quantity"]').fill("10");
    await page.locator('input[name="threshold"]').fill("5");
    await page.getByRole("button", { name: "Save product" }).click();
    await page.getByText("Sugar 1kg").first().waitFor();
    let product = (await api("/api/products")).products[0];
    check(
      product.barcode === "6161100000555"
        && product.description === "White sugar, 1kg packet"
        && product.supplier === supplier.id,
      "barcode lookup and product details persist through the Flask API",
    );

    const productRow = page.locator(".inv-table tbody tr", { hasText: "Sugar 1kg" });
    await productRow.getByRole("button", { name: "Options for Sugar 1kg" }).click();
    await page.getByRole("button", { name: "Edit" }).click();
    await page.locator('input[name="selling"]').fill("170");
    await page.locator('input[name="quantity"]').fill("4");
    await page.getByRole("button", { name: "Save product" }).click();
    await page.locator(".overlay").waitFor({ state: "detached" });
    product = (await api("/api/products")).products[0];
    check(product.selling === 170 && product.quantity === 4, "product price and stock edits persist");

    await page.goto(`${BASE}/sales`);
    const saleProduct = page.locator("button.pcard2").filter({ hasText: "Sugar 1kg" });
    try {
      await saleProduct.waitFor({ timeout: 5000 });
    } catch (error) {
      console.error("Product did not load on the sales screen:", {
        url: page.url(),
        body: await page.locator("body").innerText(),
        browserErrors: errors,
      });
      throw error;
    }
    await saleProduct.click();
    await page.getByRole("button", { name: "More Sugar 1kg" }).click();
    const saleResponse = page.waitForResponse(
      (response) => response.url().endsWith("/api/sales")
        && response.request().method() === "POST",
    );
    await page.getByRole("button", { name: /Complete sale/ }).click();
    check((await saleResponse).ok(), "sale request succeeds from the sales screen");
    await page.getByRole("heading", { name: "Sale complete" }).waitFor();
    product = (await api("/api/products")).products[0];
    const sales = await api("/api/sales");
    check(product.quantity === 2 && sales.length === 1, "cash sale deducts stock and is recorded once");
    check(
      sales[0].items[0].product_name === "Sugar 1kg"
        && sales[0].items[0].cost_price === 130,
      "sale history keeps the product name and cost at time of sale",
    );
    const profit = await api("/api/reports/profit");
    check(Number(profit.estimated_cost_of_goods_sold) === 260, "profit report uses the saved sale cost");

    await page.goto(`${BASE}/expenses`);
    await page.getByRole("button", { name: "+ Add expense" }).click();
    await page.locator(".expense-fields > div").filter({ hasText: "What was it for?" }).locator("input").fill("Boda boda");
    await page.locator(".expense-fields > div").filter({ hasText: "Amount (KES)" }).locator("input").fill("300");
    await page.getByRole("button", { name: "Save expense" }).click();
    await page.getByText("Boda boda").waitFor();
    await page.locator("tbody tr", { hasText: "Boda boda" }).getByRole("button", { name: "Edit" }).click();
    await page.locator(".expense-fields > div").filter({ hasText: "Amount (KES)" }).locator("input").fill("350");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.locator("tbody tr", { hasText: "Boda boda" }).getByText("KES 350", { exact: true }).waitFor();
    check((await api("/api/expenses")).expenses[0].amount === 350, "expense edit persists");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export CSV" }).click(),
    ]);
    const csv = fs.readFileSync(await download.path(), "utf8");
    check(csv.includes("Boda boda") && csv.includes("Amount"), "expense CSV export downloads the edited row");

    await page.goto(`${BASE}/suppliers`);
    await page.locator("#reorder-supplier").selectOption(String(supplier.id));
    const whatsappHref = await page.getByRole("link", { name: "Send list on WhatsApp" }).getAttribute("href");
    check(whatsappHref.includes("Sugar%201kg") || decodeURIComponent(whatsappHref).includes("Sugar 1kg"), "low-stock reorder prepares a WhatsApp list");

    await page.goto(`${BASE}/profile`);
    await page.getByLabel("Current password").fill("secret123");
    await page.getByLabel("New password", { exact: true }).fill("new-secret-456");
    await page.getByLabel("Confirm new password").fill("new-secret-456");
    await page.getByRole("button", { name: "Change password" }).click();
    await page.getByText("Password changed successfully").waitFor();
    const newLogin = await fetch(`${API}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: "new-secret-456" }),
    });
    check(newLogin.ok, "password change is accepted by the login API");

    await page.goto(`${BASE}/not-a-real-page`);
    check(await page.getByRole("heading", { name: "Page not found" }).count() === 1, "unknown routes show the not-found page");
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${BASE}/inventory`);
    await page.waitForTimeout(300);
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    check(!hasHorizontalOverflow, "inventory has no horizontal page overflow at phone width");

    const unexpected = errors.filter((error) => !/ERR_NAME_NOT_RESOLVED|Failed to load resource.*(401|400|404|422|409)/.test(error));
    check(unexpected.length === 0, `no unexpected browser errors${unexpected.length ? `: ${unexpected.join(" || ")}` : ""}`);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error("FAILED:", error.message);
  process.exitCode = 1;
});
