// Interactive Florida county map (home page). Data: window.ZCOUNTY = {c: {fips: {...}}, fl: {...}, asof}
(function () {
  const box = document.querySelector(".cmap");
  if (!box || !window.ZCOUNTY) return;
  const D = window.ZCOUNTY, C = D.c, FL = D.fl;
  const nf = n => Math.round(n).toLocaleString("en-US");
  const M = {
    p65: { t: "Aged 65+", d: "Share of residents aged 65 and over, 2025", f: v => v.toFixed(1) + "%" },
    p85: { t: "Aged 85+", d: "Residents aged 85 and over, 2025", f: nf },
    al:  { t: "Living alone", d: "Share of residents aged 65+ who live alone", f: v => v.toFixed(1) + "%" },
    ma:  { t: "Medicare Advantage", d: "Share of people on Medicare enrolled in a Medicare Advantage plan, " + D.asof, f: v => v.toFixed(0) + "%" },
    hh:  { t: "Home health referrals", d: "Home health certifications signed by doctors practising in the county in 2024, per 1,000 people on Medicare", f: v => v.toFixed(1) }
  };
  const COL = ["#e3f2ef", "#b3dfd8", "#6fc4b8", "#2a9a9c", "#1f5f7b"];
  const paths = [...box.querySelectorAll("svg path")];
  const tabs = box.querySelector(".ctabs"), leg = box.querySelector(".clegend"), side = box.querySelector(".cside"), tip = box.querySelector(".ctip");
  let metric = "p65", sel = "12103";

  tabs.innerHTML = Object.entries(M).map(([k, m]) => `<button type="button" data-k="${k}">${m.t}</button>`).join("");
  tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { metric = b.dataset.k; paint(); } });

  function cuts(k) {
    const v = Object.values(C).map(x => x[k]).filter(x => x != null).sort((a, b) => a - b);
    return [1, 2, 3, 4].map(i => v[Math.floor(v.length * i / 5)]);
  }
  function bin(v, q) { let i = 0; while (i < 4 && v >= q[i]) i++; return i; }

  function paint() {
    const q = cuts(metric), m = M[metric];
    tabs.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.k === metric));
    paths.forEach(p => {
      const v = (C[p.dataset.f] || {})[metric];
      p.style.fill = v == null ? "#eef1f4" : COL[bin(v, q)];
      p.classList.toggle("sel", p.dataset.f === sel);
    });
    const lo = Object.values(C).map(x => x[metric]).filter(x => x != null);
    const edges = [Math.min(...lo), ...q, Math.max(...lo)];
    leg.innerHTML = `<p>${m.d}</p><div class="lb">` + COL.map((c, i) =>
      `<span><i style="background:${c}"></i>${m.f(edges[i])}–${m.f(edges[i + 1])}</span>`).join("") + "</div>";
    show(sel);
  }

  function show(f) {
    const x = C[f]; if (!x) return;
    sel = f;
    paths.forEach(p => p.classList.toggle("sel", p.dataset.f === f));
    const rows = Object.entries(M).map(([k, m]) => x[k] == null ? "" :
      `<tr class="${k === metric ? "on" : ""}"><th>${m.t}</th><td>${m.f(x[k])}</td><td class="fl">${m.f(FL[k])}</td></tr>`).join("");
    side.innerHTML = `<div class="eyebrow">County snapshot</div><h3>${x.n} County</h3>${x.m ? `<p class="metro">${x.m} area</p>` : ""}
      <table><thead><tr><th></th><th>County</th><th class="fl">Florida</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="note">County totals from public data. A ZipsIQ report goes down to your ZIP codes and names the doctors, hospitals and facilities behind the numbers.</p>
      <a class="btn mint" href="order.html">Order a report for ${x.n} County <span class="ar">→</span></a>`;
  }

  paths.forEach(p => {
    p.addEventListener("click", () => show(p.dataset.f));
    p.addEventListener("mousemove", e => {
      const x = C[p.dataset.f]; if (!x) return;
      const r = box.querySelector(".cwrap").getBoundingClientRect();
      tip.innerHTML = `<b>${x.n}</b>${M[metric].t}: ${M[metric].f(x[metric] ?? 0)}`;
      tip.style.left = (e.clientX - r.left + 14) + "px"; tip.style.top = (e.clientY - r.top + 14) + "px"; tip.hidden = false;
    });
    p.addEventListener("mouseleave", () => { tip.hidden = true; });
  });
  paint();
})();
