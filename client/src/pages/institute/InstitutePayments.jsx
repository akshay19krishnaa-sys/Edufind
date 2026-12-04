import { useState } from "react";
import { useInstituteWorkspace } from "../../context/useInstituteWorkspace";

function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function InstitutePayments() {
  const { transactions, revenueSummary, transactionsLoading, transactionsError, refreshTransactions } =
    useInstituteWorkspace();

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = transactions.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (t.transactionId || "").toLowerCase().includes(q) ||
        (t.studentName || t.student?.name || "").toLowerCase().includes(q) ||
        (t.courseTitle || t.course?.title || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div>
      <div className="iw-page-header">
        <div>
          <p className="iw-eyebrow">Financial Ledger</p>
          <h1 className="iw-page-title">Payments &amp; Revenue</h1>
          <p className="iw-page-subtitle">
            Track verified course fee transactions and revenue received by your institute.
          </p>
        </div>
        <div className="iw-header-actions">
          <button type="button" className="iw-btn iw-btn--outline" onClick={refreshTransactions}>
            Refresh
          </button>
        </div>
      </div>

      {transactionsError && <div className="iw-alert iw-alert--error">{transactionsError}</div>}

      <div className="iw-metrics-strip">
        <div className="iw-metric-tile">
          <div className="iw-metric-label">Total Revenue</div>
          <div className="iw-metric-value">{formatINR(revenueSummary.totalRevenue)}</div>
          <div className="iw-metric-note">From completed transactions</div>
        </div>
        <div className="iw-metric-tile">
          <div className="iw-metric-label">Completed Payments</div>
          <div className="iw-metric-value">{revenueSummary.completedCount}</div>
          <div className="iw-metric-note">Verified enrollments</div>
        </div>
        <div className="iw-metric-tile">
          <div className="iw-metric-label">Pending Orders</div>
          <div className="iw-metric-value">{revenueSummary.pendingCount}</div>
          <div className="iw-metric-note">Awaiting checkout completion</div>
        </div>
        <div className="iw-metric-tile">
          <div className="iw-metric-label">Failed Attempts</div>
          <div className="iw-metric-value">{revenueSummary.failedCount}</div>
          <div className="iw-metric-note">Verification rejected / failed</div>
        </div>
      </div>

      <div className="iw-toolbar">
        <div className="iw-tabs">
          {[
            { key: "all", label: `All (${transactions.length})` },
            { key: "completed", label: `Completed (${revenueSummary.completedCount})` },
            { key: "pending", label: `Pending (${revenueSummary.pendingCount})` },
            { key: "failed", label: `Failed (${revenueSummary.failedCount})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`iw-tab ${statusFilter === tab.key ? "is-active" : ""}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="iw-input iw-search-input"
          placeholder="Search transaction ID, student, or course..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <section className="iw-panel">
        {transactionsLoading ? (
          <div className="iw-empty"><p>Loading transactions...</p></div>
        ) : filtered.length === 0 ? (
          <div className="iw-empty">
            <h3>No payment transactions found</h3>
            <p>Course enrollment payments processed via Razorpay will appear here.</p>
          </div>
        ) : (
          <div className="iw-table-wrap">
            <table className="iw-table">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Amount</th>
                  <th>Gateway / Method</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx) => (
                  <tr key={tx._id}>
                    <td><code style={{ fontSize: "0.78rem" }}>{tx.transactionId}</code></td>
                    <td>
                      <strong>{tx.studentName || tx.student?.name || "Student"}</strong>
                      {tx.student?.email && (
                        <div style={{ fontSize: "0.76rem", color: "var(--color-text-subtle)" }}>
                          {tx.student.email}
                        </div>
                      )}
                    </td>
                    <td>{tx.courseTitle || tx.course?.title || tx.purpose}</td>
                    <td><strong>{formatINR(tx.amount)}</strong></td>
                    <td>{tx.paymentGateway || "Razorpay"} · {tx.paymentMethod || "Checkout"}</td>
                    <td>{formatDate(tx.createdAt)}</td>
                    <td>
                      <span
                        className={`iw-pill ${
                          tx.status === "completed"
                            ? "iw-pill--success"
                            : tx.status === "failed"
                            ? "iw-pill--danger"
                            : "iw-pill--warning"
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
