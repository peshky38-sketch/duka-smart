import { describe, expect, it } from "vitest";
import {
  buildNotifications,
  countUnreadNotifications,
  saleNotificationId,
  stockNotificationId,
} from "../utils/notifications";
import { matchesProductSearch } from "../utils/productSearch";

describe("notifications", () => {
  it("builds stock alerts only for products at or below their threshold", () => {
    const alerts = buildNotifications(
      [
        { id: 1, name: "Rice", quantity: 0, threshold: 5 },
        { id: 2, name: "Soap", quantity: 3, threshold: 5 },
        { id: 3, name: "Tea", quantity: 9, threshold: 5 },
      ],
      [],
    );

    expect(alerts.map(({ kind }) => kind)).toEqual(["out", "low"]);
    expect(alerts.map(({ id }) => id)).toEqual([
      stockNotificationId({ id: 1, quantity: 0 }),
      stockNotificationId({ id: 2, quantity: 3 }),
    ]);
  });

  it("counts unread stock alerts and only sales newer than the initial baseline", () => {
    const alerts = buildNotifications(
      [{ id: 1, quantity: 2, threshold: 5 }],
      [
        { id: 10, number: "SALE-10", total: 40, payment: "Cash", createdAt: "2026-11-29T10:00:00Z", items: [] },
        { id: 11, number: "SALE-11", total: 50, payment: "Card", createdAt: "2026-11-30T10:00:00Z", items: [] },
      ],
    );

    expect(countUnreadNotifications(alerts, [], 10)).toBe(2);
    expect(countUnreadNotifications(alerts, [stockNotificationId({ id: 1, quantity: 2 }), saleNotificationId({ id: 11 })], 10)).toBe(0);
  });
});

describe("sale product search", () => {
  const product = { name: "Mandazi", sku: null, barcode: "123456" };

  it("matches the name, SKU, or barcode without requiring an SKU", () => {
    expect(matchesProductSearch(product, "  MANDA ")).toBe(true);
    expect(matchesProductSearch(product, "1234")).toBe(true);
    expect(matchesProductSearch(product, "missing")).toBe(false);
    expect(matchesProductSearch(product, "")).toBe(true);
  });
});
