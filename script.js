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
let storyTrigger = null;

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
  $("#quote").scrollIntoView({behavior:"smooth"});
});

/* Filter tabs */
$(".tabs").addEventListener("click", e => {
  const tab = e.target.closest("button");
  if (!tab) return;
  document.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-pressed", b === tab));
  document.querySelectorAll(".card").forEach(c => c.hidden = tab.dataset.filter !== "all" && c.dataset.cat !== tab.dataset.filter);
  if (window.ScrollTrigger) ScrollTrigger.refresh();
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
      scrollTrigger:{trigger:story, start:"top top", end:"+=420%", pin:true, scrub:0.6, anticipatePin:1, invalidateOnRefresh:true}
    });
    /* ST MARKER 2: hero plate spins up, then the round forest-green wipe */
    tl.to(".plate", {rotation:100, scale:1.18, duration:1})
      .to(".hero h1", {yPercent:-30, opacity:0, duration:.8}, 0)
      .to(".micro", {opacity:0, duration:.4}, 0)
      .fromTo(".process", {clipPath:"circle(0% at 50% 58%)"}, {clipPath:"circle(130% at 50% 58%)", duration:1}, .5)
    /* ST MARKER 3: stage 1 harvest */
      .add("stage1")
      .to(bars[0], {"--p":1, duration:1})
    /* ST MARKER 4: stage 2 pressing (image presses down into view) */
      .to(stages[0], {autoAlpha:0, yPercent:-8, duration:.3})
      .fromTo(stages[1], {autoAlpha:0}, {autoAlpha:1, duration:.3})
      .fromTo(stages[1].querySelector("figure"), {clipPath:"inset(0% 0% 100% 0%)"}, {clipPath:"inset(0% 0% 0% 0%)", duration:.6}, "<")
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

  /* ST MARKER 6: product images drop in (runs only with motion on) */
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.utils.toArray(".card img").forEach(img =>
      gsap.from(img, {yPercent:-12, scale:.94, duration:.6, ease:"back.out(1.6)", scrollTrigger:{trigger:img.parentElement, start:"top 90%", once:true}}));
  });
  window.addEventListener("load", () => ScrollTrigger.refresh());
}

/* "Our Process" link lands on stage 1 inside the pinned story */
document.querySelector('.nav a[href="#process"]').addEventListener("click", e => {
  if (!storyTrigger) return;
  e.preventDefault();
  const tl = storyTrigger.animation;
  window.scrollTo({top: storyTrigger.start + (storyTrigger.end - storyTrigger.start) * ((tl.labels.stage1 + .3) / tl.duration()), behavior:"smooth"});
});
document.querySelectorAll('.nav a:not([href="#process"]), .brand').forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  const t = a.getAttribute("href");
  if (t === "#top") window.scrollTo({top:0, behavior:"smooth"});
  else $(t).scrollIntoView({behavior:"smooth"});
}));
