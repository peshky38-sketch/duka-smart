import { useEffect, useState } from "react";
import TopNav from "../components/TopNav";
import PageSkeleton from "../components/PageSkeleton";
import Status from "../components/Status";
import SupplierOrder from "../components/SupplierOrder";
import { useShop } from "../useShop";
import { useToast } from "../components/Toast";
import { get, getUser } from "../api";

// suggested order: enough to get back to twice the low-stock level
const suggest = (p) => Math.max(1, p.threshold * 2 - p.quantity);

function LowStock() {
  const shop = useShop();
  const toast = useToast();
  const [phones, setPhones] = useState({});
  const [edited, setEdited] = useState({});

  // supplier phone numbers, so each order goes straight to the right person
  useEffect(() => {
    get("/api/suppliers")
      .then((d) => {
        const m = {};
        (d.suppliers || []).forEach((s) => (m[s.id] = s.phone_number));
        setPhones(m);
      })
      .catch(() => {});
  }, []);

  if (shop.loading) return <PageSkeleton active="Inventory" kind="list" />;

  const low = shop.products
    .filter((p) => p.quantity <= p.threshold)
    .sort((a, b) => a.quantity / (a.threshold || 1) - b.quantity / (b.threshold || 1));

  // one card per supplier, the supplier with the most items first
  const groups = {};
  low.forEach((p) => (groups[p.supplierId || 0] = [...(groups[p.supplierId || 0] || []), p]));
  const ids = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length);

  const qtys = {};
  low.forEach((p) => (qtys[p.id] = edited[p.id] ?? suggest(p)));

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Order copied");
    } catch {
      toast("Could not copy the order", "error");
    }
  }

  return (
    <div className="dash">
      <TopNav active="Inventory" />
      <main className="dash-main">
        <div className="page-head">
          <div>
            <h1>Low stock <span className="pill amber" style={{ verticalAlign: "middle", marginLeft: 8 }}>{low.length} {low.length === 1 ? "item" : "items"}</span></h1>
            <p>Order these before they run out. Each supplier gets their own list.</p>
          </div>
        </div>

        <Status error={shop.error} />
        {low.length === 0 && <div className="card2"><p className="empty2">Everything is well stocked.</p></div>}

        <div className="so-grid">
          {ids.map((id) => (
            <SupplierOrder
              key={id}
              supplier={shop.suppliers.find((s) => String(s.id) === id)}
              phone={phones[id]}
              items={groups[id]}
              qtys={qtys}
              setQty={(pid, v) => setEdited((e) => ({ ...e, [pid]: v }))}
              shop={getUser().business || ""}
              onCopy={copy}
            />
          ))}
        </div>
      </main>
    </div>
  );
}

export default LowStock;
