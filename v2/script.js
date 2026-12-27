/* ---------- SETTINGS: paste your Google Apps Script Web App URL here ---------- */
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxTEn0NGaJcfruioNTvaCIJAuopIWq1Xosta3g9vYGg5GvgJMVzYcixCKr5CfYoNYlo/exec";
const WHATSAPP = "919043270243";

/* ---------- Catalog. SWAP MEDIA: assets/product-<img>.webp ---------- */
const sizes = list => list.split(",");
const PLATES = sizes('6″,7″,8″,9″,10″,11″,12″');
const PRODUCTS = [
  {name:"Silver Paper Plates", cat:"plates", img:"silver", opts:PLATES, note:"Bright silver finish for functions and catering."},
  {name:"Duplex Paper Plates", cat:"plates", img:"duplex", opts:PLATES, note:"Sturdy everyday plate for meals and tiffin."},
  {name:"Fruity Paper Plates", cat:"plates", img:"fruity", opts:PLATES, note:"Printed fruit designs for parties."},
  {name:"Areca Palm Plates", cat:"plates", img:"areca", opts:PLATES, note:"Natural palm leaf. Plastic-free."},
  {name:"Bio Paper Cups", cat:"cups", img:"cups", opts:sizes("90 ml,110 ml,210 ml,250 ml"), note:"For tea, coffee and juice counters."},
  {name:"Food Container Boxes", cat:"containers", img:"containers", opts:sizes("100 ml,300 ml,500 ml,750 ml"), note:"Black or milk white, with lid."},
  {name:"Tissue Napkins", cat:"napkins", img:"napkins", opts:sizes("Soft,Hard,Super Soft"), note:"Plain or custom printed."},
  {name:"Non-Woven Bags", cat:"bags", img:"bags", opts:sizes("Plain,Custom printed"), note:"Carry bags for shops and events."}
];

const $ = s => document.querySelector(s);
const form = $("#form"), grid = $("#grid"), checks = $("#checks"), story = $(".story");
let storyTrigger = null, filterTl = null;
const reveals = new Map(); // card -> its first-time scroll reveal
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const scrollStyle = () => reduceMotion.matches ? "auto" : "smooth";

PRODUCTS.forEach((p, i) => {
  grid.insertAdjacentHTML("beforeend", `
    <article class="card" data-cat="${p.cat}">
      <img src="assets/product-${p.img}.webp" alt="${p.name}" loading="lazy" width="700" height="523">
      <h3>${p.name}</h3><p class="note">${p.note}</p>
      <div class="row">
        <select aria-label="${p.name} option"><option value="">Any</option>${p.opts.map(o => `<option>${o}</option>`).join("")}</select>
        <button type="button" data-i="${i}">Request Bulk Rate</button>
      </div>
    </article>`);
  checks.insertAdjacentHTML("beforeend",
    `<label><input type="checkbox" name="products" value="${p.name}"><span>${p.name}</span></label>`);
});

/* Card button: tick the product (with chosen size) and go to the form */
grid.addEventListener("click", e => {
  const btn = e.target.closest("button[data-i]");
  if (!btn) return;
  const p = PRODUCTS[btn.dataset.i];
  const size = btn.previousElementSibling.value;
  const box = checks.querySelectorAll("input")[btn.dataset.i];
  box.checked = true;
  box.value = size ? `${p.name} (${size})` : p.name;
  box.nextElementSibling.textContent = box.value;
  form.hidden = false; $("#done").hidden = true;
  $("#quote").scrollIntoView({behavior:scrollStyle()});
});

/* Filter tabs: old cards lift out, new ones rise in */
$(".tabs").addEventListener("click", e => {
  const tab = e.target.closest("button");
  if (!tab) return;
  document.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-pressed", b === tab));
  const cards = [...grid.children];
  const apply = () => cards.forEach(c => c.hidden = tab.dataset.filter !== "all" && c.dataset.cat !== tab.dataset.filter);
  const refresh = () => window.ScrollTrigger && ScrollTrigger.refresh();
  if (filterTl) filterTl.kill();
  if (!window.gsap || reduceMotion.matches) {
    apply();
    if (window.gsap) gsap.set(cards, {clearProps:"transform,opacity"});
    refresh();
    return;
  }
  filterTl = gsap.timeline()
    .to(cards.filter(c => !c.hidden), {y:-16, scale:.95, opacity:0, duration:.18, stagger:.025, ease:"power2.in", overwrite:true})
    .add(() => {
      apply();
      const shown = cards.filter(c => !c.hidden);
      shown.forEach(c => reveals.get(c)?.progress(1));
      refresh();
      gsap.fromTo(shown, {y:32, scale:.94, opacity:0},
        {y:0, scale:1, opacity:1, duration:.35, stagger:.06, ease:"power3.out", overwrite:true, clearProps:"transform,opacity"});
    });
});

/* Inquiry form -> Google Sheet (same field names as the current site) */
form.addEventListener("input", e => e.target.classList.remove("bad"));
form.addEventListener("submit", async e => {
  e.preventDefault();
  const error = $("#error"), send = form.querySelector(".send");
  const bad = [...form.querySelectorAll("[required]")].filter(el => {
    const v = el.value.trim();
    const wrong = el.type === "tel" ? v.replace(/\D/g, "").length < 10 : !v;
    el.classList.toggle("bad", wrong);
    return wrong;
  });
  if (bad.length) {
    error.textContent = "Fill in the highlighted fields. The phone number needs at least 10 digits.";
    bad[0].focus();
    return;
  }
  const data = new FormData(form);
  const body = {};
  ["name","business","phone","city","printing","message"].forEach(k => body[k] = data.get(k).trim());
  body.products = data.getAll("products").join(", ");

  error.textContent = "";
  send.disabled = true; send.textContent = "Sending…";
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
  try {
    // no-cors: the browser can't read the reply, so only network failures are caught
    await fetch(`${APPS_SCRIPT_URL}?${new URLSearchParams(body)}`, {mode:"no-cors", signal:stop.signal});
    $("#doneWa").href = `https://wa.me/${WHATSAPP}?text=` + encodeURIComponent(
      `Hi Aivora, I'm ${body.name} from ${body.business}, ${body.city}. I need a bulk rate for: ${body.products || "your products"}. ${body.message}`);
    form.reset();
    checks.querySelectorAll("input").forEach((box, i) => { box.value = PRODUCTS[i].name; box.nextElementSibling.textContent = box.value; });
    form.hidden = true; $("#done").hidden = false; $("#done").focus();
  } catch {
    error.textContent = "Couldn't send. Check your internet and try again, or use WhatsApp below.";
  } finally {
    clearTimeout(timer);
    send.disabled = false; send.textContent = "Send inquiry";
  }
});
$("#again").addEventListener("click", () => { $("#done").hidden = true; form.hidden = false; });

/* ================= SCROLLTRIGGER: pinned hero -> wipe -> 3 stages ================= */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ignoreMobileResize:true});
  const mm = gsap.matchMedia();
  // Off for reduced motion and very short (landscape) screens
  mm.add("(prefers-reduced-motion: no-preference) and (min-height: 560px)", () => {
    document.documentElement.classList.add("motion");
    const stages = gsap.utils.toArray(".stage"), bars = gsap.utils.toArray(".progress i");
    gsap.set(stages.slice(1), {autoAlpha:0});

    /* ST MARKER 1: main pin. Add markers:true below to debug. */
    const tl = gsap.timeline({
      defaults:{ease:"none"},
      scrollTrigger:{trigger:story, start:"top top", end:() => "+=" + story.offsetHeight * 4.2, pin:true, pinSpacing:true, scrub:1, anticipatePin:1, invalidateOnRefresh:true}
    });
    /* ST MARKER 2: hero plate grows and lifts while the forest-green wipe opens */
    tl.to(".plate", {scale:1.1, yPercent:-6, duration:1})
      .to(".hero h1 span:first-child", {xPercent:-60, opacity:0, duration:.8}, 0)
      .to(".hero h1 span:last-child", {xPercent:60, opacity:0, duration:.8}, 0)
      .to(".micro", {opacity:0, duration:.4}, 0)
      .fromTo(".process", {clipPath:"circle(0% at 50% 58%)"}, {clipPath:"circle(130% at 50% 58%)", duration:1}, .5)
    /* ST MARKER 3: stage 1 harvest */
      .add("stage1")
      .to(bars[0], {"--p":1, duration:1})
      .fromTo(stages[0].querySelector("img"), {scale:1.35}, {scale:1, duration:1}, "<")
      .fromTo(stages[0].querySelector("h2"), {x:-18, opacity:0}, {x:0, opacity:1, duration:.4}, "<")
    /* ST MARKER 4: stage 2 pressing (image presses down into view) */
      .to(stages[0], {autoAlpha:0, yPercent:-8, duration:.3})
      .to(stages[0].querySelector("figure"), {clipPath:"inset(0% 0% 100% 0%)", duration:.3}, "<")
      .fromTo(stages[1], {autoAlpha:0}, {autoAlpha:1, duration:.3})
      .fromTo(stages[1].querySelector("figure"), {clipPath:"inset(0% 0% 100% 0%)"}, {clipPath:"inset(0% 0% 0% 0%)", duration:.6}, "<")
      .fromTo(stages[1].querySelector("h2"), {scaleY:1.8, transformOrigin:"bottom"}, {scaleY:1, duration:.6}, "<")
      .to(bars[1], {"--p":1, duration:1}, "<")
    /* ST MARKER 5: stage 3 pack & dispatch drop */
      .to(stages[1], {autoAlpha:0, yPercent:-8, duration:.3})
      .fromTo(stages[2], {autoAlpha:0}, {autoAlpha:1, duration:.2})
      .fromTo(stages[2].querySelector("figure"), {yPercent:-130, rotation:-7}, {yPercent:0, rotation:0, duration:.7, ease:"bounce.out"}, "<")
      .to(bars[2], {"--p":1, duration:1}, "<")
      .to({}, {duration:.3});
    storyTrigger = tl.scrollTrigger;

    return () => { document.documentElement.classList.remove("motion"); storyTrigger = null; };
  });

  /* ST MARKERS 6-9: each section below the story has its own scroll effect */
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const scrub = (trigger, start = "top bottom", end = "bottom top") => ({trigger, start, end, scrub:0.5});
    const once = (trigger, start = "top 88%") => ({trigger, start, once:true});

    /* ST MARKER 6: ribbon rows cross each other */
    gsap.fromTo(".ribbon p:first-child", {xPercent:0}, {xPercent:-35, ease:"none", scrollTrigger:scrub(".ribbon")});
    gsap.fromTo(".ribbon p+p", {xPercent:-40}, {xPercent:-5, ease:"none", scrollTrigger:scrub(".ribbon")});

    /* ST MARKER 7: products open like round plates, sliding in from alternate sides */
    gsap.from(".catalog h2, .catalog .lead", {y:60, opacity:0, stagger:.12, duration:.7, ease:"power3.out", scrollTrigger:once(".catalog h2")});
    gsap.from(".tabs button", {x:80, opacity:0, stagger:.06, duration:.5, ease:"back.out(1.6)", scrollTrigger:once(".tabs", "top 92%")});
    gsap.utils.toArray(".card").forEach((card, i) => {
      const img = card.querySelector("img");
      const reveal = gsap.timeline({scrollTrigger:once(card, "top 82%")});
      reveals.set(card, reveal);
      reveal
        .fromTo(img, {clipPath:"circle(12% at 50% 50%)", scale:1.25, rotation:i % 2 ? 6 : -6},
                     {clipPath:"circle(80% at 50% 50%)", scale:1, rotation:0, duration:1, ease:"power3.out", clearProps:"clipPath,transform"})
        .from(card.querySelectorAll("h3, .note, .row"), {x:i % 2 ? 50 : -50, opacity:0, stagger:.1, duration:.5}, .25);
    });

    /* ST MARKER 8: green inquiry band grows out of a card shape */
    gsap.fromTo(".quote", {clipPath:"inset(0% 3.5% 0% 3.5% round 40px)"},
      {clipPath:"inset(0% 0% 0% 0% round 0px)", ease:"none", scrollTrigger:scrub(".quote", "top bottom", "top 20%")});
    gsap.from(".quote h2, .quote .lead", {x:-70, opacity:0, stagger:.12, duration:.7, ease:"power3.out", scrollTrigger:once(".quote h2")});
    gsap.utils.toArray("#form > *:not(.error)").forEach(el =>
      gsap.from(el, {y:40, opacity:0, duration:.5, ease:"power2.out", scrollTrigger:once(el, "top 94%")}));

    /* ST MARKER 9: contact buttons pop in */
    gsap.from(".direct a", {scale:.6, opacity:0, stagger:.12, duration:.5, ease:"back.out(2)", scrollTrigger:once(".direct", "top 96%")});
  });
  /* Re-measure once webfonts and images are in (grouped so it runs once per burst) */
  let timer;
  const remeasure = () => { clearTimeout(timer); timer = setTimeout(() => ScrollTrigger.refresh(), 200); };
  if (document.fonts) document.fonts.ready.then(remeasure);
  document.querySelectorAll("img").forEach(img => img.complete || img.addEventListener("load", remeasure, {once:true}));
  window.addEventListener("load", remeasure);
}

/* "Our Process" link lands on stage 1 inside the pinned story */
document.querySelector('.nav a[href="#process"]').addEventListener("click", e => {
  if (!storyTrigger) return;
  e.preventDefault();
  const tl = storyTrigger.animation;
  window.scrollTo({top: storyTrigger.start + (storyTrigger.end - storyTrigger.start) * ((tl.labels.stage1 + .6) / tl.duration()), behavior:scrollStyle()});
});
document.querySelectorAll('.nav a:not([href="#process"]), .brand').forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  const t = a.getAttribute("href");
  if (t === "#top") window.scrollTo({top:0, behavior:scrollStyle()});
  else $(t).scrollIntoView({behavior:scrollStyle()});
}));
