// ZipsIQ site settings. When your booking pages exist, paste their links here and every
// "Book a meeting" button will open them. Until then the buttons open an email to us.
const ZIPSIQ = {
  email: "info@zipsiq.com",
  phone: "813-919-5555",
  booking: "https://calendar.google.com/calendar/appointments/schedules/AcZssZ24ftQ1je7Rn2gBUXtiFCXUrjurtNwuz51ZuKLnMi29sUDumbujmb2HUR8IGvsA3a8_VNN7oKbA",  // Google Calendar booking page (info@zipsiq.com); creates a Google Meet link automatically
  platform: "Google Meet",

  // Where "Buy now" sends the order details (so you get the ZIP codes before the customer pays).
  // Web3Forms (free): url "https://api.web3forms.com/submit" and the access key they email you.
  // Formspree: url "https://formspree.io/f/your-form-id" and leave accessKey empty.
  orderForm: { url: "https://api.web3forms.com/submit", accessKey: "629ed3d4-074d-4637-a8e3-deb08a97c994" },

  // Square Payment Links, one per price (12 in all). Create them in Square Dashboard > Payment Links.
  // hh = home health, assisted living and rehab prices; hc = home care prices.
  payLinks: {
    "hh-standard-1": "https://square.link/u/fZZAEFXk", "hh-standard-5": "https://square.link/u/e4NVyMUT", "hh-standard-20": "https://square.link/u/ytmfTr9H",
    "hh-premium-1": "https://square.link/u/PBabpzun",  "hh-premium-5": "https://square.link/u/5h4KSiWT",  "hh-premium-20": "https://square.link/u/5ZJC06xd",
    "hc-standard-1": "https://square.link/u/OPE10Sfj", "hc-standard-5": "https://square.link/u/hB23ZYL0", "hc-standard-20": "https://square.link/u/9Uo8j6Tc",
    "hc-premium-1": "https://square.link/u/OP4sMRFD",  "hc-premium-5": "https://square.link/u/O1N5LS3C",  "hc-premium-20": "https://square.link/u/qEPZ38jr"
  }
};

function mailto(subject, body) {
  return "mailto:" + ZIPSIQ.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
}

document.addEventListener("DOMContentLoaded", () => {
  // mobile menu
  const m = document.querySelector(".menu"), n = document.querySelector("nav.main");
  if (m && n) m.addEventListener("click", () => n.classList.toggle("open"));

  // booking buttons (data-book)
  document.querySelectorAll("[data-book]").forEach(a => {
    const url = ZIPSIQ.booking, label = ZIPSIQ.platform;
    if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener"; }
    else a.href = mailto("Meeting request (" + label + ")",
      "Hello ZipsIQ,\n\nI'd like to schedule a 30-minute " + label + " call.\n\nName:\nOrganization:\nPhone:\nZIP codes or area of interest:\nTimes that suit me (with time zone):\n\nThank you");
  });

  // request form: builds an email in the visitor's mail app
  const f = document.querySelector("form.req");
  if (f) f.addEventListener("submit", ev => {
    ev.preventDefault();
    const d = new FormData(f), g = k => (d.get(k) || "").toString().trim();
    const body = [
      "Name: " + g("name"), "Organization: " + g("org"), "Email: " + g("email"), "Phone: " + g("phone"),
      "Interested in: " + g("service"), "ZIP codes or area: " + g("zips"),
      "Preferred meeting: " + g("platform"), "Times that suit me: " + g("times"), "", g("msg")
    ].join("\n");
    window.location.href = mailto("Meeting request from " + (g("org") || g("name")), body);
  });
});

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll(".slider").forEach(function (box) {
    var slides = box.querySelectorAll(".sl"), dots = box.querySelectorAll(".sl-dots button"), i = 0;
    function show(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.hidden = k !== i; });
      dots.forEach(function (d, k) { d.setAttribute("aria-current", k === i ? "true" : "false"); });
    }
    box.querySelector(".sl-prev").addEventListener("click", function () { show(i - 1); });
    box.querySelector(".sl-next").addEventListener("click", function () { show(i + 1); });
    dots.forEach(function (d, k) { d.addEventListener("click", function () { show(k); }); });
    box.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(i - 1);
      if (e.key === "ArrowRight") show(i + 1);
    });
    var x0 = null;
    box.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1));
    });
  });
});
