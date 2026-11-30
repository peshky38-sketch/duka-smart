export function notificationStorageKeys(username) {
  const account = (username || "account").trim().toLowerCase();
  const suffix = encodeURIComponent(account);
  return {
    read: `duka_notifications_read_${suffix}`,
    baseline: `duka_notifications_baseline_${suffix}`,
  };
}

export function readNotificationIds(key) {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function readSalesBaseline(key) {
  const value = localStorage.getItem(key);
  if (value === null) return null;
  const baseline = Number(value);
  return Number.isFinite(baseline) ? baseline : null;
}

export function getOrCreateSalesBaseline(key, sales) {
  const stored = readSalesBaseline(key);
  if (stored !== null) return stored;
  const baseline = Math.max(0, ...sales.map((sale) => Number(sale.id ?? sale.sale_id) || 0));
  localStorage.setItem(key, String(baseline));
  return baseline;
}

export function stockNotificationId(product) {
  return `stock-${product.id}-${Number(product.quantity) === 0 ? "out" : "low"}`;
}

export function saleNotificationId(sale) {
  return `sale-${sale.id}`;
}

export function buildNotifications(products, sales) {
  const stockAlerts = products
    .filter((product) => Number(product.quantity) <= Number(product.threshold))
    .sort((a, b) => Number(a.quantity) - Number(b.quantity))
    .map((product) => ({
      id: stockNotificationId(product),
      kind: Number(product.quantity) === 0 ? "out" : "low",
      product,
    }));

  const saleAlerts = [...sales]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 20)
    .map((sale) => ({
      id: saleNotificationId(sale),
      kind: "sale",
      sale,
    }));

  return [...stockAlerts, ...saleAlerts];
}

export function countUnreadNotifications(alerts, readIds, salesBaseline) {
  return alerts.filter((alert) => {
    if (readIds.includes(alert.id)) return false;
    return alert.kind !== "sale" || Number(alert.sale.id) > salesBaseline;
  }).length;
}
