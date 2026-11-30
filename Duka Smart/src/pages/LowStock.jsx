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

  const supplierById = new Map(shop.suppliers.map((supplier) => [String(supplier.id), supplier]));
  const grouped = new Map();
  low.forEach((product) => {
    const id = product.supplierId == null ? "none" : String(product.supplierId);
    const items = grouped.get(id) || [];
    items.push(product);
    grouped.set(id, items);
  });
  const groups = [...grouped.entries()].sort(([idA, itemsA], [idB, itemsB]) => {
    const byCount = itemsB.length - itemsA.length;
    if (byCount) return byCount;
    return (supplierById.get(idA)?.name || "No supplier").localeCompare(supplierById.get(idB)?.name || "No supplier");
  });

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
          {groups.map(([id, items]) => (
            <SupplierOrder
              key={id}
              supplier={supplierById.get(id)}
              phone={id === "none" ? "" : phones[id]}
              items={items}
              qtys={qtys}
              setQty={(pid, value) => setEdited((current) => ({ ...current, [pid]: value }))}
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
