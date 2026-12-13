// Thank-you page. Square sends the buyer here after payment. The order itself was emailed to us at "Buy now"
// (order.js, via ZIPSIQ.orderForm); this page only shows the summary, or offers an email button if that send failed.
document.addEventListener("DOMContentLoaded", async () => {
  const box = document.querySelector(".tqo"), status = document.querySelector(".tqs");
  let o = null;
  try { o = JSON.parse(localStorage.getItem("zq_pending") || "null"); } catch (e) {}
  if (!o || !o.fields || Date.now() - o.at > 2 * 864e5) return;      // nothing pending (or older than 2 days)
  const F = o.fields, line = (txt, bold) => { const e = document.createElement(bold ? "b" : "p"); e.textContent = txt; box.appendChild(e); };
  box.textContent = "";
  line(F["Order reference"], true);
  line(`${F.Report}, ${F.Edition} edition`);
  line(`${F.Package}: ${F["ZIP codes"]}`);
  line(`We'll send it to ${F.email}.`);

  // The order was emailed to us when the buyer clicked Buy now (order.js). Nothing more to send.
  if (o.sent) {
    localStorage.removeItem("zq_pending");
    status.textContent = "We've received your order details. Your report arrives by email within 2 business days.";
    return;
  }
  const fields = Object.assign({}, F, { "Payment": "Buyer returned from Square checkout. Confirm the payment in Square before starting work." });
  // The send at "Buy now" failed (for example a dropped connection): try once more from here.
  const c = ZIPSIQ.orderForm || {};
  if (c.url) {
    try {
      const r = await fetch(c.url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(Object.assign(c.accessKey ? { access_key: c.accessKey } : {}, fields)) });
      if (r.ok) { localStorage.removeItem("zq_pending"); status.textContent = "We've received your order details. Your report arrives by email within 2 business days."; return; }
    } catch (e) {}
  }
  // Could not send automatically: let the buyer send the details by email instead.
  const body = Object.entries(fields).filter(([k]) => !["subject", "from_name"].includes(k)).map(([k, v]) => `${k === "email" ? "Email" : k}: ${v}`).join("\n");
  status.textContent = "One quick step: please send us your order details so we can start.";
  const a = document.createElement("a");
  a.className = "btn mint"; a.href = mailto(F.subject, body); a.textContent = "Send my order details →";
  a.addEventListener("click", () => localStorage.removeItem("zq_pending"));
  status.after(a);
});
