// Every service on the site lives here: the garages (car / boat / motorcycle), the build sheet and the
// quote email all read from this one file. To change a service, edit it here and everything updates.
//
//   SERVICES[id]  name, short (one line), desc (2–3 sentences), img, optional facts [[label, value]], incl [bullets],
//                 price: a number by size ({ car, truck, suv }) or a line of text ("$25/ft", "Call for pricing")
//   VEHICLES      each vehicle's parts ("zones"); a zone lists the service ids shown when you click that part.
//                 The same service can appear on more than one part (e.g. ceramic coating on hull and topside).
//                 `pk` is the vehicle's packages window (car and boat): sizes, packages, prices and add-ons.
//
// Car packages, prices and add-ons live in ../packages.js (shared with the main site) and are merged in below.
// Boat packages and per-foot prices are further down in this file (BOAT_PACKAGES).
import { PACKAGES as CAR_PACKAGES, ADDONS, ADDON_GROUPS, ADDON_PRICE, MORE, ITEMS as CAR_ITEMS, SIZES as CAR_SIZES, SINGLES } from "./packages.js";

const CD = "assets/cd/";
const TH = "assets/cd/thumb/";

export const money = (n) => "$" + n.toLocaleString("en-US");
const perFt = (n) => `$${n}/ft`;

export const CONTACT = {
  phone: "781-635-2928",
  tel: "+17816352928",
  email: "callahandetail@gmail.com",
  address: "43 Mattakeesett St, Pembroke, MA 02359",
  maps: "https://maps.app.goo.gl/f5N8f3a1X69sGn969",
  hours: "Mon – Fri · 7:30 AM – 6:00 PM",
  instagram: "https://www.instagram.com/callahan_detail/",
  facebook: "https://www.facebook.com/CallahanDetail/",
};

// ---------------- Where quote requests go ----------------
// Both quote forms post to /api/quote: a small Cloudflare Pages Function (site/functions/api/quote.js) that
// checks each request on the server and emails it to the shop. Its keys live in Cloudflare's settings, never
// in this file. "Request received" shows only after that function says the email went out.
//   turnstileSiteKey: the Cloudflare Turnstile widget's public site key (the spam check). It is meant to be
//   public. Leave it empty and the form can't send, because the function requires the check.
// The GitHub test copy has no /api/quote, so there the form says online requests aren't switched on yet.
export const LEADS = {
  endpoint: "/api/quote",
  turnstileSiteKey: "",
};

// ---------------- Analytics ----------------
// ga4: a Google Analytics 4 measurement ID ("G-XXXXXXX"). Leave empty to load no analytics at all.
// ads: optional Google Ads conversion ("AW-123456789/AbCdEf") counted only when a quote really sends.
export const ANALYTICS = {
  ga4: "",
  ads: "",
};

// Real pages for each service (the 3D garages link to them, and they link back)
export const SERVICE_PAGES = {
  auto: { href: "auto-detailing/", name: "Auto Detailing" },
  correction: { href: "paint-correction/", name: "Paint Correction" },
  ceramic: { href: "ceramic-coating/", name: "Ceramic Coating" },
  ppf: { href: "paint-protection-film/", name: "Paint Protection Film" },
  tint: { href: "window-tinting/", name: "Window Tinting" },
  headlights: { href: "headlight-restoration/", name: "Headlight Restoration" },
  marine: { href: "marine-detailing/", name: "Marine Detailing" },
  wrap: { href: "boat-shrink-wrapping/", name: "Boat Shrink Wrapping" },
  moto: { href: "motorcycle-detailing/", name: "Motorcycle Detailing" },
};

// ---------------- Boat prices (per foot of boat length) ----------------
export const BOAT_RATES = {
  secondStory: 15,                       // added per foot to either package
  sanding: { hull: 100, topside: [150, 200] },   // hull: flat $100 extra; topside: per foot
  bottomPaint: 25,
  wrap: 25, wrapTall: 35,                // shrink wrap; mast up or tower
  wrapDoor: 50,                          // flat
};

export const SERVICES = {
  // ---------------- Car: packages, individual services, add-ons and more services come from ../packages.js ----------------

  // ---------------- Boat ----------------
  // Hull and topside polishing are the boat packages (BOAT_PACKAGES below); these are the extras.
  sanding: {
    kind: "addon", group: "prep",
    name: "Wet Sanding", short: "For gel coat too far gone for a compound", img: TH + "blue-boat-bow-anchor-detail-dry-dock-pembroke.jpg",
    price: `Hull +$${BOAT_RATES.sanding.hull} · Topside +$${BOAT_RATES.sanding.topside[0]}–$${BOAT_RATES.sanding.topside[1]}/ft`,
    desc: "When oxidation, staining or old repairs go deeper than a compound can reach, we wet sand the gel coat first, then finish it with your polish and sealant package.",
    facts: [["Hull", `+$${BOAT_RATES.sanding.hull}`], ["Topside", `+$${BOAT_RATES.sanding.topside[0]}–$${BOAT_RATES.sanding.topside[1]} per foot`]],
  },
  "hull-paint": {
    kind: "addon", group: "prep",
    name: "Hull Painting & Bottom Paint", short: "Scuffed, taped & painted", img: TH + "white-yacht-dry-dock-detail-pembroke-ma.jpg",
    price: `Bottom paint ${perFt(BOAT_RATES.bottomPaint)}`,
    desc: "Bottom paint application after a light scuff and a taped waterline, so the line stays crisp and the paint bonds properly.",
    facts: [["Bottom paint", `$${BOAT_RATES.bottomPaint} per foot`]],
  },
  wrap: {
    kind: "addon", group: "wrap",
    name: "Boat Shrink Wrapping", short: "Off-season protection, fitted to your boat", img: TH + "boat-shrink-wrap-storage-yard-pembroke.jpg",
    price: `${perFt(BOAT_RATES.wrap)} · Mast up or tower ${perFt(BOAT_RATES.wrapTall)}`,
    desc: "A tight, waterproof seal that keeps snow, ice, moisture, debris and pests out from November through spring launch. Measured and fitted to your boat, not stretched from a template. Jet skis too.",
    facts: [["Price", `$${BOAT_RATES.wrap} per foot`], ["Mast up or tower", `$${BOAT_RATES.wrapTall} per foot`], ["Book", "October – early November"]],
    incl: ["Heat-sealed marine-grade film", "Built-in vents against mildew", "Reinforced strapping for wind and snow load", "Support poles and padding to protect canvas, rails and antennas", "Done at your marina, storage yard or driveway"],
  },
  "wrap-door": {
    kind: "addon", group: "wrap",
    name: "Zippered Access Door", short: "Get to your gear during storage", img: TH + "sailboat-wrapped-storage-detail-pembroke-marina.jpg",
    price: `$${BOAT_RATES.wrapDoor}`,
    facts: [["Price", `$${BOAT_RATES.wrapDoor}`]],
    desc: "An add-on to the shrink wrap: a zippered door so you can get to gear inside the boat during storage without cutting the wrap.",
  },
  "marine-ceramic": {
    name: "Marine Ceramic Coating", short: "Hydrophobic shine & UV protection", img: TH + "boat-bow-hull-teal-stripe-detail-pembroke.jpg",
    desc: "Long-term hydrophobic shine and UV protection for hull and topside gel coat. Marine ceramic typically holds its protection and gloss for one to two boating seasons, depending on use and storage.",
    facts: [["Lasts", "1 to 2 seasons"], ["For", "Hull & topside"]],
  },
  "marine-ppf": {
    name: "XPEL Marine Paint Protection Film", short: "Film for high-wear areas", img: TH + "tiara-boat-cabin-side-stripe-pembroke-marina.jpg",
    desc: "Marine-grade film for high-wear areas prone to abrasion and staining. It lasts significantly longer than coatings and can be replaced in sections if an area takes damage. Certified XPEL Marine installer.",
    facts: [["Film", "XPEL Marine"], ["Repairs", "Replaceable in sections"]],
  },
  "top-teak": {
    name: "Teak Cleaning & Varnishing", short: "Weathered teak brought back", img: TH + "boat-cabin-exterior-wood-trim-pembroke-waterfront.jpg",
    desc: "Cleaning and varnishing to bring weathered, grey teak back to a warm, protected finish.",
  },
  "int-detail": {
    name: "Boat Interior Detailing", short: "Cabins, hatches & compartments", img: TH + "boat-helm-interior-wood-wheel-pembroke-marina.jpg",
    desc: "Cabins, helm, seating, hatches and enclosed compartments cleaned and detailed.",
  },
  "int-isinglass": {
    name: "Isinglass Polishing", short: "Cloudy enclosures cleared", img: TH + "boat-cockpit-seating-windshield-open-pembroke-marina.jpg",
    desc: "Polishing that clears cloudy isinglass enclosures and windshields so you can see out again.",
  },
  "metal-restore": {
    name: "Metal Restoration", short: "Towers, rails & outriggers", img: TH + "boat-t-top-canopy-seating-pembroke-waterfront.jpg",
    desc: "Restoration for tuna towers, bow rails and outriggers that have started to oxidize.",
  },
  "metal-polish": {
    name: "Metal Polishing", short: "Stainless & aluminum hardware", img: TH + "center-console-boat-bow-pembroke-dock.jpg",
    desc: "Polish for stainless and aluminum hardware, rod holders and fittings.",
  },

  // ---------------- Motorcycle ----------------
  "moto-wash": {
    name: "Hand Wash & Decontamination", short: "Road film & brake dust, lifted safely", img: TH + "black-harley-cruiser-white-wall-autumn-pembroke.jpg",
    desc: "A careful hand wash and decontamination that removes road film, brake dust, salt air residue and bug splatter without scratching paint or chrome.",
  },
  "moto-correction": {
    name: "Paint Correction", short: "Light swirls & oxidation removed", img: TH + "blue-harley-davidson-fuel-tank-badge-pembroke-garage.jpg",
    desc: "Machine polishing on tanks, fenders and fairings to remove light swirls and oxidation and bring back depth and gloss.",
  },
  "moto-ceramic": {
    name: "XPEL Fusion Ceramic Coating", short: "Tank, fairings & chrome protected", img: TH + "blue-harley-davidson-tank-chrome-handlebar-pembroke.jpg",
    desc: "Ceramic protection for tanks, fairings and chrome that keeps the shine and makes the bike far easier to clean.",
    facts: [["Product", "XPEL Fusion"], ["Lasts", "1 to 2 riding seasons"]],
  },
  "moto-chrome": {
    name: "Chrome Polishing", short: "Pipes, bars & trim to a mirror finish", img: TH + "red-cruiser-motorcycle-polished-chrome-pembroke.jpg",
    desc: "Exhaust, handlebars, forks and trim polished to a mirror finish.",
  },
  "moto-wheels": {
    name: "Wheel & Spoke Polishing", short: "Brake dust out, rims to a shine", img: TH + "white-sport-motorcycle-front-wheel-brake-pembroke.jpg",
    desc: "Wheels, spokes and rims cleaned of brake dust and road grime, then polished to a mirror finish.",
  },
  "moto-leather": {
    name: "Leather & Vinyl Conditioning", short: "Seats cleaned & conditioned", img: TH + "black-harley-dyna-side-view-pembroke.jpg",
    desc: "Leather and vinyl seats cleaned and conditioned so they stay supple and resist cracking and fading.",
  },
  "moto-engine": {
    name: "Engine & Undercarriage Degreasing", short: "Where accessible, done safely", img: TH + "motorcycle-engine-chrome-detail-pembroke.jpg",
    desc: "Engine, cases and undercarriage degreased where accessible, so the motor looks as good as the paint.",
  },
  "moto-full": {
    name: "Complete Motorcycle Detail", short: "Every surface, 2 to 4 hours", img: TH + "blue-harley-davidson-engine-chrome-detail-pembroke-garage.jpg",
    desc: "Salt air off Duxbury Beach, Route 3 road grime and summer bug splatter settle into paint, chrome and leather in ways a garden hose can’t touch. Every surface gets the right tools and products for its material. Cruisers, sport bikes and touring models all welcome.",
    facts: [["Time", "2 to 4 hours"], ["Bikes", "Cruiser, sport, touring"], ["Where", "Pembroke shop"]],
    incl: ["Hand wash and decontamination to remove road film and brake dust", "Wheel, spoke and chrome polishing to a mirror finish", "Paint correction on light swirls and oxidation", "Leather and vinyl seat cleaning and conditioning", "Engine and undercarriage degreasing where accessible", "XPEL Fusion ceramic coating for tanks, fairings and chrome"],
  },
};

// ---------------- Boat detailing packages ----------------
// Hull and topside are each priced per foot. Hull: up to 30 ft / over 30 ft. Topside: one rate.
// The 3-Step adds a compound pass: +$15/ft on the hull, +$20/ft on the topside.
const BOAT_ITEMS = {
  hullCompound: { t: "Machine compound", zone: "hull", star: true, note: "Cuts through heavier oxidation and chalky gel coat before the polish" },
  hullPolish:   { t: "Machine polish", zone: "hull" },
  hullSeal:     { t: "Sealant", zone: "hull" },
  topCompound:  { t: "Machine compound", zone: "topside", star: true },
  topPolish:    { t: "Machine polish", zone: "topside" },
  topSeal:      { t: "Sealant", zone: "topside" },
};
const BOAT_SIZES = [
  { id: "upto30", name: "Up to 30 ft" },
  { id: "over30", name: "Over 30 ft" },
];
const BOAT_PACKAGES = [
  {
    id: "3step", name: "3-Step", full: "3-Step Polish & Sealant", tail: "Polish & Sealant", steps: 3,
    line: "Compound, polish and sealant, for heavier oxidation and chalky gel coat.",
    rates: { hull: { upto30: 40, over30: 45 }, topside: 65 },
    cols: [{ t: "Hull", keys: ["hullCompound", "hullPolish", "hullSeal"] }, { t: "Topside", keys: ["topCompound", "topPolish", "topSeal"] }],
  },
  {
    id: "2step", name: "2-Step", full: "2-Step Polish & Sealant", tail: "Polish & Sealant", steps: 2,
    line: "Machine polish and sealant, for gel coat with light oxidation.",
    rates: { hull: { upto30: 25, over30: 30 }, topside: 45 },
    cols: [{ t: "Hull", keys: ["hullPolish", "hullSeal"], off: ["hullCompound"] }, { t: "Topside", keys: ["topPolish", "topSeal"], off: ["topCompound"] }],
    upsell: { to: "3step", text: "Add a compound step for heavier oxidation" },
  },
];

// ---------------- Car packages from ../packages.js, in the same shape as the boat's ----------------
const isExt = (k) => ["paint", "wheels"].includes(CAR_ITEMS[k].zone);
const CAR_PKGS = CAR_PACKAGES.map((p) => ({
  ...p, tail: "Detail",
  cols: [
    { t: "Exterior", keys: p.exterior, off: (p.lacks || []).filter(isExt) },
    { t: "Interior", keys: p.interior, off: (p.lacks || []).filter((k) => !isExt(k)) },
  ],
}));

for (const s of SINGLES) SERVICES[s.id] = { ...s, kind: "single", img: s.img && CD + s.img };
for (const a of ADDONS) SERVICES[a.id] = { ...a, kind: "addon", price: ADDON_PRICE, img: a.img && CD + a.img };
for (const m of MORE) SERVICES[m.id] = { ...m, kind: "more", img: m.img && CD + m.img };
for (const p of [...CAR_PKGS, ...BOAT_PACKAGES]) {
  SERVICES["pkg-" + p.id] = { kind: "package", pkg: p.id, name: p.full, short: p.line, price: p.price, rates: p.rates };
}
function carZone(zone) {
  return [...SINGLES, ...ADDONS, ...MORE].filter((s) => s.zone === zone).map((s) => s.id);
}

// What each package does on one part: [{ pkg, items: [ITEMS…] }], best package first
function rowsFor(pk, zone) {
  return pk.packages
    .map((p) => ({ pkg: p, items: p.cols.flatMap((c) => c.keys).map((k) => pk.items[k]).filter((it) => it.zone === zone || (zone === "interior" && it.zone === "glass")) }))
    .filter((r) => r.items.length);
}

const sizeName = (pk, id) => pk.sizes.find((s) => s.id === id)?.name || "";

const CAR_PK = {
  kick: "Car detailing", title: "Choose your detail",
  blurb: "Prices are by vehicle size. Pick a package and any extras, then request a quote.",
  sizeLabel: "Vehicle size", sizes: CAR_SIZES,
  items: CAR_ITEMS, packages: CAR_PKGS,
  count: (p) => `${p.cols.reduce((n, c) => n + c.keys.length, 0)} services`,
  price: (p, size) => [["", money(p.price[size])]],
  zonePrice: (p, zone, size) => money(p.price[size]),
  footPrice: (p, size) => `${money(p.price[size])} (${sizeName(CAR_PK, size)})`,
  singles: { title: "Individual services", sub: "Just the inside or just the outside, priced by size.", ids: SINGLES.map((s) => s.id) },
  addons: { title: "Add-ons", sub: "Add them to any package, or book them on their own. Call or request a quote for pricing.", groups: ADDON_GROUPS, ids: ADDONS.map((a) => a.id) },
  more: MORE.map((m) => m.id),
  trust: "4.8 average Google rating · Certified XPEL installer",
};
CAR_PK.rowsFor = (zone) => rowsFor(CAR_PK, zone);

const BOAT_PK = {
  kick: "Boat detailing", title: "Choose your detail",
  blurb: "Priced per foot of boat length. Pick a package and any extras, then request a quote.",
  sizeLabel: "Boat length", sizes: BOAT_SIZES,
  items: BOAT_ITEMS, packages: BOAT_PACKAGES,
  count: (p) => `${p.steps} steps · hull & topside`,
  price: (p, size) => [["Hull", perFt(p.rates.hull[size])], ["Topside", perFt(p.rates.topside)]],
  zonePrice: (p, zone, size) => perFt(zone === "hull" ? p.rates.hull[size] : p.rates.topside),
  footPrice: () => "",
  note: `Boats with a second story: add $${BOAT_RATES.secondStory}/ft`,
  addons: { title: "Add-ons", sub: "Book them with a package, or on their own.", groups: { prep: "Gel coat & paint", wrap: "Off-season" }, ids: ["sanding", "hull-paint", "wrap", "wrap-door"] },
  more: ["marine-ceramic", "marine-ppf", "top-teak", "int-detail", "int-isinglass", "metal-restore", "metal-polish"],
  trust: "4.8 average Google rating · Certified XPEL Marine installer",
};
BOAT_PK.rowsFor = (zone) => rowsFor(BOAT_PK, zone);

export const VEHICLES = {
  car: {
    name: "Car", label: "Automotive", where: "Pembroke shop", page: "car.html",
    intro: "Three detail packages from $200, interior-only and exterior-only details, plus ceramic coating, XPEL paint protection film and interior add-ons, at our Pembroke shop.",
    tips: ["The buff wax in our Ultimate Detail is a light paint correction: it lifts fine swirls and brings back the gloss.", "Prices are by vehicle size: pick Car, Truck or SUV above the packages.", "Add-ons work with any package, or on their own.", "Many owners pair XPEL film on the front end with ceramic coating everywhere else."],
    pk: CAR_PK,
    zones: [
      { id: "paint", name: "Paint", blurb: "Wash, polish and protect the finish everyone sees first.", services: carZone("paint") },
      { id: "wheels", name: "Wheels & Tires", blurb: "Brake dust, road salt and grime, gone from faces, barrels and tires.", services: carZone("wheels") },
      { id: "glass", name: "Glass", blurb: "Clear glass inside and out, plus tint that cuts heat, glare and UV.", services: carZone("glass") },
      { id: "lights", name: "Headlights", blurb: "Yellowed, hazy lenses made clear and bright again.", services: carZone("lights") },
      { id: "interior", name: "Interior", blurb: "Seats, carpets and every surface you touch each time you drive.", services: carZone("interior") },
      { id: "full", name: "Packages", blurb: "Pick a package, then add any extras.", services: carZone("full") },
    ],
  },
  boat: {
    name: "Boat", label: "Marine", where: "Mobile: we come to you", page: "boat.html",
    intro: "Polish and sealant packages priced per foot, plus wet sanding, bottom paint, ceramic coatings, XPEL Marine film and custom shrink wrap, done dockside or at your storage yard.",
    tips: ["Book shrink wrapping in October or early November, before the first hard freeze.", "Heavier oxidation? The 3-Step adds a compound pass before the polish and sealant.", "XPEL Marine film can be replaced in sections if an area takes damage."],
    facts: [["Where", "Mobile: we come to you"], ["Detailing", "From $25 per foot"], ["Shrink wrap", "$25–$35 per foot"], ["Certified", "XPEL Marine installer"]],
    pk: BOAT_PK,
    zones: [
      { id: "hull", name: "Hull", blurb: "Sides and bottom of the boat, from the waterline down.", services: ["sanding", "hull-paint", "marine-ceramic", "marine-ppf"] },
      { id: "topside", name: "Topside & Deck", blurb: "Deck, gunwales and cockpit: everything above the waterline you walk on.", services: ["sanding", "top-teak", "marine-ceramic"] },
      { id: "console", name: "Console & Interior", blurb: "Helm, console, seating, cabins and enclosed compartments.", services: ["int-detail", "int-isinglass"] },
      { id: "metal", name: "Metal & T-Top", blurb: "Stainless and aluminum: rails, rod holders, towers and fittings.", services: ["metal-restore", "metal-polish"] },
      { id: "whole", name: "Shrink Wrap", blurb: "Off-season protection for the whole boat, November through spring launch.", services: ["wrap", "wrap-door"] },
      { id: "full", name: "Packages", blurb: "Pick a package, then add any extras.", services: [] },
    ],
  },
  moto: {
    name: "Motorcycle", label: "Motorcycle", where: "Pembroke shop", page: "motorcycle.html",
    intro: "Cruisers, sport bikes and touring models: paint, chrome, leather and engine, each with the right tools and products for its material.",
    tips: ["A full motorcycle detail takes 2 to 4 hours.", "Ceramic on the tank and chrome lasts 1 to 2 riding seasons."],
    zones: [
      { id: "paint", name: "Paint & Tank", blurb: "Tank, fenders and fairings: where swirls and oxidation show first.", services: ["moto-wash", "moto-correction", "moto-ceramic"] },
      { id: "chrome", name: "Chrome & Exhaust", blurb: "Pipes, bars, forks and trim polished to a mirror finish.", services: ["moto-chrome", "moto-ceramic"] },
      { id: "engine", name: "Engine", blurb: "Cases, cylinders and undercarriage, degreased where accessible.", services: ["moto-engine"] },
      { id: "seat", name: "Seat & Leather", blurb: "Leather and vinyl kept supple, clean and protected.", services: ["moto-leather"] },
      { id: "wheels", name: "Wheels", blurb: "Rims, spokes and hubs free of brake dust and road grime.", services: ["moto-wheels", "moto-wash"] },
      { id: "full", name: "Full Bike", blurb: "Every surface, start to finish, in 2 to 4 hours.", services: ["moto-full"] },
    ],
  },
};

// Build-sheet keys look like "car:paint-correction" so the same service id can be picked for different vehicles.
export function lookup(key) {
  const [veh, id] = key.split(":");
  const s = SERVICES[id];
  const v = VEHICLES[veh];
  return s && v ? { key, veh, id, vehicle: v, ...s } : null;
}
