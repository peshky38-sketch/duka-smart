import { useState } from "react";
import TopNav from "../components/TopNav";
import Footer from "../components/Footer";
import PageSkeleton from "../components/PageSkeleton";
import { Select } from "../components/Select";
import Status from "../components/Status";
import PayIcon from "../components/PayIcon";
import { useShop } from "../useShop";
import { useToast } from "../components/Toast";
import { del, post, put } from "../api";
import { formatKES } from "../utils/formatMoney";
import { downloadCsv as saveCsv } from "../utils";
import "./Dashboard.css";
import "./Expenses.css";

function Expenses() {
  const { expenses: raw, loading, error, reload } = useShop();
  const expenses = raw.map((x) => ({ ...x, date: new Date(x.createdAt).toLocaleDateString("en-CA") }));
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const categories = ["Rent", "Utilities", "Stock", "Transport", "Wages", "Other"];

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [category, setCategory] = useState("Stock");
  const [payment, setPayment] = useState("Cash");
  const [note, setNote] = useState("");
  const [formError, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);

  function openAdd() {
    setEditingId(null);
    setName("");
    setAmount("");
    setDate(new Date().toLocaleDateString("en-CA"));
    setCategory("Stock");
    setPayment("Cash");
    setNote("");
    setError("");
    setShowForm(true);
  }

  function openEdit(expense) {
    setEditingId(expense.id);
    setName(expense.name);
    setAmount(String(expense.amount));
    setDate(expense.date);
    setCategory(expense.category);
    setPayment(expense.payment);
    setNote(expense.note);
    setError("");
    setShowForm(true);
  }

  async function handleSave(e) {
    e.preventDefault();

    if (!name || !amount) {
      setError("Please enter the expense name and amount");
      return;
    }
    if (Number(amount) <= 0) {
      setError("Amount must be more than 0");
      return;
    }

    setSaving(true);
    try {
      const body = {
        expense_name: name,
        amount: Number(amount),
        category: category,
        payment_method: payment,
        note: note,
        date,
      };
      if (editingId) await put("/api/expenses/" + editingId, body);
      else await post("/api/expenses", body);
      await reload();
      toast(editingId ? "Expense updated" : "Expense added");
      setName("");
      setAmount("");
      setNote("");
      setEditingId(null);
      setError("");
      setShowForm(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this expense?")) return;
    try {
      await del("/api/expenses/" + id);
      await reload();
      toast("Expense deleted");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  const shown = expenses.filter((e) => filter === "all" || e.category === filter);

  const now = new Date();
  const monthExpenses = expenses.filter((e) => {
    const expenseDate = new Date(e.createdAt);
    return expenseDate.getFullYear() === now.getFullYear() && expenseDate.getMonth() === now.getMonth();
  });
  const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

  // work out which category we spend the most on
  const totals = {};
  expenses.forEach((e) => {
    totals[e.category] = (totals[e.category] || 0) + e.amount;
  });
  let biggest = "-";
  let biggestAmount = 0;
  for (const c in totals) {
    if (totals[c] > biggestAmount) {
      biggest = c;
      biggestAmount = totals[c];
    }
  }

  if (loading) return <PageSkeleton active="Expenses" kind="list" />;

  return (
    <div className="dash">
      <TopNav active="Expenses" />

      <main className="dash-main">
        <Status loading={loading} error={error} />

        <div className="dash-top">
          <div>
            <h1>Expenses</h1>
            <p className="dash-sub">Keep track of what your shop spends</p>
          </div>
          <div className="page-actions">
            <button className="csv-btn" onClick={() => saveCsv("expenses.csv", [
              ["Date", "Expense", "Category", "Payment", "Amount", "Note"],
              ...shown.map((e) => [e.date, e.name, e.category, e.payment, e.amount, e.note || ""]),
            ])}>Export CSV</button>
            <button className="add-btn" onClick={() => showForm ? setShowForm(false) : openAdd()}>
              {showForm ? "Close" : "+ Add expense"}
            </button>
          </div>
        </div>

        <div className="stat-grid expense-stats">
          <div className="stat-card">
            <span className="stat-label">Total this month</span>
            <span className="stat-value">{formatKES(total)}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Number of expenses</span>
            <span className="stat-value">{expenses.length}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Biggest spending</span>
            <span className="stat-value">{biggest}</span>
          </div>
        </div>

        {showForm && (
          <form className="panel expense-form" onSubmit={handleSave}>
            <h2>{editingId ? "Edit expense" : "New expense"}</h2>
            <div className="expense-fields">
              <div>
                <label>What was it for?</label>
                <input
                  type="text"
                  placeholder="e.g. Electricity tokens"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label>Amount (KES)</label>
                <input
                  type="number"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div>
                <label>Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
              <div>
                <label>Category</label>
                <Select value={category} onChange={setCategory} options={categories} />
              </div>
              <div>
                <label>Paid with</label>
                <Select value={payment} onChange={setPayment} options={[{ value: "Cash", label: "Cash", icon: <PayIcon method="Cash" /> }, { value: "M-Pesa", label: "M-Pesa", icon: <PayIcon method="M-Pesa" /> }, { value: "Card", label: "Card", icon: <PayIcon method="Card" /> }]} />
              </div>
              <div className="wide">
                <label>Note (optional)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </div>

            {formError && <p className="form-error">{formError}</p>}

            <button type="submit" className="add-btn" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Save expense"}</button>
          </form>
        )}

        <div className="filter-row">
          <label>Show:</label>
          <Select value={filter} onChange={setFilter} options={[{ value: "all", label: "All categories" }, ...categories]} />
        </div>

        <div className="panel table-panel">
          <table className="stack">
            <thead>
              <tr>
                <th>Expense</th>
                <th>Category</th>
                <th>Payment</th>
                <th>Date</th>
                <th>Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => (
                <tr key={e.id}>
                  <td data-label="Expense">
                    <strong>{e.name}</strong>
                    {e.note && <span className="note">{e.note}</span>}
                  </td>
                  <td data-label="Category">{e.category}</td>
                  <td data-label="Payment">{e.payment}</td>
                  <td data-label="Date">{e.date}</td>
                  <td data-label="Amount">{formatKES(e.amount)}</td>
                  <td data-label="" className="row-actions">
                    <button onClick={() => openEdit(e)}>Edit</button>
                    <button onClick={() => handleDelete(e.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && (
            <p className="empty">No expenses in this category.</p>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Expenses;
