// Measurement: where a visitor came from (kept with their quote request) and Google Analytics events.
//
// - Lead source: the first page a visitor lands on can carry ad tags (gclid from Google Ads, utm_* from
//   links you tag yourself). We keep the latest tagged visit for 90 days, so a quote sent a few days
//   later still says which ad or link brought the customer in. It is sent along with every quote request.
// - Events (only when ANALYTICS.ga4 is set in data.js):
//     generate_lead   a quote request that actually reached the inbox (the only event that is a lead)
//     phone_tap       someone tapped a call link (a tap, not a completed call)
//     quote_open      the quote form was opened
//     quote_error     a quote request failed to send
import { ANALYTICS } from "./data.js";

const SRC_KEY = "cd-src-v1";
const KEEP_DAYS = 90;
const AD_KEYS = ["gclid", "gbraid", "wbraid", "msclkid", "fbclid", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

function readSrc() {
  try {
    const o = JSON.parse(localStorage.getItem(SRC_KEY) || "null");
    if (o && Date.now() - o.at < KEEP_DAYS * 864e5) return o;
  } catch { /* storage blocked */ }
  return null;
}
function captureSource() {
  const q = new URLSearchParams(location.search);
  const tags = {};
  for (const k of AD_KEYS) { const v = q.get(k); if (v) tags[k] = v.slice(0, 300); }
  let ref = "";
  try { if (document.referrer && new URL(document.referrer).host !== location.host) ref = document.referrer.slice(0, 300); } catch {}
  const old = readSrc();
  // A tagged visit or a visit from another site replaces what we had; a plain internal visit keeps it.
  if (Object.keys(tags).length || (ref && !old?.tags) || !old) {
    const now = { tags, referrer: ref, landing: location.pathname + location.search.slice(0, 300), at: Date.now(), first: old?.first || Date.now() };
    try { localStorage.setItem(SRC_KEY, JSON.stringify(now)); } catch {}
    return now;
  }
  return old;
}
const src = captureSource();

// One readable line for the inquiry: "Google Ads (campaign: Spring Wrap)", "Google search", "Direct", ...
function sourceLabel(s) {
  const t = s?.tags || {};
  const camp = t.utm_campaign ? ` (campaign: ${t.utm_campaign})` : "";
  if (t.gclid || t.gbraid || t.wbraid) return "Google Ads" + camp;
  if (t.msclkid) return "Microsoft Ads" + camp;
  if (t.utm_source) return `${t.utm_source}${t.utm_medium ? " / " + t.utm_medium : ""}${camp}`;
  if (t.fbclid) return "Facebook / Instagram link";
  if (s?.referrer) {
    let host = "";
    try { host = new URL(s.referrer).host.replace(/^www\./, ""); } catch {}
    if (/(^|\.)google\./.test(host)) return "Google search (not an ad)";
    if (/bing\.com|duckduckgo|yahoo\./.test(host)) return "Search engine: " + host;
    if (/facebook|instagram/.test(host)) return "Facebook / Instagram";
    return "Link from " + host;
  }
  return "Direct (typed in, bookmark or untagged link)";
}

// Fields sent with every quote request so each inquiry carries its ad source
export function leadSourceFields() {
  const t = src?.tags || {};
  const out = { lead_source: sourceLabel(src), landing_page: src?.landing || "", referrer: src?.referrer || "" };
  for (const k of AD_KEYS) if (t[k]) out[k] = t[k];
  if (src?.first) out.first_visit = new Date(src.first).toISOString().slice(0, 10);
  return out;
}

// ---------------- Google Analytics 4 (loads only when a measurement ID is set) ----------------
const GA = ANALYTICS?.ga4 || "";
if (GA) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", GA);
  if (ANALYTICS.ads) window.gtag("config", ANALYTICS.ads.split("/")[0]);
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA)}`;
  document.head.append(s);
}

export function track(name, params = {}) {
  if (typeof window.gtag !== "function") return;
  window.gtag("event", name, { ...params, lead_source: sourceLabel(src) });
  // Google Ads conversion for a real lead, if an Ads conversion is set up (ANALYTICS.ads = "AW-123/abcDEF")
  if (name === "generate_lead" && ANALYTICS.ads) window.gtag("event", "conversion", { send_to: ANALYTICS.ads });
}

// Phone taps, tracked apart from leads: a tap only opens the dialer, it isn't a call or a booking
document.addEventListener("click", (e) => {
  const a = e.target.closest?.('a[href^="tel:"]');
  if (a) track("phone_tap", { link_location: a.dataset.loc || a.closest("[data-loc]")?.dataset.loc || location.pathname });
}, { capture: true });
