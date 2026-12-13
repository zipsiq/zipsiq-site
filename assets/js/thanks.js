// Thank-you page. Square sends the buyer here after payment. Only now is the order sent to us
// (ZIPSIQ.orderForm in site.js), so you receive orders that have reached the end of checkout.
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

  const fields = Object.assign({}, F, { "Payment": "Buyer returned from Square checkout. Confirm the payment in Square before starting work." });
  const c = ZIPSIQ.orderForm || {};
  let ok = false;
  if (c.url) {
    try {
      const r = await fetch(c.url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(Object.assign(c.accessKey ? { access_key: c.accessKey } : {}, fields)) });
      ok = r.ok;
    } catch (e) {}
  }
  if (ok) {
    localStorage.removeItem("zq_pending");
    status.textContent = "We've received your order details.";
    return;
  }
  // Could not send automatically: let the buyer send the details by email instead.
  const body = Object.entries(fields).filter(([k]) => !["subject", "from_name"].includes(k)).map(([k, v]) => `${k === "email" ? "Email" : k}: ${v}`).join("\n");
  status.textContent = "One quick step: please send us your order details so we can start.";
  const a = document.createElement("a");
  a.className = "btn mint"; a.href = mailto(F.subject, body); a.textContent = "Send my order details →";
  a.addEventListener("click", () => localStorage.removeItem("zq_pending"));
  status.after(a);
});
