import { describe, expect, it } from "vitest";
import { productIcon } from "../utils/productIcon";

describe("productIcon", () => {
  it("picks a picture from the product name", () => {
    expect(productIcon({ name: "Maize Flour 2kg" })).toBe("🌾");
    expect(productIcon({ name: "Fresh Milk 500ml" })).toBe("🥛");
  });
  it("falls back to the category, then to a box", () => {
    expect(productIcon({ name: "Yellow Bar", category: "Household" })).toBe("🧹");
    expect(productIcon({ name: "Mystery item" })).toBe("📦");
  });
});
