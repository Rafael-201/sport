/* Sport — le carnet de séances.
   La scène (data/scene.json) : trois séances, chacune avec ses muscles éclairés, un contour cliquable et un point
   d'arrivée pour la ligne. Le carnet (les séances notées) est gardé dans ce navigateur (localStorage). */
{
document.documentElement.classList.add("js-arrive");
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
const vivants = () => S.carnet.filter((e) => !e.supprime);
const entriesOf = (id) => vivants().filter((e) => e.seance === id).sort((a, b) => b.date.localeCompare(a.date) || b.t - a.t);
const entriesOn = (d) => vivants().filter((e) => e.date === d).sort((a, b) => a.t - b.t);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- la scène ---------- */
function buildZones() {
  const svg = $("#zones");
  svg.innerHTML = S.data.seances.map((s) => `<path d="${esc(s.zone)}" data-s="${esc(s.id)}" role="button" tabindex="0" aria-label="Séance ${esc(s.nom)}"></path>`).join("");
}
let lineT;
function renderRaccourcis() {
  $("#raccourcis").innerHTML = S.data.seances.map((x) => `<button data-act="go" data-s="${esc(x.id)}" style="--c:${esc(x.couleur)}" aria-pressed="${S.open === x.id}">${esc(x.titre)}</button>`).join("");
}
function setOpen(id) {
  if (id && !seance(id)) id = "";
  const changed = id !== S.open;
  S.open = id;
  stage.dataset.open = id;
  stage.dataset.hover = "";
  renderSeances();
  renderRaccourcis();
  if (changed && id && narrow.matches) setTimeout(() => $("#seances").scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" }), 60);
  if (changed && id && !reduced.matches) {
    // la séance glisse en place, puis la ligne se trace depuis sa position finale
    const b = $("#seances"); b.classList.add("entre"); setTimeout(() => b.classList.remove("entre"), 600);
    $("#ligne-arriere").innerHTML = ""; $("#ligne-avant").innerHTML = "";
    clearTimeout(lineT); lineT = setTimeout(() => drawLine(true), 480);
  } else drawLine(changed);
}
function go(id) {
  if (id) { if (location.hash !== "#" + id) location.hash = id; else setOpen(id); }
  else { history.pushState(null, "", location.pathname + location.search); setOpen(""); }
}

/* La ligne, droite : du bord droit de la séance ouverte jusqu'au muscle principal. Pour le dos, elle est tracée
   sous le calque « devant » : elle passe derrière le mannequin de face. */
function drawLine(animate) {
  const back = $("#ligne-arriere"), front = $("#ligne-avant");
  back.innerHTML = ""; front.innerHTML = "";
  const s = seance(S.open), head = document.querySelector(".panneau .head");
  if (!s || !head || narrow.matches) return;
  const sr = stage.getBoundingClientRect(), hr = head.getBoundingClientRect();
  const x1 = ((hr.right - sr.left) / sr.width) * W, y1 = ((hr.top + hr.height / 2 - sr.top) / sr.height) * H;
  const [ax, ay] = s.ancre;
  const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${ax} ${ay}`;
  const svg = s.derriere ? back : front;
  svg.style.setProperty("--c", s.couleur);
  svg.innerHTML = `<path class="trait halo" d="${d}"/><path class="trait" d="${d}"/><circle class="anneau" cx="${ax}" cy="${ay}" r="8"/><circle class="point" cx="${ax}" cy="${ay}" r="4.5"/>`;
  if (animate && !reduced.matches) {
    svg.querySelectorAll(".trait").forEach((p) => { const L = p.getTotalLength(); p.style.setProperty("--len", L.toFixed(0)); p.classList.add("trace"); });
  }
}

/* ---------- les séances ---------- */
function entreeHtml(e, showType) {
  const t = typeOf(e.seance);
  return `<div class="entree" style="--c:${esc(t.couleur)}"><div class="d">${showType ? `<span>${esc(t.nom)}</span> · ` : ""}<span>${esc(longDate(e.date))}</span><span class="grow"></span><button class="suppr" data-act="suppr" data-id="${esc(e.id)}">Supprimer</button></div><p>${esc(e.texte)}</p></div>`;
}
function renderSeances() {
  const box = $("#seances");
  const s = seance(S.open);
  box.hidden = !s;
  if (!s) { box.innerHTML = ""; return; }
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
  const nMonth = vivants().filter((e) => e.date.startsWith(`${m.getFullYear()}-${pad(m.getMonth() + 1)}`)).length;
  let html = `<button class="mini" data-act="calopen" aria-label="Ouvrir le calendrier des séances">
    <span class="mh"><span>${esc(m.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }))}</span><small>${nMonth} séance${nMonth > 1 ? "s" : ""}<i class="sy ${Sy.cfg ? esc(Sy.etat) : "off"}" title="Synchronisation"></i></small></span>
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
      ${syncHtml()}
      <div class="outils"><button class="btn ghost" data-act="export">Exporter</button><label class="btn ghost" style="display:inline-flex;align-items:center">Importer<input type="file" accept="application/json,.json" id="import" class="sr"></label><span>Pour une sauvegarde à part, ou sans synchronisation.</span></div>
    </div></div>`;
  }
  box.innerHTML = html;
  if (S.cal.open) { const g = box.querySelector(".grand"); if (g && !g.contains(document.activeElement)) g.querySelector(".close").focus({ preventScroll: true }); }
}

/* ---------- synchronisation (dépôt GitHub privé) ----------
   Le carnet est rangé dans un fichier carnet.json d'un dépôt privé (par défaut Rafael-201/sport-carnet).
   La clé d'accès (jeton GitHub limité à ce dépôt, droit « Contents » en lecture et écriture) est saisie une fois
   par appareil et reste dans ce navigateur. Chaque séance porte une date de mise à jour (maj) : on garde la plus
   récente de chaque côté ; une suppression est une séance marquée « supprime », pour qu'elle se propage aussi. */
const SYNC_KEY = "sport-sync", FICHIER = "carnet.json", DEPOT = "Rafael-201/sport-carnet";
const Sy = { cfg: (() => { try { const c = JSON.parse(localStorage.getItem(SYNC_KEY) || "null"); return c && c.depot && c.cle ? c : null; } catch (e) { return null; } })(), sha: null, etat: "off", msg: "", at: 0, form: false, busy: false, again: false };
if (Sy.cfg) Sy.etat = "wait";
function nettoie(list) {
  return (Array.isArray(list) ? list : []).filter((x) => x && typeof x.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && typeof x.seance === "string")
    .map((x) => ({ id: String(x.id || uid()), date: x.date, seance: x.seance, texte: typeof x.texte === "string" ? x.texte : "", t: Number(x.t) || Date.now(), maj: Number(x.maj) || Number(x.t) || 0, ...(x.supprime ? { supprime: true } : {}) }));
}
function fusion(a, b) {
  const m = new Map();
  [...a, ...b].forEach((x) => { const o = m.get(x.id); if (!o || (Number(x.maj) || Number(x.t) || 0) > (Number(o.maj) || Number(o.t) || 0)) m.set(x.id, x); });
  return [...m.values()];
}
const signature = (list) => JSON.stringify([...list].sort((x, y) => x.id.localeCompare(y.id)).map((x) => [x.id, x.maj || x.t, !!x.supprime]));
const b64 = (str) => { const by = new TextEncoder().encode(str); let s = ""; for (let i = 0; i < by.length; i += 0x8000) s += String.fromCharCode(...by.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (b) => new TextDecoder().decode(Uint8Array.from(atob(String(b).replace(/\s/g, "")), (c) => c.charCodeAt(0)));
async function gh(path, opts = {}) {
  const r = await fetch(`https://api.github.com/repos/${Sy.cfg.depot}${path}`, { cache: "no-store", ...opts, headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${Sy.cfg.cle}`, "X-GitHub-Api-Version": "2022-11-28", ...(opts.headers || {}) } });
  return r;
}
function erreur(r) {
  if (r.status === 401) return "Clé refusée : elle a expiré ou a été mal copiée.";
  if (r.status === 403) return "Accès refusé : la clé doit avoir le droit « Contents : Read and write » sur ce dépôt.";
  if (r.status === 404) return "Dépôt introuvable, ou la clé n'a pas accès à ce dépôt.";
  return `GitHub a répondu ${r.status}.`;
}
async function lire() {
  const r = await gh(`/contents/${FICHIER}`);
  if (r.status === 404) {
    const rr = await gh("");
    if (!rr.ok) throw new Error(erreur(rr));
    Sy.sha = null; return [];
  }
  if (!r.ok) throw new Error(erreur(r));
  const j = await r.json(); Sy.sha = j.sha;
  const d = JSON.parse(unb64(j.content || "") || "{}");
  return nettoie(Array.isArray(d) ? d : d.seances);
}
async function ecrire(list) {
  const body = { message: `Carnet : mise à jour du ${ymd(new Date())}`, content: b64(JSON.stringify({ app: "sport", version: 2, maj: new Date().toISOString(), seances: list }, null, 1)) };
  if (Sy.sha) body.sha = Sy.sha;
  const r = await gh(`/contents/${FICHIER}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (r.status === 409 || r.status === 422) return false; // modifié ailleurs entre-temps : on relit et on recommence
  if (!r.ok) throw new Error(erreur(r));
  const j = await r.json(); Sy.sha = j.content && j.content.sha; return true;
}
async function syncNow() {
  if (!Sy.cfg) return;
  if (Sy.busy) { Sy.again = true; return; }
  Sy.busy = true; Sy.etat = "busy"; renderSyncEtat();
  try {
    for (let essai = 0; essai < 3; essai++) {
      const distant = await lire();
      const avant = signature(S.carnet);
      const tout = fusion(S.carnet, distant);
      if (signature(tout) !== avant) { S.carnet = tout; save(); renderSeances(); renderCal(); drawLine(false); }
      if (signature(tout) === signature(distant) || await ecrire(tout)) break;
    }
    Sy.etat = "ok"; Sy.msg = ""; Sy.at = Date.now();
  } catch (e) {
    Sy.etat = "err"; Sy.msg = e && e.message && !/fetch|network|Load failed/i.test(e.message) ? e.message : "Pas de connexion : nouvel essai à la prochaine ouverture.";
  } finally {
    Sy.busy = false; renderSyncEtat();
    if (Sy.again) { Sy.again = false; syncNow(); }
  }
}
let syncT;
function planSync() { if (!Sy.cfg) return; clearTimeout(syncT); syncT = setTimeout(syncNow, 900); }
function etatTexte() {
  if (!Sy.cfg) return "Synchronisation désactivée sur cet appareil";
  if (Sy.etat === "busy" || Sy.etat === "wait") return "Synchronisation…";
  if (Sy.etat === "err") return Sy.msg;
  return `Synchronisé à ${new Date(Sy.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
}
function syncHtml() {
  const on = !!Sy.cfg;
  return `<div class="sync"><div class="sync-l"><span class="etat ${esc(Sy.etat)}" id="sync-etat"><i></i><span>${esc(etatTexte())}</span></span>
    <span class="grow"></span>${on ? `<button class="btn ghost" data-act="syncnow">Synchroniser</button>` : ""}<button class="btn ghost" data-act="syncconf" aria-expanded="${Sy.form}">${on ? "Réglages" : "Activer la synchronisation"}</button></div>
    ${Sy.form ? `<form class="note" id="syncform" style="--c:#ffffff">
      <p class="vide">Tes séances sont rangées dans un dépôt GitHub <b>privé</b>. La clé d'accès est demandée une fois par appareil et reste dans ce navigateur. Ne la colle nulle part ailleurs.</p>
      <label for="s-depot">Dépôt privé</label><input type="text" id="s-depot" name="depot" value="${esc(on ? Sy.cfg.depot : DEPOT)}" autocomplete="off" spellcheck="false" required>
      <label for="s-cle">Clé d'accès GitHub${on ? " (laisse vide pour garder l'actuelle)" : ""}</label><input type="password" id="s-cle" name="cle" placeholder="${"github" + "_pat_…"}" autocomplete="off" spellcheck="false" ${on ? "" : "required"}>
      <div class="row"><button class="btn" type="submit">Enregistrer et synchroniser</button>${on ? `<button class="btn ghost" type="button" data-act="syncoff">Désactiver sur cet appareil</button>` : ""}<p class="msg" aria-live="polite"></p></div>
    </form>` : ""}</div>`;
}
function renderSyncEtat() {
  const el = $("#sync-etat"); if (el) { el.className = `etat ${Sy.etat}`; el.lastElementChild.textContent = etatTexte(); }
  const d = $("#cal .mini .sy"); if (d) d.className = `sy ${Sy.cfg ? Sy.etat : "off"}`;
}
function configureSync(f) {
  const depot = f.depot.value.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$|\/$/g, ""), cle = f.cle.value.trim(), msg = f.querySelector(".msg");
  if (!/^[\w.-]+\/[\w.-]+$/.test(depot)) { msg.textContent = "Écris le dépôt sous la forme propriétaire/nom."; return; }
  const garde = Sy.cfg && Sy.cfg.cle;
  if (!cle && !garde) { msg.textContent = "Colle la clé d'accès."; return; }
  Sy.cfg = { depot, cle: cle || garde }; Sy.sha = null;
  try { localStorage.setItem(SYNC_KEY, JSON.stringify(Sy.cfg)); } catch (e) { msg.textContent = "Ce navigateur refuse d'enregistrer la clé."; return; }
  Sy.form = false; renderCal(); syncNow();
}

/* ---------- actions ---------- */
function addEntry(date, seanceId, texte) {
  const now = Date.now();
  S.carnet.push({ id: uid(), date, seance: seanceId, texte: texte.trim(), t: now, maj: now });
  const ok = save(); planSync(); return ok;
}
document.addEventListener("submit", (e) => {
  const f = e.target;
  if (f.id === "syncform") { e.preventDefault(); configureSync(f); return; }
  if (!f.matches("form.note")) return; e.preventDefault();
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
  if (a === "close") go("");
  else if (a === "go") go(S.open === b.dataset.s ? "" : b.dataset.s);
  else if (a === "suppr") {
    const ent = S.carnet.find((x) => x.id === b.dataset.id);
    if (!ent) return;
    if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Confirmer la suppression"; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ""; b.textContent = "Supprimer"; } }, 4000); return; }
    // la séance reste dans le carnet, marquée « supprimée », pour que la suppression se synchronise aussi
    S.carnet = S.carnet.map((x) => x.id === ent.id ? { id: x.id, date: x.date, seance: x.seance, texte: "", t: x.t, maj: Date.now(), supprime: true } : x);
    save(); planSync(); renderSeances(); renderCal(); drawLine(false);
  }
  else if (a === "calopen") { S.cal.open = true; S.cal.mois = new Date(new Date().getFullYear(), new Date().getMonth(), 1); S.cal.sel = ymd(new Date()); renderCal(); }
  else if (a === "calclose" || a === "calbg") { S.cal.open = false; renderCal(); $("#cal .mini").focus({ preventScroll: true }); }
  else if (a === "mois") { const m = S.cal.mois; S.cal.mois = new Date(m.getFullYear(), m.getMonth() + Number(b.dataset.d), 1); renderCal(); }
  else if (a === "jour") { S.cal.sel = b.dataset.d; const d = fromYmd(b.dataset.d); if (d.getMonth() !== S.cal.mois.getMonth()) S.cal.mois = new Date(d.getFullYear(), d.getMonth(), 1); renderCal(); }
  else if (a === "syncconf") { Sy.form = !Sy.form; renderCal(); }
  else if (a === "syncnow") syncNow();
  else if (a === "syncoff") { if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Confirmer"; return; } try { localStorage.removeItem(SYNC_KEY); } catch (err) {} Sy.cfg = null; Sy.sha = null; Sy.etat = "off"; Sy.msg = ""; Sy.form = false; renderCal(); }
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
    const before = vivants().length;
    S.carnet = fusion(S.carnet, nettoie(list));
    const n = Math.max(0, vivants().length - before);
    save(); planSync(); renderSeances(); renderCal();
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
addEventListener("hashchange", () => setOpen(location.hash.slice(1)));
addEventListener("popstate", () => setOpen(location.hash.slice(1)));
let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => drawLine(false), 80); });
addEventListener("storage", (e) => { if (e.key === KEY) { S.carnet = load(); renderSeances(); renderCal(); drawLine(false); } });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Sy.cfg && Date.now() - (Sy.at || 0) > 20000) syncNow(); });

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
  const rac = $("#raccourcis");
  if (narrow.matches) { if (sec.parentElement !== scene) { stage.after(rac); rac.after(sec); } if (cal.previousElementSibling !== sec) sec.after(cal); }
  else if (sec.parentElement !== stage) { stage.append(rac); stage.append(sec); scene.append(cal); }
  drawLine(false);
}
narrow.addEventListener("change", place);
place();

/* ---------- démarrage ---------- */
fetch("data/scene.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
  S.data = d; buildZones(); renderCal();
  if (Sy.cfg) syncNow();
  setOpen(location.hash.slice(1));
}).catch(() => { const b = $("#seances"); b.hidden = false; b.innerHTML = `<p class="vide">La scène n'a pas pu se charger. Recharge la page.</p>`; });
}
