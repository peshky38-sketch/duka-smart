import { afterEach, describe, expect, it, vi } from "vitest";
import { lookupBarcode } from "../barcode";

afterEach(() => vi.unstubAllGlobals());

describe("barcode product lookup", () => {
  it("fills product and category details from Open Food Facts", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        status: 1,
        product: {
          product_name: "Tea",
          quantity: "250 g",
          categories_tags: ["en:beverages"],
        },
      }),
    }));

    await expect(lookupBarcode(" 6161100000555 ")).resolves.toEqual({
      name: "Tea 250 g",
      category: "Drinks",
    });
  });

  it("returns no result for unknown products", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: 0 }),
    }));

    await expect(lookupBarcode("0000000000000")).resolves.toBeNull();
  });
});
