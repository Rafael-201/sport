/* Sport — le carnet de séances.
   La scène (data/scene.json) : trois séances, chacune avec ses muscles éclairés, un contour cliquable et un point
   d'arrivée pour la ligne. Le carnet (les séances notées) est gardé dans ce navigateur (localStorage). */
{
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromYmd = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
const longDate = (s) => fromYmd(s).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
const shortDate = (s) => fromYmd(s).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(max-width: 760px), (max-aspect-ratio: 1/1)");
const KEY = "sport-carnet";
const W = 1672, H = 941;

const EXTRA = [{ id: "course", titre: "Course", nom: "Course à pied", couleur: "#ffb547" }, { id: "autre", titre: "Autre", nom: "Autre séance", couleur: "#9aa0a6" }];
const S = { data: null, open: "", carnet: load(), cal: { open: false, mois: new Date(new Date().getFullYear(), new Date().getMonth(), 1), sel: ymd(new Date()) } };
const stage = $("#stage");

function load() { try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v.filter((e) => e && e.date && e.seance) : []; } catch (e) { return []; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S.carnet)); return true; } catch (e) { return false; } }
const types = () => [...(S.data ? S.data.seances : []), ...EXTRA];
const typeOf = (id) => types().find((t) => t.id === id) || EXTRA[1];
const seance = (id) => (S.data ? S.data.seances.find((s) => s.id === id) : null);
const entriesOf = (id) => S.carnet.filter((e) => e.seance === id).sort((a, b) => b.date.localeCompare(a.date) || b.t - a.t);
const entriesOn = (d) => S.carnet.filter((e) => e.date === d).sort((a, b) => a.t - b.t);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- la scène ---------- */
function buildZones() {
  const svg = $("#zones");
  svg.innerHTML = S.data.seances.map((s) => `<path d="${esc(s.zone)}" data-s="${esc(s.id)}" role="button" tabindex="0" aria-label="Séance ${esc(s.nom)}"></path>`).join("");
}
function setOpen(id) {
  if (id && !seance(id)) id = "";
  S.open = id;
  stage.dataset.open = id;
  stage.dataset.hover = "";
  renderSeances();
  drawLine(true);
}
function go(id) {
  if (id) { if (location.hash !== "#" + id) location.hash = id; else setOpen(id); }
  else { history.pushState(null, "", location.pathname + location.search); setOpen(""); }
}

/* La ligne : du bord droit de l'onglet ouvert jusqu'au muscle principal. Pour le dos, elle est tracée
   sous le calque « devant » : elle passe derrière le mannequin de face. */
function drawLine(animate) {
  const back = $("#ligne-arriere"), front = $("#ligne-avant");
  back.innerHTML = ""; front.innerHTML = "";
  const s = seance(S.open), head = document.querySelector(".panneau .head");
  if (!s || !head || narrow.matches) return;
  const sr = stage.getBoundingClientRect(), hr = head.getBoundingClientRect();
  const x1 = ((hr.right - sr.left) / sr.width) * W, y1 = ((hr.top + hr.height / 2 - sr.top) / sr.height) * H;
  const [ax, ay] = s.ancre;
  const dx = ax - x1;
  const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx * 0.42).toFixed(1)} ${y1.toFixed(1)}, ${(ax - dx * 0.38).toFixed(1)} ${ay}, ${ax} ${ay}`;
  const svg = s.derriere ? back : front;
  svg.style.setProperty("--c", s.couleur);
  svg.innerHTML = `<path class="trait halo" d="${d}"/><path class="trait" d="${d}"/><circle class="anneau" cx="${ax}" cy="${ay}" r="8"/><circle class="point" cx="${ax}" cy="${ay}" r="4.5"/>`;
  if (animate && !reduced.matches) {
    svg.querySelectorAll(".trait").forEach((p) => { const L = p.getTotalLength(); p.style.setProperty("--len", L.toFixed(0)); p.classList.add("trace"); });
  }
}

/* ---------- les séances ---------- */
function lastLine(id) {
  const e = entriesOf(id)[0];
  return e ? `Dernière : <b>${esc(shortDate(e.date))}</b> · ${entriesOf(id).length} notée${entriesOf(id).length > 1 ? "s" : ""}` : "Aucune séance notée";
}
function entreeHtml(e, showType) {
  const t = typeOf(e.seance);
  return `<div class="entree" style="--c:${esc(t.couleur)}"><div class="d">${showType ? `<span>${esc(t.nom)}</span> · ` : ""}<span>${esc(longDate(e.date))}</span><span class="grow"></span><button class="suppr" data-act="suppr" data-id="${esc(e.id)}">Supprimer</button></div><p>${esc(e.texte)}</p></div>`;
}
function renderSeances() {
  const box = $("#seances");
  const s = seance(S.open);
  box.classList.toggle("ouvert", !!s);
  if (!s) {
    box.innerHTML = S.data.seances.map((x) => `<button class="tab" data-act="open" data-s="${esc(x.id)}" style="--c:${esc(x.couleur)}">
      <span class="t"><span class="dot"></span><h2>${esc(x.titre)}</h2></span>
      <span class="m">${esc(x.muscles.join(" · "))}</span>
      <span class="last">${lastLine(x.id)}</span></button>`).join("");
    return;
  }
  const list = entriesOf(s.id);
  box.innerHTML = `<article class="panneau" style="--c:${esc(s.couleur)}" aria-label="Séance ${esc(s.nom)}">
    <div class="head"><span class="dot"></span><h2>${esc(s.nom)}</h2><span class="grow"></span><button class="close" data-act="close" aria-label="Fermer la séance">×</button></div>
    <div class="muscles">${s.muscles.map((m) => `<span>${esc(m)}</span>`).join("")}</div>
    <div class="corps">
      <form class="note" data-s="${esc(s.id)}">
        <div class="row"><div><label for="f-date">Date</label><br><input type="date" id="f-date" name="date" value="${ymd(new Date())}" required></div></div>
        <label for="f-texte">Résumé de la séance</label>
        <textarea id="f-texte" name="texte" placeholder="Exercices, séries, charges, ressenti…" required></textarea>
        <div class="row"><button class="btn" type="submit">Enregistrer</button><p class="msg" aria-live="polite"></p></div>
      </form>
      <div class="histo"><h3>Séances notées</h3>${list.length ? list.map((e) => entreeHtml(e, false)).join("") : `<p class="vide">Aucune séance notée pour l'instant.</p>`}</div>
    </div></article>`;
}

/* ---------- le calendrier ---------- */
const WK = ["L", "M", "M", "J", "V", "S", "D"];
function monthDays(m) {
  const first = new Date(m.getFullYear(), m.getMonth(), 1), off = (first.getDay() + 6) % 7;
  const start = new Date(first); start.setDate(1 - off);
  return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
}
function dayColor(d) { const es = entriesOn(d); if (!es.length) return ""; const ts = [...new Set(es.map((e) => e.seance))]; return ts.length > 1 ? "#ffffff" : typeOf(ts[0]).couleur; }
function renderCal() {
  const box = $("#cal"), now = new Date(), m = new Date(now.getFullYear(), now.getMonth(), 1), today = ymd(now);
  const days = monthDays(m).filter((d, i) => i < 35 || d.getMonth() === m.getMonth());
  const nMonth = S.carnet.filter((e) => e.date.startsWith(`${m.getFullYear()}-${pad(m.getMonth() + 1)}`)).length;
  let html = `<button class="mini" data-act="calopen" aria-label="Ouvrir le calendrier des séances">
    <span class="mh"><span>${esc(m.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }))}</span><small>${nMonth} séance${nMonth > 1 ? "s" : ""}</small></span>
    <span class="grille">${WK.map((w) => `<span class="wk">${w}</span>`).join("")}${days.map((d) => {
      const k = ymd(d), c = dayColor(k), inM = d.getMonth() === m.getMonth();
      return `<span class="${c ? "on" : ""} ${k === today ? "now" : ""}" style="${c ? `--c:${c}` : ""}${inM ? "" : ";visibility:hidden"}">${d.getDate()}</span>`;
    }).join("")}</span></button>`;
  if (S.cal.open) {
    const M = S.cal.mois, sel = S.cal.sel;
    const big = monthDays(M);
    const es = entriesOn(sel);
    html += `<div class="voile-cal" data-act="calbg"><div class="grand" role="dialog" aria-modal="true" aria-label="Calendrier des séances">
      <div class="gh"><button class="nav" data-act="mois" data-d="-1" aria-label="Mois précédent">‹</button><h2>${esc(M.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }))}</h2><button class="nav" data-act="mois" data-d="1" aria-label="Mois suivant">›</button><button class="close" data-act="calclose" aria-label="Fermer le calendrier">×</button></div>
      <div class="legende">${types().map((t) => `<span style="--c:${esc(t.couleur)}"><i></i>${esc(t.nom)}</span>`).join("")}</div>
      <div class="grille">${WK.map((w) => `<span class="wk">${w}</span>`).join("")}${big.map((d) => {
        const k = ymd(d), list = entriesOn(k);
        return `<button class="jour ${d.getMonth() !== M.getMonth() ? "hors" : ""} ${k === today ? "now" : ""} ${k === sel ? "sel" : ""}" data-act="jour" data-d="${k}" aria-label="${esc(longDate(k))}${list.length ? `, ${list.length} séance${list.length > 1 ? "s" : ""}` : ""}"><span class="n">${d.getDate()}</span>${list.map((e) => `<span class="tg" style="--c:${esc(typeOf(e.seance).couleur)}">${esc(typeOf(e.seance).titre)}</span>`).join("")}</button>`;
      }).join("")}</div>
      <div class="detail"><h3>${esc(longDate(sel))}</h3>
        ${es.length ? es.map((e) => entreeHtml(e, true)).join("") : `<p class="vide">Aucune séance ce jour-là.</p>`}
        <form class="note" data-cal="1" style="--c:#ffffff">
          <div class="row"><div><label for="c-type">Séance</label><br><select id="c-type" name="seance">${types().map((t) => `<option value="${esc(t.id)}">${esc(t.nom)}</option>`).join("")}</select></div></div>
          <label for="c-texte">Résumé</label><textarea id="c-texte" name="texte" placeholder="Ce que tu as fait ce jour-là…" required></textarea>
          <div class="row"><button class="btn" type="submit">Inscrire le ${esc(shortDate(sel))}</button><p class="msg" aria-live="polite"></p></div>
        </form>
      </div>
      <div class="outils"><span>Les séances sont gardées dans ce navigateur.</span><button class="btn ghost" data-act="export">Exporter</button><label class="btn ghost" style="display:inline-flex;align-items:center">Importer<input type="file" accept="application/json,.json" id="import" class="sr"></label></div>
    </div></div>`;
  }
  box.innerHTML = html;
  if (S.cal.open) { const g = box.querySelector(".grand"); if (g && !g.contains(document.activeElement)) g.querySelector(".close").focus({ preventScroll: true }); }
}

/* ---------- actions ---------- */
function addEntry(date, seanceId, texte) {
  S.carnet.push({ id: uid(), date, seance: seanceId, texte: texte.trim(), t: Date.now() });
  return save();
}
document.addEventListener("submit", (e) => {
  const f = e.target; if (!f.matches("form.note")) return; e.preventDefault();
  const texte = f.texte.value.trim(), msg = f.querySelector(".msg");
  if (!texte) { msg.textContent = "Écris d'abord le résumé."; f.texte.focus(); return; }
  if (f.dataset.cal) {
    const ok = addEntry(S.cal.sel, f.seance.value, texte);
    renderCal(); renderSeances();
    const m2 = $("#cal .detail .msg"); if (m2) m2.textContent = ok ? "Séance inscrite." : "Impossible d'enregistrer dans ce navigateur.";
  } else {
    const date = f.date.value || ymd(new Date());
    const ok = addEntry(date, f.dataset.s, texte);
    renderSeances(); renderCal(); drawLine(false);
    const m2 = $(".panneau .msg"); if (m2) m2.textContent = ok ? `Séance du ${shortDate(date)} enregistrée.` : "Impossible d'enregistrer dans ce navigateur.";
  }
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act;
  if (a === "calbg" && e.target !== b) return;
  if (a === "open") go(b.dataset.s);
  else if (a === "close") go("");
  else if (a === "suppr") {
    const ent = S.carnet.find((x) => x.id === b.dataset.id);
    if (!ent) return;
    if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Confirmer la suppression"; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ""; b.textContent = "Supprimer"; } }, 4000); return; }
    S.carnet = S.carnet.filter((x) => x.id !== ent.id); save(); renderSeances(); renderCal(); drawLine(false);
  }
  else if (a === "calopen") { S.cal.open = true; S.cal.mois = new Date(new Date().getFullYear(), new Date().getMonth(), 1); S.cal.sel = ymd(new Date()); renderCal(); }
  else if (a === "calclose" || a === "calbg") { S.cal.open = false; renderCal(); $("#cal .mini").focus({ preventScroll: true }); }
  else if (a === "mois") { const m = S.cal.mois; S.cal.mois = new Date(m.getFullYear(), m.getMonth() + Number(b.dataset.d), 1); renderCal(); }
  else if (a === "jour") { S.cal.sel = b.dataset.d; const d = fromYmd(b.dataset.d); if (d.getMonth() !== S.cal.mois.getMonth()) S.cal.mois = new Date(d.getFullYear(), d.getMonth(), 1); renderCal(); }
  else if (a === "export") {
    const blob = new Blob([JSON.stringify({ app: "sport", version: 1, exporte: new Date().toISOString(), seances: S.carnet }, null, 1)], { type: "application/json" });
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url; link.download = `carnet-sport-${ymd(new Date())}.json`; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
});
document.addEventListener("change", async (e) => {
  if (e.target.id !== "import") return;
  const file = e.target.files && e.target.files[0]; if (!file) return;
  try {
    const d = JSON.parse(await file.text()), list = Array.isArray(d) ? d : d.seances;
    const ids = new Set(S.carnet.map((x) => x.id)); let n = 0;
    (Array.isArray(list) ? list : []).forEach((x) => {
      if (x && typeof x.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && typeof x.seance === "string" && typeof x.texte === "string" && !ids.has(x.id)) {
        S.carnet.push({ id: String(x.id || uid()), date: x.date, seance: x.seance, texte: x.texte, t: Number(x.t) || Date.now() }); n++;
      }
    });
    save(); renderSeances(); renderCal();
    const m = $("#cal .detail .msg"); if (m) m.textContent = `${n} séance${n > 1 ? "s" : ""} importée${n > 1 ? "s" : ""}.`;
  } catch (err) { const m = $("#cal .detail .msg"); if (m) m.textContent = "Ce fichier n'a pas pu être lu."; }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (S.cal.open) { S.cal.open = false; renderCal(); } else if (S.open) go(""); }
  if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("#zones path")) { e.preventDefault(); go(e.target.dataset.s); }
});
const zones = $("#zones");
zones.addEventListener("click", (e) => { const p = e.target.closest("path[data-s]"); if (p) go(p.dataset.s); });
zones.addEventListener("pointerover", (e) => { const p = e.target.closest("path[data-s]"); if (p && !S.open) stage.dataset.hover = p.dataset.s; });
zones.addEventListener("pointerout", (e) => { if (e.target.closest("path[data-s]")) stage.dataset.hover = ""; });
$("#seances").addEventListener("pointerover", (e) => { const t = e.target.closest(".tab"); if (t && !S.open) stage.dataset.hover = t.dataset.s; });
$("#seances").addEventListener("pointerout", (e) => { if (e.target.closest(".tab")) stage.dataset.hover = ""; });
addEventListener("hashchange", () => setOpen(location.hash.slice(1)));
addEventListener("popstate", () => setOpen(location.hash.slice(1)));
let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => drawLine(false), 80); });
addEventListener("storage", (e) => { if (e.key === KEY) { S.carnet = load(); renderSeances(); renderCal(); drawLine(false); } });

/* ---------- arrivée et retour : comme les autres sites, en passant par le noir ---------- */
const veil = $("#veil");
setTimeout(() => document.documentElement.classList.remove("js-arrive"), 1600);
$("#back").addEventListener("click", (ev) => {
  if (reduced.matches || ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); const href = ev.currentTarget.href;
  document.documentElement.classList.remove("js-arrive");
  const an = veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: "ease-in", fill: "forwards" });
  an.finished.then(() => { location.href = href; }, () => { location.href = href; });
});
addEventListener("pageshow", (ev) => { if (ev.persisted) veil.getAnimations().forEach((x) => x.cancel()); });

/* ---------- petit écran : les séances et le calendrier passent sous l'image ---------- */
function place() {
  const sec = $("#seances"), cal = $("#cal"), scene = document.querySelector(".scene");
  if (narrow.matches) { if (sec.parentElement !== scene) stage.after(sec); if (cal.previousElementSibling !== sec) sec.after(cal); }
  else if (sec.parentElement !== stage) { stage.insertBefore(sec, $("#indice")); scene.append(cal); }
  drawLine(false);
}
narrow.addEventListener("change", place);
place();

/* ---------- démarrage ---------- */
fetch("data/scene.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
  S.data = d; buildZones(); renderCal();
  setOpen(location.hash.slice(1));
  // la ligne se trace après l'entrée de la page
  if (S.open) setTimeout(() => drawLine(true), 450);
}).catch(() => { $("#seances").innerHTML = `<p class="vide">La scène n'a pas pu se charger. Recharge la page.</p>`; });
}
