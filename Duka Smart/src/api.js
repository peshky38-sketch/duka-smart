
const BASE = import.meta.env.VITE_API_URL?.trim()
  || (import.meta.env.DEV ? "http://127.0.0.1:5000" : "");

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
    // only a real uploaded image counts (older accounts hold a placeholder like "logo.svg")
    picture: picture.startsWith("data:image/") ? picture : "",
  };
}

// keeps the name, shop name and picture in the browser so every page can show them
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
  if (!BASE) {
    throw new Error("The backend URL is not configured for this deployment. Set VITE_API_URL to your hosted API URL.");
  }
  const headers = { "Content-Type": "application/json" };
  // login and register never carry a token, so an old or broken one cannot interfere
  const isAuthCall = path === "/api/login" || path === "/api/register";
  const token = isAuthCall ? null : getToken();
  if (token) headers.Authorization = "Bearer " + token;

  let res;
  try {
    res = await fetch(BASE + path, { ...options, headers });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // some replies have no body
  }

  // an expired (401) or broken (422) token sends the person back to log in
  if ((res.status === 401 || res.status === 422) && token) {
    logout();
    window.location.href = `${import.meta.env.BASE_URL}login`;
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
  // start clean: a failed login must never leave an old session behind
  logout();
  const data = await post("/api/login", { email, password });
  localStorage.setItem("duka_token", data.access_token);
  localStorage.setItem("duka_username", data.username || "");
  if (data.business_name) localStorage.setItem("duka_business", data.business_name);
  // load the picture and shop details; a login still works if this fails
  try {
    rememberProfile(await get("/api/profile"));
  } catch {
    // ignore
  }
  return data;
}

// asks the server whether the stored token is still valid
export async function checkSession() {
  if (!getToken()) return false;
  try {
    await get("/api/profile");
    return true;
  } catch (err) {
    // bad token or unreachable server: do not trust the stored token
    logout();
    return false;
  }
}

export function register(body) {
  return post("/api/register", body);
}

// ----- helpers that turn backend replies into the shapes the pages use -----

export async function loadShop() {
  const [p, c, s, sa, ex] = await Promise.all([
    get("/api/products"),
    get("/api/categories"),
    get("/api/suppliers"),
    get("/api/sales"),
    get("/api/expenses"),
  ]);
  const categories = c.categories.map((x) => ({ id: x.id, name: x.category_name }));
  const suppliers = s.suppliers.map((x) => ({
    id: x.id,
    name: x.supplier_name,
    supplier_name: x.supplier_name,
    phone_number: x.phone_number || "",
    email: x.email || "",
    address: x.address || "",
  }));
  const catName = (id) => (categories.find((x) => x.id === id) || {}).name || "";
  const supName = (id) => (suppliers.find((x) => x.id === id) || {}).name || "";

  const products = p.products.map((x) => ({
    id: x.id,
    name: x.name,
    sku: x.sku,
    barcode: x.barcode || "",
    description: x.description || "",
    buying: x.buying,
    selling: x.selling,
    quantity: x.quantity,
    threshold: x.threshold,
    categoryId: x.category,
    supplierId: x.supplier,
    category: catName(x.category),
    supplier: supName(x.supplier),
  }));

  const nameOf = (id) => (products.find((x) => x.id === id) || { name: "Deleted product" }).name;
  const utcIso = (value) => {
    if (!value) return value;
    return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : value + "Z";
  };
  const sales = sa
    .map((x) => ({
      id: x.sale_id,
      number: x.sale_number,
      total: Number(x.total_amount),
      payment: x.payment_method,
      createdAt: utcIso(x.created_at),
      mpesaReceiptNumber: x.mpesa_receipt_number || "",
      items: x.items.map((i) => ({
        productId: i.product_id,
        name: i.product_name || nameOf(i.product_id),
        description: (products.find((product) => product.id === i.product_id) || {}).description || "",
        quantity: i.quantity,
        unitPrice: Number(i.unit_price),
        costPrice: Number(i.cost_price ?? 0),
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
    createdAt: utcIso(x.date || x.created_at),
  }));

  return { products, categories, suppliers, sales, expenses };
}

// find a category or supplier by name, or create it, and give back its id
export async function ensureCategory(name, categories) {
  const found = categories.find((c) => c.name.toLowerCase() === name.trim().toLowerCase());
  if (found) return found.id;
  const created = await post("/api/categories", { category_name: name.trim() });
  return created.category.id;
}

// ----- profile and M-Pesa -----

export const getProfile = () => get("/api/profile");

export async function saveProfile(changes) {
  const data = await put("/api/profile", changes);
  rememberProfile(data);
  return data;
}

// sends a payment prompt to the customer's phone; gives back an id to check later
export const mpesaPush = (phone, items) => post("/api/mpesa/stk-push", { phone, items });
export const mpesaStatus = (id) => get("/api/mpesa/status/" + encodeURIComponent(id));
