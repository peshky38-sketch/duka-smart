import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import TopNav from "../components/TopNav";
import PageSkeleton from "../components/PageSkeleton";
import Status from "../components/Status";
import { Icon } from "../components/Icons";
import { useShop } from "../useShop";
import { getUser } from "../api";
import { formatKES } from "../utils/formatMoney";
import { productIcon } from "../utils/productIcon";
import {
  buildNotifications,
  countUnreadNotifications,
  getOrCreateSalesBaseline,
  notificationStorageKeys,
  readNotificationIds,
  readSalesBaseline,
} from "../utils/notifications";

const TABS = [["All", null], ["Out of stock", "out"], ["Low stock", "low"], ["Sales", "sale"]];

export default function Notifications() {
  const shop = useShop();
  const keys = useMemo(() => notificationStorageKeys(getUser().username), []);
  const [readIds, setReadIds] = useState(() => readNotificationIds(keys.read));
  const [baseline, setBaseline] = useState(() => readSalesBaseline(keys.baseline));
  const [tab, setTab] = useState("All");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (shop.loading || shop.error || baseline !== null) return;
    setBaseline(getOrCreateSalesBaseline(keys.baseline, shop.sales));
  }, [shop.loading, shop.error, shop.sales, baseline, keys.baseline]);

  const alerts = useMemo(
    () => buildNotifications(shop.products, shop.sales),
    [shop.products, shop.sales],
  );
  const unread = baseline === null ? 0 : countUnreadNotifications(alerts, readIds, baseline);
  const kind = TABS.find(([label]) => label === tab)[1];
  const shown = alerts.filter((a) => !kind || a.kind === kind);

  function markRead(id) {
    if (readIds.includes(id)) return;
    const next = [...readIds, id];
    localStorage.setItem(keys.read, JSON.stringify(next));
    setReadIds(next);
    window.dispatchEvent(new Event("duka-notifications-updated"));
  }

  function markAllRead() {
    const next = [...new Set([...readIds, ...alerts.map((alert) => alert.id)])];
    localStorage.setItem(keys.read, JSON.stringify(next));
    setReadIds(next);
    window.dispatchEvent(new Event("duka-notifications-updated"));
  }

  if (shop.loading) return <PageSkeleton active="Notifications" kind="list" />;

  return (
    <div className="dash">
      <TopNav active="Notifications" />
      <main className="dash-main">
        <div className="page-head">
          <div>
            <h1>Notifications</h1>
            <p>{unread > 0 ? `${unread} new notification${unread === 1 ? "" : "s"}.` : "You are all caught up."}</p>
          </div>
          <button className="ghost-btn" onClick={markAllRead} disabled={unread === 0}>
            <Icon name="check" />Mark all as read
          </button>
        </div>

        <Status error={shop.error} />

        <div className="notification-tabs" role="group" aria-label="Filter notifications">
          {TABS.map(([label]) => (
            <button key={label} className={label === tab ? "on" : ""} onClick={() => setTab(label)} aria-pressed={label === tab}>
              {label}
            </button>
          ))}
        </div>

        <section className="card2 notification-list" aria-label="Notifications">
          {shown.length === 0 && (
            <div className="notification-empty">
              <span aria-hidden="true">🔔</span>
              <h2>{alerts.length === 0 ? "No notifications yet" : "Nothing in this filter"}</h2>
              <p>{alerts.length === 0 ? "Stock alerts and completed sales will appear here." : "Try another notification filter."}</p>
              {alerts.length === 0 && <Link to="/inventory" className="solid-btn">View inventory</Link>}
            </div>
          )}
          {shown.map((alert) => {
            const isUnread = !readIds.includes(alert.id) && (
              alert.kind !== "sale" || (baseline !== null && Number(alert.sale.id) > baseline)
            );

            if (alert.kind === "sale") {
              const sale = alert.sale;
              const itemCount = sale.items.reduce((count, item) => count + item.quantity, 0);
              return (
                <article className={"notification-row" + (isUnread ? " unread" : "")} key={alert.id}>
                  <span className="emoji-tile">💰</span>
                  <div className="notification-copy">
                    <b>Sale {sale.number}</b>
                    <small>{itemCount} {itemCount === 1 ? "item" : "items"} · {sale.payment} · {new Date(sale.createdAt).toLocaleString()}</small>
                  </div>
                  <strong className="notification-amount">{formatKES(sale.total)}</strong>
                  <div className="notification-actions">
                    <Link to="/transactions" className="link-sm">View sale</Link>
                    {isUnread && <button className="link-sm" onClick={() => markRead(alert.id)}>Mark as read</button>}
                  </div>
                </article>
              );
            }

            const product = alert.product;
            return (
              <article className={"notification-row" + (isUnread ? " unread" : "")} key={alert.id}>
                <span className="emoji-tile">{productIcon(product)}</span>
                <div className="notification-copy">
                  <b>{product.name} {alert.kind === "out" ? "is out of stock" : "is running low"}</b>
                  <small>{product.quantity === 0 ? "None left" : `${product.quantity} left`} · reorder at {product.threshold}</small>
                </div>
                <span className={"pill " + (alert.kind === "out" ? "red" : "amber")}>{alert.kind === "out" ? "Out of stock" : "Low stock"}</span>
                <div className="notification-actions">
                  <Link to={`/inventory?q=${encodeURIComponent(product.name)}`} className="link-sm">Manage stock</Link>
                  {isUnread && <button className="link-sm" onClick={() => markRead(alert.id)}>Mark as read</button>}
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
