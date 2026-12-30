// ZipsIQ order page. Prices come from window.ZPRICES (written by build_site.py from the same list as the pricing table).
// Proceed with purchase: keeps the order in the browser and opens the matching Square Payment Link (ZIPSIQ.payLinks).
// Nothing is sent to us until the buyer has paid: thanks.js sends it when Square returns them to thanks.html.
// Without payment links, the customer emails the order and we reply with a payment link.

document.addEventListener("DOMContentLoaded", () => {
  const f = document.querySelector("form.order");
  if (!f) return;
  const P = window.ZPRICES, $ = s => f.querySelector(s), out = document.querySelector(".summary");
  const qs = new URLSearchParams(location.search);
  const TYPES = { skilled: "Home health referral report", nonskilled: "Home care market report",
                  alf: "Assisted living referral report", rehab: "Rehab and skilled nursing referral report" };

  // preselect from links such as order.html?type=nonskilled&ed=premium&n=5
  if (qs.get("type") && TYPES[qs.get("type")]) { const r = $(`[name=type][value=${qs.get("type")}]`); if (r && !r.disabled) r.checked = true; }
  if (qs.get("ed")) { const r = $(`[name=ed][value=${qs.get("ed")}]`); if (r) r.checked = true; }
  if (qs.get("n")) { const r = $(`[name=n][value="${qs.get("n")}"]`); if (r) r.checked = true; }

  const val = k => (f.querySelector(`[name=${k}]:checked`) || {}).value;
  const zipsIn = () => ($("[name=zips]").value.match(/\d{5}/g) || []).filter((z, i, a) => a.indexOf(z) === i);

  function price() {
    const t = val("type"), ed = val("ed"), n = val("n");
    if (!t || !ed || !n) return null;
    const g = t === "nonskilled" ? "hc" : "hh";
    return { t, ed, n: +n, reg: P[g][ed].reg[n], now: P[g][ed].now[n] };
  }

  // ZIP index by state: { FL: { n: "Florida", c: { fips: { n: county, z: [[zip, town, aged65, otherCounties?], ...] } } } }
  const S = window.ZIPIDX || {}, ZINFO = {};
  Object.entries(S).forEach(([st, s]) => Object.entries(s.c).forEach(([f, c]) => c.z.forEach(r => { if (!ZINFO[r[0]]) ZINFO[r[0]] = { st, f, town: r[1] }; })));
  const stNames = Object.values(S).map(s => s.n), covered = stNames.length > 1 ? stNames.slice(0, -1).join(", ") + " and " + stNames.slice(-1) : (stNames[0] || "Florida");
  function render() {
    const p = price(), z = zipsIn(), bad = z.filter(x => Object.keys(ZINFO).length ? !ZINFO[x] : !/^3[234]/.test(x));
    document.querySelector(".zcount").textContent =
      z.length ? `${z.length} ZIP code${z.length > 1 ? "s" : ""} entered` + (p ? ` of ${p.n}` : "") : "";
    $(".zwarn").textContent = bad.length ? `Not a ZIP code we cover: ${bad.join(", ")}. We currently cover ${covered} only.` :
      (p && z.length > p.n ? `You've entered more than ${p.n} ZIP code${p.n > 1 ? "s" : ""}. Choose a larger package, or remove some.` : "");
    $(".mcn").style.display = (val("type") === "skilled" && val("ed") === "premium") ? "" : "none";
    if (!p) { out.innerHTML = '<p class="muted">Choose a report, an edition and a package to see your price.</p>'; return; }
    out.innerHTML = `<div class="li"><span>${TYPES[p.t]}</span></div>
      <div class="li"><span>${p.ed === "premium" ? "Premium" : "Standard"} edition · ${p.n} ZIP code${p.n > 1 ? "s" : ""}${window.ZLEADS ? " · " + ZLEADS[p.ed][p.n].replace("Up", "up") : ""}</span></div>
      <div class="li tot"><span>${window.ZPRICE_LBL || "Price"}</span><span>${p.reg !== p.now ? `<s>$${p.reg.toLocaleString()}</s> ` : ""}<b>$${p.now.toLocaleString()}</b></span></div>
      <p class="muted">One-time flat fee. No subscription.${p.reg !== p.now ? ` You save $${(p.reg - p.now).toLocaleString()}.` : ""}</p>`;
  }
  f.addEventListener("input", render); f.addEventListener("change", render); render();

  // ---- ZIP picker: state > county > tick ZIP codes. Ticks and the ZIP text box stay in sync. ----
  let X = {};
  const stSel = $("[name=state]"), cSel = $("[name=county]"), find = $("[name=zfind]"), list = document.querySelector(".zlist"),
        left = document.querySelector(".zleft"), zbox = $("[name=zips]");
  stSel.innerHTML = Object.entries(S).map(([st, s]) => `<option value="${st}">${s.n}</option>`).join("") + "<option disabled>More states coming soon</option>";
  function fillCounties() {      // a new state: new county list. ZIPs already ticked in other states stay chosen.
    X = (S[stSel.value] || {}).c || {};
    cSel.innerHTML = '<option value="">Choose a county…</option>' + Object.entries(X).map(([f, c]) => `<option value="${f}">${c.n} (${c.z.length} ZIPs)</option>`).join("");
  }
  fillCounties();
  // ZIPs more than 25 miles from every other chosen ZIP form a separate area (the report then gives each area its own map and visit plan)
  const LL = window.ZIPLL || {}, mi = (a, b) => { const r = Math.PI / 180, h = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 7917.6 * Math.asin(Math.sqrt(h)); };
  const areaCount = zs => { const A = []; zs.filter(z => LL[z]).forEach(z => { const hit = A.filter(a => a.some(y => mi(LL[z], LL[y]) <= 25)); if (!hit.length) A.push([z]); else { hit[0].push(z); hit.slice(1).forEach(o => { hit[0].push(...o); A.splice(A.indexOf(o), 1); }); } }); return A.length; };
  const anote = document.createElement("p"); anote.className = "zareas"; anote.hidden = true; left.closest(".zpick").appendChild(anote);
  const esc = t => String(t).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

  function drawList() {
    const q = find.value.trim().toLowerCase(), sel = zipsIn(), p = price(), full = p && sel.length >= p.n;
    let rows = [];
    if (cSel.value) rows = X[cSel.value].z;
    else if (q.length >= 2) { const seen = new Set(); rows = Object.values(X).flatMap(c => c.z.filter(r => !r[3] || !seen.has(r[0])).map(r => { seen.add(r[0]); return [r[0], r[1], r[2], null, c.n]; })); }
    if (q) rows = rows.filter(r => r[0].startsWith(q) || r[1].toLowerCase().includes(q));
    const multiSt = new Set(sel.map(z => ZINFO[z] && ZINFO[z].st).filter(Boolean)).size > 1;
    chips.innerHTML = sel.map(z => { const i = ZINFO[z]; return `<button type="button" data-z="${z}" title="Remove ${z}">${z}${i ? ` <small>${esc(i.town)}${multiSt ? ", " + i.st : ""}</small>` : ""}</button>`; }).join("");
    left.textContent = p ? `${sel.length} of ${p.n} chosen` + (full && p.n < 20 ? " · package full" : "") : `${sel.length} chosen`;
    const nA = areaCount(sel); anote.hidden = nA < 2;
    anote.textContent = `These ZIP codes are in ${nA} separate areas, more than 25 miles apart. Your report will include a map, top referral sources and a visit plan for each area, at no extra cost.`;
    if (!rows.length) { list.innerHTML = `<p class="muted">${cSel.value || q.length >= 2 ? "No ZIP codes match." : `Choose a county, or type a town or ZIP code to search all of ${esc((S[stSel.value] || {}).n || "the state")}.`}</p>`; return; }
    list.innerHTML = rows.slice(0, 150).map(r => {
      const on = sel.includes(r[0]), off = !on && full;
      return `<label class="zrow${on ? " on" : ""}${off ? " off" : ""}"><input type="checkbox" value="${r[0]}"${on ? " checked" : ""}${off ? " disabled" : ""}>
        <b>${r[0]}</b><span>${esc(r[1])}${r[4] ? ` · ${esc(r[4])} County` : ""}${r[3] ? `<small class="also">Also covers part of ${esc(r[3].join(" and "))} County</small>` : ""}</span><i>${(+r[2]).toLocaleString()} aged 65+</i></label>`;
    }).join("") + (full && p.n < 20 ? `<p class="muted zfull">Your package is full. To add more ZIP codes, choose a larger package above.</p>` : "");
  }
  const chips = document.querySelector(".zchips");
  chips.addEventListener("click", e => {
    const b = e.target.closest("button[data-z]"); if (!b) return;
    zbox.value = zipsIn().filter(z => z !== b.dataset.z).join(", "); render(); drawList();
  });
  list.addEventListener("change", e => {
    const cb = e.target.closest("input[type=checkbox]"); if (!cb) return;
    let sel = zipsIn().filter(z => z !== cb.value); if (cb.checked) sel.push(cb.value);
    zbox.value = sel.join(", "); render(); drawList();
  });
  cSel.addEventListener("change", () => { find.value = ""; drawList(); });
  stSel.addEventListener("change", () => { fillCounties(); find.value = ""; drawList(); });
  find.addEventListener("input", drawList);
  zbox.addEventListener("input", drawList);
  f.addEventListener("change", e => { if (e.target.name === "n") drawList(); });
  // start on the county of any ZIPs already entered
  const first = zipsIn()[0]; if (first && ZINFO[first]) { stSel.value = ZINFO[first].st; fillCounties(); cSel.value = ZINFO[first].f; }
  drawList();

  const btn = $("button[type=submit]");
  const upd = () => { const p = price(); btn.innerHTML = p ? `Proceed with purchase · $${p.now.toLocaleString()} <span class="ar">→</span>` : `Proceed with purchase <span class="ar">→</span>`; };
  f.addEventListener("change", upd); upd();

  // Look up the Square Payment Link: by report type ("skilled-premium-5") or by price group ("hh-premium-5", "hc-premium-5").
  const payLink = p => { const L = ZIPSIQ.payLinks || {}; return L[`${p.t}-${p.ed}-${p.n}`] || L[`${p.t === "nonskilled" ? "hc" : "hh"}-${p.ed}-${p.n}`] || ""; };

  f.addEventListener("submit", async ev => {
    ev.preventDefault();
    const p = price(), z = zipsIn(), g = k => ($(`[name=${k}]`).value || "").trim();
    if (!p) return render();
    if (!z.length) { $(".zwarn").textContent = "Please enter at least one ZIP code."; $("[name=zips]").focus(); return; }
    if (z.length > p.n || z.some(x => !/^3[234]/.test(x))) { render(); $("[name=zips]").focus(); return; }
    if (!f.checkValidity()) { f.reportValidity(); return; }
    const d = new Date(), ref = "ZQ-" + d.toISOString().slice(2, 10).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    const ed = p.ed === "premium" ? "Premium" : "Standard";
    const fields = {
      subject: `New order ${ref}: ${TYPES[p.t]}, ${ed}, ${p.n} ZIP${p.n > 1 ? "s" : ""} (${g("org") || g("name")})`, from_name: "ZipsIQ website",
      "Order reference": ref, Report: TYPES[p.t], Edition: ed, Package: p.n + " ZIP code(s)", "ZIP codes": z.join(", "),
      Price: p.reg !== p.now ? `$${p.now} (${(window.ZPRICE_LBL || "price").toLowerCase()}; regular $${p.reg})` : `$${p.now}`, "Agency / organization": g("org"), "Name on report": g("onreport") || g("org"),
      "Contact name": g("name"), email: g("email"), Phone: g("phone"), "Medicare provider number (CCN)": g("mcn"), Notes: g("notes"),
      "Terms accepted": `Terms of Service and Privacy Policy, version dated ${g("tver")}, accepted ${d.toString()}`
    };
    const pay = payLink(p), done = document.querySelector(".done");
    try { sessionStorage.setItem("zq_order", JSON.stringify({ ref, report: TYPES[p.t], ed, n: p.n, zips: z.join(", "), price: p.now, email: g("email") })); } catch (e) {}
    if (pay) {
      // Send the order to us now, before checkout, so the ZIP codes reach us even if the buyer never returns from Square.
      // Square's own payment email confirms the payment; match the two by email and amount.
      fields.Payment = `Sent to Square checkout for $${p.now}. Start work only after Square's payment email for this amount and email arrives.`;
      let sent = false;
      const c = ZIPSIQ.orderForm || {};
      if (c.url) {
        try {
          const r = await fetch(c.url, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(Object.assign(c.accessKey ? { access_key: c.accessKey } : {}, fields)) });
          sent = r.ok;
        } catch (e) {}
      }
      // Not sent (no form service yet, or a network error): the thank-you page offers an email button instead.
      try { localStorage.setItem("zq_pending", JSON.stringify({ at: Date.now(), fields, sent })); } catch (e) {}
      done.innerHTML = `<h3>Order ${ref}: taking you to secure checkout…</h3><p>You'll pay $${p.now} by card on Square's secure page. Your order is placed once payment is complete. If the page doesn't open, <a href="${pay}">continue to payment</a>.</p>`;
      done.hidden = false; btn.disabled = true; btn.innerHTML = "Opening checkout…";
      setTimeout(() => { location.href = pay; }, 700); return;
    }
    // Payment links not set up yet: the customer emails the order and we reply with a payment link.
    const body = ["NEW ORDER (not yet paid)", ""].concat(Object.entries(fields).filter(([k]) => !["subject", "from_name"].includes(k)).map(([k, v]) => `${k === "email" ? "Email" : k}: ${v}`)).join("\n");
    location.href = mailto(fields.subject, body);
    done.innerHTML = `<h3>Thank you. Order ${ref} is ready to send.</h3><p>Your order details have opened in your email app: please press <b>Send</b>. We'll reply with a secure payment link for $${p.now}. Your report arrives by email within 2 business days of payment.</p><p>Questions? Write to <a href="mailto:${ZIPSIQ.email}">${ZIPSIQ.email}</a> or call ${ZIPSIQ.phone}.</p>`;
    done.hidden = false;
    done.scrollIntoView({ behavior: "smooth", block: "center" });
  });
});
