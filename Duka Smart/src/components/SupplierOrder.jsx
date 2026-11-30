import { Link } from "react-router-dom";
import ProductPic from "./ProductPic";
import { Icon } from "./Icons";
import { waLink, waNumber } from "../utils/phone";

// One supplier's part of the reorder list: who to order from, what to order, and a WhatsApp action.
function SupplierOrder({ supplier, phone, items, qtys, setQty, shop, onCopy }) {
  const name = supplier ? supplier.name : "No supplier";
  const quantityFor = (p) => Math.max(1, Math.floor(Number(qtys[p.id]) || 1));
  const lines = items.map((p) => "- " + p.name + ": " + quantityFor(p)).join("\n");
  const message = "Hello " + name + ", I would like to order:\n" + lines + "\n\nThank you. " + shop;
  const link = waLink(phone, message);
  const ask = "https://wa.me/?text=" + encodeURIComponent(message);
  const number = waNumber(phone);

  return (
    <section className="card2 so-card">
      <header className="so-head">
        <span className="emoji-tile">🚚</span>
        <div>
          <b>{name}</b>
          <small>{number ? "+" + number : "No phone number saved"}</small>
        </div>
        <span className="pill amber">{items.length} {items.length === 1 ? "item" : "items"}</span>
      </header>

      {items.map((p) => (
        <div className="so-item" key={p.id}>
          <span className="emoji-tile"><ProductPic p={p} /></span>
          <div><b>{p.name}</b><small>{p.quantity === 0 ? "Out of stock" : p.quantity + " left"} · reorder at {p.threshold}</small></div>
          <label className="so-qty">
            <span>Order</span>
            <input
              type="number"
              min="1"
              step="1"
              value={qtys[p.id]}
              onChange={(e) => setQty(p.id, e.target.value)}
              aria-label={"Quantity of " + p.name}
            />
          </label>
        </div>
      ))}

      <div className="so-actions">
        {link ? (
          <a className="solid-btn" href={link} target="_blank" rel="noreferrer"><Icon name="phone" />Send order on WhatsApp</a>
        ) : (
          <>
            {supplier && <Link className="solid-btn" to={"/suppliers?q=" + encodeURIComponent(supplier.name)}>Add a phone number</Link>}
            <a className="ghost-btn" href={ask} target="_blank" rel="noreferrer">Pick a contact on WhatsApp</a>
          </>
        )}
        <button className="ghost-btn" onClick={() => onCopy(message)}>Copy</button>
      </div>
    </section>
  );
}

export default SupplierOrder;
