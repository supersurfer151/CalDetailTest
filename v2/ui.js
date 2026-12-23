// Shared pieces for every v2 page: the build sheet (services the visitor picked, kept between pages),
// the quote form that sends it (drawer on every page, plus the contact page's own form), the toast,
// and the wipe transition between the menu and the garages.
import { VEHICLES, CONTACT, BOAT_RATES, LEADS, lookup, money } from "./data.js";
import { track, leadSourceFields } from "./track.js";

const KEY = "cd-build-v1";
const DRAFT_KEY = "cd-quote-v1";
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------------- Build sheet store ----------------
function read() {
  try {
    const arr = JSON.parse(localStorage.getItem(KEY) || "[]");
    return new Set(Array.isArray(arr) ? arr.filter((k) => lookup(k)) : []);
  } catch { return new Set(); }
}
let picked = read();
const subs = new Set();
function write() { try { localStorage.setItem(KEY, JSON.stringify([...picked])); } catch { /* private mode: keep in memory */ } }
function emit(changed) { subs.forEach((fn) => fn(changed)); }

export const build = {
  has: (k) => picked.has(k),
  list: () => [...picked],
  get size() { return picked.size; },
  toggle(k) {
    const on = !picked.has(k);
    on ? picked.add(k) : picked.delete(k);
    write(); emit(k);
    return on;
  },
  add(k) { if (!picked.has(k) && lookup(k)) { picked.add(k); write(); emit(k); } },
  remove(k) { picked.delete(k); write(); emit(k); },
  clear() { picked.clear(); write(); emit(null); },
  on(fn) { subs.add(fn); return () => subs.delete(fn); },
};
window.addEventListener("storage", (e) => {
  if (e.key === KEY) { picked = read(); emit(null); }
  if (e.key === SIZE_KEY) { sizes = readSizes(); sizeSubs.forEach((fn) => fn(null)); }
});

// ---------------- Size the prices are shown for (car: car / truck / SUV, boat: up to / over 30 ft) ----------------
const SIZE_KEY = "cd-size-v1";
function readSizes() {
  try { const o = JSON.parse(localStorage.getItem(SIZE_KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch { return {}; }
}
let sizes = readSizes();
const sizeSubs = new Set();
export const sizePick = {
  get(veh) {
    const list = VEHICLES[veh]?.pk?.sizes;
    if (!list) return null;
    return list.some((x) => x.id === sizes[veh]) ? sizes[veh] : list[0].id;
  },
  name(veh) { const id = sizePick.get(veh); return VEHICLES[veh]?.pk?.sizes.find((x) => x.id === id)?.name || ""; },
  set(veh, id) {
    if (sizePick.get(veh) === id) return;
    sizes = { ...sizes, [veh]: id };
    try { localStorage.setItem(SIZE_KEY, JSON.stringify(sizes)); } catch { /* private mode: keep in memory */ }
    sizeSubs.forEach((fn) => fn(veh));
  },
  on(fn) { sizeSubs.add(fn); return () => sizeSubs.delete(fn); },
};

// The listed price of a picked item, as text: "$700", "Hull $25/ft · Topside $45/ft", "Call for pricing" or ""
export function priceLine(s) {
  const pk = VEHICLES[s.veh]?.pk;
  if (s.kind === "package" && pk) {
    const p = pk.packages.find((x) => x.id === s.pkg);
    return p ? pk.price(p, sizePick.get(s.veh)).map(([k, v]) => (k ? `${k} ${v}` : v)).join(" · ") : "";
  }
  if (!s.price) return "";
  return typeof s.price === "object" ? money(s.price[sizePick.get(s.veh)]) : s.price;
}

// ---------------- Toast ----------------
let toastEl, toastTimer;
export function toast(msg) {
  if (!toastEl) {
    toastEl = document.createElement("div");
    toastEl.className = "toast";
    toastEl.setAttribute("role", "status");
    document.body.append(toastEl);
  }
  toastEl.textContent = msg;
  toastEl.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 2200);
}

// ---------------- Count badges ----------------
function syncCounts(bump) {
  document.querySelectorAll("[data-sheet-count]").forEach((el) => {
    el.textContent = String(picked.size);
    el.classList.toggle("has", picked.size > 0);
    if (bump && !reduced) {
      el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
      setTimeout(() => el.classList.remove("bump"), 300);
    }
  });
}

// Packages first, then everything else in the order it was picked
const pkgFirst = (arr) => arr.sort((a, b) => (b.kind === "package") - (a.kind === "package"));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const telLink = (loc) => `<a href="tel:${CONTACT.tel}" data-loc="${loc}">${CONTACT.phone}</a>`;

// =====================================================================================
// Quote form: shared by the drawer (every page) and the contact page's form (data-quote-form).
// Field names match the contact page's HTML, so both send the same thing.
// =====================================================================================
const FIELDS = ["name", "phone", "email", "vehicle", "size", "feet", "location", "message"];
const TICKS = ["story", "tower"];

function saveDraft(form) {
  const f = form.elements, d = {};
  FIELDS.forEach((n) => { if (f[n]) d[n] = f[n].value; });
  TICKS.forEach((n) => { if (f[n]) d[n] = f[n].checked; });
  try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch {}
}
function loadDraft(form) {
  let d = {};
  try { d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "{}") || {}; } catch {}
  const f = form.elements;
  FIELDS.forEach((n) => { if (f[n] && typeof d[n] === "string" && n !== "size" && !f[n].value) f[n].value = d[n]; });
  TICKS.forEach((n) => { if (f[n] && d[n]) f[n].checked = true; });
}
const clearDraft = () => { try { sessionStorage.removeItem(DRAFT_KEY); } catch {} };

// The services a form is asking about: the build sheet, or the contact page's ticked boxes
function itemsFor(form) {
  const boxes = [...form.querySelectorAll("input[data-key]")];
  const keys = boxes.length ? boxes.filter((b) => b.checked).map((b) => b.dataset.key) : build.list();
  return keys.map(lookup).filter(Boolean);
}

// Show the car / boat fields only when a car / boat service is on the request (all of them show without JS)
function syncVehicleFields(form) {
  const items = itemsFor(form);
  const hasBoat = items.some((s) => s.veh === "boat");
  const hasCar = items.some((s) => s.veh === "car");
  form.querySelectorAll("[data-boat-only]").forEach((el) => (el.hidden = !hasBoat));
  form.querySelectorAll("[data-car-only]").forEach((el) => (el.hidden = !hasCar));
  if (form.elements.size) form.elements.size.value = sizePick.get("car");
}

// Estimate from the listed prices: car packages and individual services by size, boat work by length
function estimateLines(form) {
  const f = form.elements;
  const items = itemsFor(form);
  const lines = [];
  const car = items.filter((s) => s.veh === "car" && (s.kind === "package" || s.kind === "single"));
  if (car.length) {
    const size = sizePick.get("car");
    const total = car.reduce((n, s) => n + s.price[size], 0);
    const parts = car.map((s) => `${s.name} ${money(s.price[size])}`).join(" + ");
    lines.push(`${sizePick.name("car")}: ${parts}${car.length > 1 ? ` = ${money(total)}` : ""}`);
  }
  const len = parseFloat(f.feet?.value);
  const boat = items.filter((s) => s.veh === "boat");
  if (boat.length && len > 0) {
    const ft = Math.round(len * 10) / 10;
    const size = ft > 30 ? "over30" : "upto30";
    for (const s of boat) {
      if (s.kind === "package") {
        const hull = s.rates.hull[size] * ft, top = s.rates.topside * ft;
        const story = f.story?.checked ? ` + second story ${money(BOAT_RATES.secondStory * ft)}` : "";
        lines.push(`${s.name}, ${ft} ft: hull ${money(hull)}, topside ${money(top)}${story}`);
      } else if (s.id === "hull-paint") lines.push(`Bottom paint, ${ft} ft: ${money(BOAT_RATES.bottomPaint * ft)}`);
      else if (s.id === "wrap") lines.push(`Shrink wrap, ${ft} ft: ${money((f.tower?.checked ? BOAT_RATES.wrapTall : BOAT_RATES.wrap) * ft)}`);
    }
  }
  if (boat.some((s) => s.id === "wrap-door")) lines.push(`Zippered access door: ${money(BOAT_RATES.wrapDoor)}`);
  const sand = BOAT_RATES.sanding;
  if (boat.some((s) => s.id === "sanding")) lines.push(`Wet sanding, if your gel coat needs it: hull +${money(sand.hull)}, topside +$${sand.topside[0]}–$${sand.topside[1]}/ft`);
  return lines;
}
function renderEstimate(form) {
  const out = form.querySelector(".sheet-estimate");
  if (!out) return;
  const lines = estimateLines(form);
  out.hidden = !lines.length;
  out.innerHTML = lines.length ? `<b>Estimate from our listed prices</b>${lines.map((l) => `<span>${esc(l)}</span>`).join("")}<small>Anything without a listed price is quoted separately. We confirm every price in your quote.</small>` : "";
}

// Everything the customer filled in, as one set of fields (these are the lines in the email you get)
function collect(form) {
  const f = form.elements;
  const items = itemsFor(form);
  const groups = {};
  items.forEach((s) => (groups[s.veh] ||= []).push(s));
  const services = Object.entries(groups).map(([veh, arr]) => {
    const size = VEHICLES[veh].pk && (veh !== "boat") ? ` (${sizePick.name(veh)})` : "";
    return `${VEHICLES[veh].name}${size}:\n` + pkgFirst(arr).map((s) => { const pr = priceLine(s); return `- ${s.name}${s.kind === "package" ? " (package)" : ""}${pr ? `: ${pr}` : ""}`; }).join("\n");
  }).join("\n\n");
  const out = {
    name: f.name.value.trim(),
    phone: f.phone?.value.trim() || "",
    email: f.email?.value.trim() || "",
    vehicle: f.vehicle?.value.trim() || "",
    services: services || "Not sure yet / just a question",
  };
  if (items.some((s) => s.veh === "car")) out.vehicle_size = sizePick.name("car");
  if (items.some((s) => s.veh === "boat")) {
    const extra = [f.story?.checked && "second story", f.tower?.checked && "mast up or tower"].filter(Boolean).join(", ");
    out.boat_length = (f.feet?.value ? f.feet.value + " ft" : "not sure") + (extra ? ` (${extra})` : "");
    out.boat_location = f.location?.value.trim() || "";
  }
  const est = estimateLines(form);
  if (est.length) out.estimate = est.join("\n");
  out.message = f.message?.value.trim() || "";
  out.sent_from = location.pathname;
  return { fields: { ...out, ...leadSourceFields() }, items };
}

// ---------------- Spam check (Cloudflare Turnstile) ----------------
// Loads only when someone starts a quote, and usually stays invisible. The server checks its token.
let turnstileLoad = null;
const widgets = new WeakMap();   // form -> { id, token, waiting }
function loadTurnstile() {
  return (turnstileLoad ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    s.onerror = () => { turnstileLoad = null; reject(new Error("turnstile")); };
    document.head.append(s);
  }));
}
async function mountTurnstile(form) {
  const box = form.querySelector(".qf-turnstile");
  if (!LEADS.turnstileSiteKey || !box || widgets.has(form)) return;
  const st = { id: null, token: "", waiting: [] };
  widgets.set(form, st);
  try {
    const ts = await loadTurnstile();
    st.id = ts.render(box, {
      sitekey: LEADS.turnstileSiteKey, action: "quote", appearance: "interaction-only", "refresh-expired": "auto",
      callback: (t) => { st.token = t; st.waiting.splice(0).forEach((w) => w(t)); },
      "expired-callback": () => { st.token = ""; },
      "error-callback": () => { st.token = ""; },
    });
  } catch {
    widgets.delete(form);   // blocked or offline: the send fails safely and offers call / email
  }
}
async function turnstileToken(form) {
  await mountTurnstile(form);
  const st = widgets.get(form);
  if (!st) return "";
  if (st.token) return st.token;
  return new Promise((resolve) => { st.waiting.push(resolve); setTimeout(() => resolve(st.token), 12000); });
}
function resetTurnstile(form) {
  const st = widgets.get(form);
  if (st && st.id != null && window.turnstile) { st.token = ""; window.turnstile.reset(st.id); }
}

// Post to /api/quote. Resolves only when the server confirms the email went out.
async function sendLead(fields, form) {
  const fail = (code, message = "") => Object.assign(new Error(message || code), { code });
  if (!LEADS.endpoint) throw fail("not-configured");
  const body = { ...fields };
  if (LEADS.turnstileSiteKey) body.turnstile = await turnstileToken(form);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(LEADS.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
      credentials: "same-origin",
    });
    let data = {};
    try { data = await res.json(); } catch { /* not JSON */ }
    if ([404, 405, 501].includes(res.status) || data.error === "not_configured") throw fail("not-configured");
    if (res.status === 429) throw fail("busy");
    if (res.status === 422) throw fail("invalid", data.message);
    if (res.status === 403 && data.error === "verification") throw fail("verify");
    if (!res.ok || data.success !== true) throw fail("rejected", data.message);
    return data;
  } catch (err) {
    if (!err.code) err.code = err.name === "AbortError" ? "timeout" : "network";
    throw err;
  } finally {
    clearTimeout(timer);
    resetTurnstile(form);   // each check token works once
  }
}

// Plain-text version of the request, for the "email it instead" fallback
function mailtoHref(fields) {
  const lines = ["Hi Callahan Detail,", "", "I'd like a quote for:", fields.services, ""];
  if (fields.vehicle) lines.push(`Vehicle / boat: ${fields.vehicle}${fields.vehicle_size ? ` (${fields.vehicle_size})` : ""}`);
  if (fields.boat_length) lines.push(`Boat length: ${fields.boat_length}`);
  if (fields.boat_location) lines.push(`Where it's kept: ${fields.boat_location}`);
  if (fields.estimate) lines.push("", "Estimate from your listed prices:", fields.estimate);
  if (fields.message) lines.push("", fields.message);
  lines.push("", "Thanks,", fields.name, fields.phone, fields.email);
  const subject = `Quote request${fields.vehicle ? " – " + fields.vehicle : ""}`;
  return `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.filter((l) => l !== undefined).join("\n"))}`;
}

function showError(form, err, fields) {
  const box = form.querySelector(".qf-msg");
  const notReady = err.code === "not-configured";
  const why = {
    busy: "Too many requests from this connection. Please wait a few minutes, or call us.",
    invalid: err.message ? `${err.message}. Nothing you typed was lost.` : "",
    verify: "We couldn’t confirm the request came from a person. Try again, or call us and we’ll take it over the phone.",
  }[err.code] || "Nothing you typed was lost. Try again, or call us and we’ll take it over the phone.";
  box.innerHTML = `
    <b>${notReady ? "Online requests aren’t switched on yet" : "Your request didn’t send"}</b>
    <p>${notReady ? "Please call or email us for now." : esc(why)}</p>
    <div class="qf-actions">
      ${notReady ? "" : `<button class="btn btn-accent" type="submit">Try again</button>`}
      <a class="btn btn-solid" href="tel:${CONTACT.tel}" data-loc="quote-error">Call ${CONTACT.phone}</a>
      <a class="btn btn-line" href="${esc(mailtoHref(fields))}">Email it instead</a>
    </div>`;
  box.hidden = false;
  box.scrollIntoView?.({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
}

function showDone(form, fields, items) {
  const done = document.createElement("div");
  done.className = "qf-done";
  done.tabIndex = -1;
  done.innerHTML = `
    <p class="qf-done-k">Request received</p>
    <h3>Thanks, ${esc(fields.name.split(" ")[0])}.</h3>
    <p>We have your request${items.length ? ` for ${items.length} service${items.length > 1 ? "s" : ""}` : ""} and will get back to you by ${fields.phone && fields.email ? "phone or email" : fields.phone ? "phone" : "email"}.</p>
    <p class="qf-done-call">Need us sooner? Call ${telLink("quote-done")}.</p>`;
  form.hidden = true;
  form.closest(".sheet")?.classList.add("is-done");
  form.after(done);
  done.focus();
  return done;
}

// Hook up a quote form: live estimate, draft kept while typing, validation and sending
function wireForm(form, where) {
  loadDraft(form);
  form.addEventListener("focusin", () => mountTurnstile(form), { once: true });
  form.addEventListener("input", (e) => {
    const t = e.target;
    if (t.name === "size") sizePick.set("car", t.value);
    if (t.name === "feet") {
      const len = parseFloat(t.value);
      if (len > 0) sizePick.set("boat", len > 30 ? "over30" : "upto30");
    }
    if (t.dataset.key) { build[t.checked ? "add" : "remove"](t.dataset.key); syncVehicleFields(form); }
    if (t.getAttribute("aria-invalid")) t.removeAttribute("aria-invalid");
    saveDraft(form);
    renderEstimate(form);
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = form.elements;
    if (f.botcheck?.checked || f._gotcha?.value) return;            // spam bot filled the hidden field
    const msg = form.querySelector(".qf-msg");
    msg.hidden = true;
    const problems = [];
    if (!f.name.value.trim()) problems.push([f.name, "Add your name"]);
    const phone = f.phone.value.trim(), email = f.email.value.trim();
    if (!phone && !email) problems.push([f.phone, "Add a phone number or email so we can reply"]);
    else if (email && !f.email.checkValidity()) problems.push([f.email, "Check the email address"]);
    else if (phone && phone.replace(/\D/g, "").length < 7) problems.push([f.phone, "Check the phone number"]);
    if (problems.length) {
      problems.forEach(([el]) => el.setAttribute("aria-invalid", "true"));
      msg.innerHTML = `<b>${esc(problems[0][1])}</b>`;
      msg.hidden = false;
      problems[0][0].focus();
      return;
    }
    const btn = form.querySelector(".qf-send");
    const { fields, items } = collect(form);
    btn.disabled = true;
    btn.textContent = "Sending…";
    form.setAttribute("aria-busy", "true");
    try {
      await sendLead(fields, form);
      track("generate_lead", { form: where, services: items.length, vehicles: [...new Set(items.map((s) => s.veh))].join(",") || "none" });
      showDone(form, fields, items);
      clearDraft();
      build.clear();
      form.reset();
    } catch (err) {
      track("quote_error", { form: where, reason: err.code || "unknown" });
      showError(form, err, fields);
    } finally {
      btn.disabled = false;
      btn.textContent = "Send quote request";
      form.removeAttribute("aria-busy");
    }
  });
}

// ---------------- Drawer ----------------
let sheet, scrim, lastFocus, madeInert = [];

function formFields() {
  return `
    <div class="row">
      <label><span>Name <i aria-hidden="true">*</i></span><input name="name" type="text" autocomplete="name" maxlength="100" required /></label>
      <label>Phone<input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="40" /></label>
    </div>
    <label>Email<input name="email" type="email" autocomplete="email" maxlength="254" /></label>
    <label>Vehicle or boat<input name="vehicle" type="text" placeholder="Year, make and model" maxlength="120" /></label>
    <label data-car-only>Vehicle size<select name="size">${VEHICLES.car.pk.sizes.map((x) => `<option value="${x.id}">${x.name}</option>`).join("")}</select></label>
    <div class="row" data-boat-only>
      <label>Boat length (ft)<input name="feet" type="number" min="5" max="150" inputmode="decimal" placeholder="e.g. 24" /></label>
      <div class="ticks">
        <label class="tick"><input name="story" type="checkbox" /> Second story</label>
        <label class="tick"><input name="tower" type="checkbox" /> Mast up or tower</label>
      </div>
    </div>
    <label data-boat-only>Where is it kept?<input name="location" type="text" placeholder="Marina, town or driveway" maxlength="200" /></label>
    <label>Message<textarea name="message" rows="3" placeholder="Condition, timing, questions" maxlength="5000"></textarea></label>
    <label class="hp" aria-hidden="true">Leave this empty<input name="botcheck" type="checkbox" tabindex="-1" autocomplete="off" /></label>
    <div class="qf-turnstile"></div>`;
}

function mountSheet() {
  scrim = document.createElement("div");
  scrim.className = "sheet-scrim";
  scrim.dataset.sheetClose = "";
  sheet = document.createElement("div");   // a div: role="dialog" isn't allowed on <aside>
  sheet.className = "sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-labelledby", "sheet-title");
  sheet.innerHTML = `
    <div class="sheet-head">
      <h2 id="sheet-title">Get a Quote <span class="sheet-count" data-sheet-count>0</span></h2>
      <button class="sheet-close" type="button" data-sheet-close aria-label="Close quote form">×</button>
    </div>
    <div class="sheet-body">
      <div class="sheet-list"></div>
      <form class="sheet-form" novalidate>
        <h3>Your details</h3>
        ${formFields()}
        <p class="sheet-estimate" hidden></p>
        <div class="qf-msg" role="alert" hidden></div>
        <button class="btn btn-accent qf-send" type="submit">Send quote request</button>
        <p class="sheet-note">Add a phone number or email so we can reply. Pricing depends on size, condition and the services you choose; we’ll confirm everything in your quote.</p>
        <p class="sheet-note qf-privacy">We use your details only to answer your request. See our <a href="${document.body.dataset.base || ""}privacy/">Privacy Policy</a> and <a href="${document.body.dataset.base || ""}service-terms/">Service Terms</a>.</p>
        <p class="sheet-call">Prefer to talk? Call ${telLink("quote-form")}</p>
      </form>
    </div>`;
  document.body.append(scrim, sheet);
  wireForm(sheet.querySelector("form"), "drawer");
  sheet.querySelector(".sheet-list").addEventListener("click", (e) => {
    const k = e.target.closest("[data-remove]")?.dataset.remove;
    if (k) build.remove(k);
  });
}

function renderSheet() {
  if (!sheet) return;
  const list = sheet.querySelector(".sheet-list");
  const items = build.list().map(lookup).filter(Boolean);
  if (!items.length) {
    list.innerHTML = `
      <div class="sheet-empty">
        <p>Tell us what you need below, or pick services first: choose your vehicle, pick a package or tap a part.</p>
        <div class="sheet-go">
          ${Object.values(VEHICLES).map((v) => `<a href="${base}${v.page}" data-wipe="${v.name}">${v.name}<span aria-hidden="true">→</span></a>`).join("")}
        </div>
      </div>`;
  } else {
    const groups = {};
    items.forEach((s) => (groups[s.veh] ||= []).push(s));
    list.innerHTML = Object.entries(groups).map(([veh, arr]) => `
      <div class="sheet-group">
        <h3>${VEHICLES[veh].name}${VEHICLES[veh].pk ? `<span class="sheet-size">${esc(sizePick.name(veh))}</span>` : ""}<a href="${base}${VEHICLES[veh].page}" data-wipe="${VEHICLES[veh].name}">Edit</a></h3>
        ${pkgFirst(arr).map((s) => { const pr = priceLine(s); return `<div class="sheet-item"><span>${esc(s.name)}<small>${esc(s.short)}</small>${pr ? `<b class="sheet-price">${esc(pr)}</b>` : ""}</span><button type="button" data-remove="${s.key}" aria-label="Remove ${esc(s.name)}">×</button></div>`; }).join("")}
      </div>`).join("");
  }
  const form = sheet.querySelector("form");
  syncVehicleFields(form);
  renderEstimate(form);
}

// Pages in subfolders (service pages) set <body data-base="../"> so drawer links reach the garages
const base = document.body.dataset.base || "";

export function openSheet() {
  lastFocus = document.activeElement;
  const form = sheet.querySelector("form");
  if (form.hidden) { form.hidden = false; sheet.querySelector(".qf-done")?.remove(); sheet.classList.remove("is-done"); }
  form.querySelector(".qf-msg").hidden = true;
  renderSheet();
  document.documentElement.classList.add("sheet-open");
  madeInert = [...document.body.children].filter((el) => el !== sheet && el !== scrim && el !== toastEl && !el.matches("script") && !el.inert);
  madeInert.forEach((el) => (el.inert = true));
  setTimeout(() => sheet.querySelector(".sheet-close").focus(), 50);
  track("quote_open", { page: location.pathname });
}
export function closeSheet() {
  if (!isSheetOpen()) return;
  document.documentElement.classList.remove("sheet-open");
  madeInert.forEach((el) => (el.inert = false));
  madeInert = [];
  lastFocus?.focus?.({ preventScroll: true });
}
export const isSheetOpen = () => document.documentElement.classList.contains("sheet-open");

// ---------------- Wipe transitions ----------------
export function wipeTo(url, label) {
  if (reduced) { location.href = url; return; }
  const w = makeWipe(label, "Loading");
  w.classList.add("wipe-in");
  try { sessionStorage.setItem("cd-wipe", label || "1"); } catch {}
  setTimeout(() => (location.href = url), 520);
}
export function makeWipe(title, kicker, tip) {
  const w = document.createElement("div");
  w.className = "wipe";
  w.setAttribute("aria-hidden", "true");
  w.innerHTML = `<div class="wipe-inner"><p class="wipe-kicker">${esc(kicker || "")}</p><p class="wipe-title">${esc(title || "")}</p><div class="wipe-bar"><i></i></div>${tip ? `<p class="wipe-tip"><b>Tip</b>${esc(tip)}</p>` : ""}</div>`;
  document.body.append(w);
  return w;
}
export function wipeOut(w) {
  if (!w) return;
  w.classList.remove("wipe-in", "wipe-cover");
  void w.offsetWidth;
  w.classList.add("wipe-cover");
  requestAnimationFrame(() => {
    w.classList.remove("wipe-cover");
    w.classList.add("wipe-out");
    setTimeout(() => w.remove(), 750);
  });
}

// ---------------- Init (runs on every page) ----------------
mountSheet();
syncCounts(false);
build.on((k) => { syncCounts(k !== null); if (isSheetOpen()) renderSheet(); });
sizePick.on(() => { if (isSheetOpen()) renderSheet(); });

// The contact page's own form (works without JavaScript; this makes it send in place)
document.querySelectorAll("form[data-quote-form]").forEach((form) => {
  form.querySelectorAll("input[data-key]").forEach((b) => { if (build.has(b.dataset.key)) b.checked = true; });
  form.noValidate = true;
  wireForm(form, "contact");
  syncVehicleFields(form);
  renderEstimate(form);
});

document.addEventListener("click", (e) => {
  const opener = e.target.closest("[data-sheet-open]");
  if (opener) {
    if (opener.matches("a") && (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) return;   // new tab: follow the link
    e.preventDefault();
    (opener.dataset.pick || "").split(",").filter(Boolean).forEach((k) => build.add(k));
    openSheet();
    return;
  }
  if (e.target.closest("[data-sheet-close]")) { closeSheet(); return; }
  const a = e.target.closest("a[data-wipe]");
  if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
    e.preventDefault();
    closeSheet();
    wipeTo(a.href, a.dataset.wipe);
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isSheetOpen()) { e.stopImmediatePropagation(); closeSheet(); }
}, true);

// Coming back with the browser's back button restores the page from cache with the wipe still drawn
window.addEventListener("pageshow", (e) => {
  if (e.persisted) document.querySelectorAll(".wipe").forEach((w) => w.remove());
  picked = read(); syncCounts(false);
});

// A link to #quote opens the quote form on pages that don't have one of their own
if (location.hash === "#quote" && !document.getElementById("quote")) openSheet();

document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
