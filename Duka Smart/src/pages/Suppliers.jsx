import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import TopNav from "../components/TopNav";
import Status from "../components/Status";
import { Icon } from "../components/Icons";
import { useToast } from "../components/Toast";
import { post } from "../api";
import { useShop } from "../useShop";
import { getUser } from "../api";
import { reorderMessage, whatsappLink } from "../whatsapp";

function Suppliers() {
  const toast = useToast();
  const shop = useShop();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") || "");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ supplier_name: "", phone_number: "", email: "", address: "" });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState(null);
  const [quantities, setQuantities] = useState({});
  const list = shop.suppliers;
  const lowStock = shop.products.filter((p) => p.quantity <= p.threshold);

  useEffect(() => {
    if (!shop.loading && selectedIds === null) {
      setSelectedIds(lowStock.map((p) => p.id));
    }
  }, [shop.loading, lowStock.length, selectedIds]);

  async function save(e) {
    e.preventDefault();
    if (!form.supplier_name.trim()) {
      setFormError("Please enter the supplier's name");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      await post("/api/suppliers", {
        supplier_name: form.supplier_name.trim(),
        phone_number: form.phone_number.trim(),
        email: form.email.trim() || undefined,
        address: form.address.trim(),
      });
      await shop.reload();
      setShowForm(false);
      setForm({ supplier_name: "", phone_number: "", email: "", address: "" });
      toast("Supplier added");
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const shown = list.filter((s) => (s.name + " " + s.phone_number).toLowerCase().includes(search.toLowerCase()));
  const selectedSupplier = list.find((s) => s.id === Number(form.supplier_id));
  const orderItems = lowStock
    .filter((p) => selectedIds?.includes(p.id))
    .map((p) => ({
      name: p.name,
      qty: Number(quantities[p.id] ?? Math.max(1, p.threshold * 2 - p.quantity)),
    }))
    .filter((item) => Number.isInteger(item.qty) && item.qty > 0);
  const orderLink = selectedSupplier?.phone_number && orderItems.length
    ? whatsappLink(
      selectedSupplier.phone_number,
      reorderMessage(getUser().business || "Our shop", selectedSupplier.name, orderItems),
    )
    : "";

  return (
    <div className="dash">
      <TopNav active="Suppliers" />
      <main className="dash-main">
        <div className="page-head">
          <div>
            <h1>Suppliers</h1>
            <p>The people you buy your stock from.</p>
          </div>
          <div className="page-actions">
            <button className="solid-btn" onClick={() => setShowForm(true)}><Icon name="plus" />Add supplier</button>
          </div>
        </div>

        <Status loading={shop.loading} error={shop.error} />

        <section className="card2 inv-panel reorder" style={{ padding: 20, marginBottom: 18 }}>
          <h2>Reorder low-stock items</h2>
          {lowStock.length === 0 ? (
            <p className="empty2">There are no products at or below their reorder level.</p>
          ) : (
            <>
              {list.length === 0 && <p className="empty2">Add a supplier first to prepare a reorder.</p>}
              <label htmlFor="reorder-supplier">Supplier</label>
              <select
                id="reorder-supplier"
                value={form.supplier_id || ""}
                onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
              >
                <option value="">Choose a supplier</option>
                {list.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
              </select>
              <div className="reorder-items">
                {lowStock.map((product) => (
                  <label key={product.id} className="reorder-item">
                    <input
                      type="checkbox"
                      checked={selectedIds?.includes(product.id) || false}
                      onChange={(e) => setSelectedIds((ids) => e.target.checked
                        ? [...(ids || []), product.id]
                        : (ids || []).filter((id) => id !== product.id))}
                    />
                    <span>{product.name} ({product.quantity} left)</span>
                    <input
                      aria-label={`Order quantity for ${product.name}`}
                      type="number"
                      min="1"
                      value={quantities[product.id] ?? Math.max(1, product.threshold * 2 - product.quantity)}
                      onChange={(e) => setQuantities({ ...quantities, [product.id]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              {orderLink ? (
                <a className="solid-btn" href={orderLink} target="_blank" rel="noreferrer">Send list on WhatsApp</a>
              ) : (
                <button className="solid-btn" type="button" disabled>
                  Choose a supplier with a phone and select items
                </button>
              )}
            </>
          )}
        </section>

        <div className="card2 inv-panel">
          <div className="inv-bar">
            <div className="sale-search" style={{ margin: 0, width: "100%", maxWidth: 380 }}>
              <div className="box">
                <Icon name="search" className="" />
                <input placeholder="Search suppliers" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search suppliers" />
              </div>
            </div>
          </div>
          <table className="inv-table sup-table">
            <thead><tr><th>SUPPLIER</th><th className="hide-m">PHONE</th><th className="hide-m">ADDRESS</th><th></th></tr></thead>
            <tbody>
              {shown.map((s) => (
                <tr key={s.id}>
                  <td><div className="pcell"><span className="emoji-tile">🚚</span><div><b>{s.name}</b><small>{s.email || ""}</small></div></div></td>
                  <td className="hide-m">{s.phone_number || "-"}</td>
                  <td className="hide-m">{s.address || "-"}</td>
                  <td>{s.phone_number && <a className="link-sm" href={whatsappLink(s.phone_number, `Hello ${s.name}`)} target="_blank" rel="noreferrer">WhatsApp</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!shop.loading && shown.length === 0 && <p className="empty2">{list.length === 0 ? "No suppliers yet. Add one before adding a product." : "No suppliers match."}</p>}
        </div>
      </main>

      {showForm && (
        <div className="overlay" onClick={() => setShowForm(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h2>Add supplier</h2>
            <div className="form-grid">
              <div className="full"><label>Supplier name</label><input value={form.supplier_name} onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} /></div>
              <div><label>Phone (optional)</label><input type="tel" value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} /></div>
              <div><label>Email (optional)</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="full"><label>Address (optional)</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            </div>
            {formError && <p className="auth-error">{formError}</p>}
            <div className="modal-buttons">
              <button type="button" className="cancel-btn" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="add-btn" disabled={saving}>{saving ? "Saving..." : "Save supplier"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Suppliers;
