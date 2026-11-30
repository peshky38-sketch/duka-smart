import { localPic } from "../utils/pictures";

// API endpoints already include /api. Accept either an origin or an API-root URL
// from VITE_API_URL, and use the same origin when no value is configured.
const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const apiUrl = (path) => `${BASE.replace(/\/api$/i, "")}${path.startsWith("/") ? path : `/${path}`}`;

// SBRR-26: all communication with the backend lives here.
// This version is written for the team's Flask backend; pages consume these mappers.
export const USE_API = import.meta.env.VITE_USE_API === "true";

const errorText = (d) => d.error || d.msg || d.message || (Array.isArray(d.detail) ? d.detail.map((x) => x.msg).join(", ") : d.detail);
const plainMessage = (status) =>
  status === 404 ? "This feature is not available on the server yet." :
  status >= 500 ? "The server had a problem. Please try again." :
  `Request failed (${status})`;

export async function request(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("token");
  const res = await fetch(apiUrl(path), {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (token && (res.status === 401 || (res.status === 422 && data.msg))) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  }
  if (!res.ok) {
    const err = new Error(errorText(data) || plainMessage(res.status));
    err.status = res.status;
    throw err;
  }
  return data;
}

const utc = (s) => (s && !/(Z|[+-]\d{2}:?\d{2})$/i.test(s) ? s + "Z" : s);
const toList = (data, key) => (Array.isArray(data) ? data : data[key] || []);

const extras = {
  all: (kind) => JSON.parse(localStorage.getItem("extras:" + kind) || "{}"),
  get(kind, id) { return this.all(kind)[id] || {}; },
  set(kind, id, values) {
    const all = this.all(kind);
    all[id] = { ...all[id], ...values };
    localStorage.setItem("extras:" + kind, JSON.stringify(all));
  },
};

const getCategories = async () => toList(await request("/api/categories"), "categories");

async function categoryId(name) {
  const wanted = (name || "General").trim();
  const found = (await getCategories()).find((c) => c.category_name.toLowerCase() === wanted.toLowerCase());
  if (found) return found.id;
  return (await request("/api/categories", { method: "POST", body: { category_name: wanted } })).category.id;
}

async function supplierFor(p) {
  if (p.supplier) return p.supplier;
  const list = toList(await request("/api/suppliers"), "suppliers");
  if (list.length === 1) return list[0].id;
  throw new Error(list.length ? "Please choose a supplier for this product." : "Add a supplier first. Every product needs one.");
}

const toProduct = (p, categoryNames) => {
  const x = extras.get("product", p.id);
  return {
    id: p.id,
    emoji: x.emoji || "📦",
    name: p.name,
    description: p.description || "",
    supplier: p.supplier ?? null,
    sku: p.sku,
    barcode: x.barcode || "",
    category: categoryNames[p.category] || "General",
    qty: p.quantity,
    minStock: p.threshold,
    price: Number(p.selling),
    cost: Number(p.buying),
  };
};

const toSale = (s, products) => ({
  id: s.sale_id ?? s.id,
  method: s.payment_method,
  total: Number(s.total_amount),
  date: utc(s.created_at),
  items: (s.items || []).map((i) => {
    const p = products[i.product_id];
    return {
      id: i.product_id,
      name: i.product_name || p?.name || "Deleted product",
      description: p?.description || "",
      emoji: p?.emoji || "📦",
      qty: i.quantity,
      price: Number(i.unit_price),
      cost: i.cost_price != null ? Number(i.cost_price) : p ? p.cost : 0,
    };
  }),
});

const toExpense = (e) => ({ id: e.id, description: e.expense_name, category: e.category, amount: Number(e.amount), date: utc(e.date || e.created_at) });

export const api = {
  async login(email, password) {
    const data = await request("/api/login", { method: "POST", body: { email, password } });
    localStorage.setItem("token", data.access_token);
    const savedProfile = JSON.parse(localStorage.getItem("profile:" + email) || "{}");
    return {
      email,
      name: data.username,
      shop: data.business_name || localStorage.getItem("shop:" + email) || "My Shop",
      ...(data.phone_number ? { phone: data.phone_number } : {}),
      ...(data.business_address ? { location: data.business_address } : {}),
      ...(data.avatar ? { avatar: data.avatar } : {}),
      ...savedProfile,
    };
  },
  async register({ name, shop, email, password, phone, location }) {
    await request("/api/register", {
      method: "POST",
      body: {
        username: name,
        email,
        password,
        business_name: shop,
        business_type: "Retail",
        currency: "KES",
        business_email: email,
        phone_number: phone,
        business_address: location || "Not provided",
        business_logo: "default",
      },
    });
    localStorage.setItem("shop:" + email, shop);
  },
  async getProducts() {
    const [data, cats] = await Promise.all([request("/api/products"), getCategories()]);
    const names = Object.fromEntries(cats.map((c) => [c.id, c.category_name]));
    return toList(data, "products").map((p) => toProduct(p, names));
  },
  async createProduct(p) {
    const [category, supplier] = await Promise.all([categoryId(p.category), supplierFor(p)]);
    const saved = await request("/api/products", {
      method: "POST",
      body: { name: p.name, description: p.description || "", sku: p.sku, buying: p.cost, selling: p.price, quantity: p.qty, threshold: p.minStock, category, supplier },
    });
    extras.set("product", saved.id, { emoji: p.emoji, barcode: p.barcode });
    return { ...p, id: saved.id };
  },
  async updateProduct(id, p) {
    const category = await categoryId(p.category);
    await request(`/api/products/${id}`, {
      method: "PUT",
      body: { name: p.name, description: p.description || "", sku: p.sku, buying: p.cost, selling: p.price, quantity: p.qty, threshold: p.minStock, category, ...(p.supplier ? { supplier: p.supplier } : {}) },
    });
    extras.set("product", id, { emoji: p.emoji, barcode: p.barcode });
    return { ...p, id };
  },
  deleteProduct: (id) => request(`/api/products/${id}`, { method: "DELETE" }),
  async getSales() {
    const [data, products] = await Promise.all([request("/api/sales"), api.getProducts()]);
    const byId = Object.fromEntries(products.map((p) => [p.id, p]));
    return toList(data, "sales").map((s) => toSale(s, byId)).sort((a, b) => new Date(b.date) - new Date(a.date));
  },
  async createSale(lines, method) {
    const r = await request("/api/sales", {
      method: "POST",
      body: { payment_method: method, items: lines.map((l) => ({ product_id: l.id, quantity: l.qty })) },
    });
    return { id: r.sale_id, method, total: Number(r.total_amount), date: new Date().toISOString(), items: [] };
  },
  async getExpenses() {
    return toList(await request("/api/expenses"), "expenses").map(toExpense);
  },
  async createExpense(e) {
    const r = await request("/api/expenses", { method: "POST", body: { expense_name: e.description, amount: e.amount, category: e.category, payment_method: "Cash", date: e.date } });
    return toExpense(r.expense);
  },
  getSummary: async () => (await request("/api/dashboard/stats")).dashboard,
};
