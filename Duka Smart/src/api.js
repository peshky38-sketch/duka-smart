// Talks to the Flask backend. VITE_API_URL may be an origin or end in /api.
const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function apiUrl(path) {
  const endpoint = path.startsWith("/") ? path : `/${path}`;
  return `${BASE.replace(/\/api$/i, "")}${endpoint}`;
}

export function getToken() {
  return localStorage.getItem("duka_token");
}

export function isLoggedIn() {
  return !!getToken();
}

export function getUser() {
  const picture = localStorage.getItem("duka_avatar") || "";
  return {
    username: localStorage.getItem("duka_username") || "",
    business: localStorage.getItem("duka_business") || "",
    picture: picture.startsWith("data:image/") ? picture : "",
  };
}

export function rememberProfile(p) {
  if (!p) return;
  if (p.username) localStorage.setItem("duka_username", p.username);
  if (p.business_name) localStorage.setItem("duka_business", p.business_name);
  if (typeof p.picture === "string") localStorage.setItem("duka_avatar", p.picture);
}

export function logout() {
  localStorage.removeItem("duka_token");
  localStorage.removeItem("duka_username");
  localStorage.removeItem("duka_business");
  localStorage.removeItem("duka_avatar");
}

async function request(path, options = {}) {
  const headers = { "Content-Type": "application/json" };
  const isAuthCall = path === "/api/login" || path === "/api/register";
  const token = isAuthCall ? null : getToken();
  if (token) headers.Authorization = "Bearer " + token;

  let res;
  try {
    res = await fetch(apiUrl(path), { ...options, headers });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // some replies have no body
  }

  if ((res.status === 401 || res.status === 422) && token) {
    logout();
    window.location.href = "/login";
  }
  if (!res.ok) {
    throw new Error((data && (data.error || data.msg || data.message)) || "Something went wrong (" + res.status + ")");
  }
  return data;
}

const send = (method) => (path, body) =>
  request(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

export const get = (path) => request(path);
export const post = send("POST");
export const put = send("PUT");
export const del = send("DELETE");

export async function login(email, password) {
  logout();
  const data = await post("/api/login", { email, password });
  localStorage.setItem("duka_token", data.access_token);
  localStorage.setItem("duka_username", data.username || "");
  if (data.business_name) localStorage.setItem("duka_business", data.business_name);
  try {
    rememberProfile(await get("/api/profile"));
  } catch {
    // profile details are optional during login
  }
  return data;
}

export async function checkSession() {
  if (!getToken()) return false;
  try {
    await get("/api/profile");
    return true;
  } catch {
    logout();
    return false;
  }
}

export function register(body) {
  return post("/api/register", body);
}

// ----- helpers that turn backend replies into the shapes the pages use -----

import { localPic } from "./utils/pictures";

export async function loadShop() {
  const [p, c, s, sa, ex] = await Promise.all([
    get("/api/products"),
    get("/api/categories"),
    get("/api/suppliers"),
    get("/api/sales"),
    get("/api/expenses"),
  ]);
  const categories = c.categories.map((x) => ({ id: x.id, name: x.category_name }));
  const suppliers = s.suppliers.map((x) => ({ id: x.id, name: x.supplier_name }));
  const catName = (id) => (categories.find((x) => x.id === id) || {}).name || "";
  const supName = (id) => (suppliers.find((x) => x.id === id) || {}).name || "";

  const products = p.products.map((x) => ({
    id: x.id,
    name: x.name,
    sku: x.sku,
    description: x.description || "",
    buying: x.buying,
    selling: x.selling,
    quantity: x.quantity,
    threshold: x.threshold,
    categoryId: x.category,
    supplierId: x.supplier,
    category: catName(x.category),
    supplier: supName(x.supplier),
    image: x.image || localPic(x.id),
  }));

  const nameOf = (id) => (products.find((x) => x.id === id) || { name: "Deleted product" }).name;
  const sales = sa
    .map((x) => ({
      id: x.sale_id,
      number: x.sale_number,
      total: Number(x.total_amount),
      payment: x.payment_method,
      createdAt: x.created_at,
      items: x.items.map((i) => ({
        productId: i.product_id,
        name: nameOf(i.product_id),
        quantity: i.quantity,
        unitPrice: Number(i.unit_price),
        subtotal: Number(i.subtotal),
      })),
    }))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  const expenses = ex.expenses.map((x) => ({
    id: x.id,
    name: x.expense_name,
    amount: Number(x.amount),
    category: x.category,
    payment: x.payment_method,
    note: x.note || "",
    createdAt: x.created_at,
  }));

  return { products, categories, suppliers, sales, expenses };
}

export async function ensureCategory(name, categories) {
  const found = categories.find((c) => c.name.toLowerCase() === name.trim().toLowerCase());
  if (found) return found.id;
  const created = await post("/api/categories", { category_name: name.trim() });
  return created.category.id;
}

export async function ensureSupplier(name, suppliers) {
  const found = suppliers.find((s) => s.name.toLowerCase() === name.trim().toLowerCase());
  if (found) return found.id;
  // The backend requires a phone and address; this placeholder is not a contact number.
  const created = await post("/api/suppliers", { supplier_name: name.trim(), phone_number: "not given " + Date.now(), address: "" });
  return created.supplier.id;
}

// ----- profile and M-Pesa -----

export const getProfile = () => get("/api/profile");

export async function saveProfile(changes) {
  const data = await put("/api/profile", changes);
  rememberProfile(data);
  return data;
}

// M-Pesa calls remain routed to the backend; credentials are never handled in the browser.
export const mpesaPush = (phone, amount) => post("/api/mpesa/stk-push", { phone, amount });
export const mpesaStatus = (id) => get("/api/mpesa/status/" + encodeURIComponent(id));
