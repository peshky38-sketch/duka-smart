export function matchesProductSearch(product, search) {
  const query = search.trim().toLowerCase();
  if (!query) return true;

  return [product.name, product.sku, product.barcode]
    .some((value) => String(value || "").toLowerCase().includes(query));
}
