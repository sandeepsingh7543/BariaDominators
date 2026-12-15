"use strict";

/* ---------- constants ---------- */
const KEY = "squadhq.v4", SKEY = "squadhq.session";
const ROLES = ["Batsman", "Wicket-Keeper", "All-Rounder", "Bowler"];
const GROUPS = [["Batters", ["Batsman", "Wicket-Keeper"]], ["All Rounders", ["All-Rounder"]], ["Bowlers", ["Bowler"]]];
const SVG = (w, body) => `<svg class="ico" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
// cricket bat (handle + willow blade), tilted
const BAT_G = (tf) => `<g transform="${tf}"><rect x="10.8" y="0.6" width="2.4" height="7" rx="1.1" fill="#2f2a26"/><path d="M10.8 3h2.4M10.8 5h2.4" stroke="#8d8d8d" stroke-width=".5"/><path d="M8.6 8.4c0-.8.6-1.2 1.4-1.2h4c.8 0 1.4.4 1.4 1.2v11.6c0 1.2-.8 2-1.8 2h-3.2c-1 0-1.8-.8-1.8-2z" fill="#e9c382" stroke="#a97a35" stroke-width=".8"/><path d="M12 8.5v13" stroke="#c99a52" stroke-width=".6"/></g>`;
// red leather ball with white seam
const BALL_G = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#d32f2f" stroke="#8e1b1b" stroke-width=".6"/><path d="M${cx - r * 0.62} ${cy - r * 0.62}Q${cx + r * 0.1} ${cy} ${cx - r * 0.62} ${cy + r * 0.62}M${cx + r * 0.62} ${cy - r * 0.62}Q${cx - r * 0.1} ${cy} ${cx + r * 0.62} ${cy + r * 0.62}" fill="none" stroke="#fff" stroke-width="${r * 0.14}" stroke-dasharray="${r * 0.28} ${r * 0.2}"/>`;
const ICO_BAT = SVG(24, BAT_G("rotate(-40 12 12)"));
const ICO_BALL = SVG(24, BALL_G(12, 12, 9));
const ICO_ALL = SVG(24, BAT_G("translate(-2 0) rotate(-40 12 12)") + BALL_G(18, 18, 5));
const ICO_GLOVE = SVG(24, `<path d="M6.5 21.5v-5.2L4 12.2c-.5-1 .7-2 1.6-1.3L7.6 12.6V5.4c0-1.3 1.9-1.3 1.9 0V10h.5V3.6c0-1.4 2-1.4 2 0V10h.5V4.2c0-1.3 2-1.3 2 0V10h.5V6.4c0-1.2 1.9-1.2 1.9 0v8.2c0 3-1.2 5-3 6.9z" fill="#e53935" stroke="#8e1b1b" stroke-width=".8" stroke-linejoin="round"/><rect x="6.5" y="19.6" width="9.4" height="3" rx="1" fill="#fff" stroke="#8e1b1b" stroke-width=".8"/>`);
const LI = (d) => `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ACT_ICON = {
  add: LI('<path d="M12 5v14M5 12h14"/>'),
  inxi: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#12b76a"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  edit: LI('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  arch: LI('<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 001 1h12a1 1 0 001-1V8M10 12h4"/>'),
  restore: LI('<path d="M3 12a9 9 0 103-6.7L3 8"/><path d="M3 3v5h5"/>'),
  del: LI('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12M9 7V4h6v3"/>'),
};
const ROLE_ICON = { "Batsman": ICO_BAT, "Wicket-Keeper": ICO_GLOVE, "All-Rounder": ICO_ALL, "Bowler": ICO_BALL };
const STATES = ["Gujarat", "Maharashtra"];
const MIN_XI = 11, MAX_XI_LIMIT = 16;
const MATCH_DATES = ["2026-12-25", "2026-12-26", "2026-12-27"];
const MATCH_VENUE = "Umbergaon Stadium";
const PLAYING = "Playing XI";
const MAX_BANNERS = 3, BANNER_MS = 3500;

const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------- seed ---------- */
function seed() {
  return {
    teams: [{ id: "mum", name: "Mumbai Blues", color: "#1a4fd6", owner: "Ronald Richards", purse: 120, captainId: "" }],
    players: [], fixtures: [],
  };
}

let db = JSON.parse(localStorage.getItem(KEY) || "null") || seed();
let session = JSON.parse(localStorage.getItem(SKEY) || "null") || { teamId: "mum", role: "Owner" };
// migrate older saved data: country -> state, add playing-squad size and banner photos
db.teams.forEach((t) => { t.xiSize = t.xiSize || MIN_XI; t.banners = t.banners || []; });
db.players.forEach((p) => { if (!STATES.includes(p.state)) p.state = STATES.includes(p.country) ? p.country : "Gujarat"; });
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(db)); localStorage.setItem(SKEY, JSON.stringify(session)); }
  catch (err) { alert("Could not save: browser storage is full. Remove some photos and try again."); }
};
const state = { layout: "grid", role: "All", q: "", tab: "Squad" };

/* ---------- helpers ---------- */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const initials = (n) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const fmtDate = (d) => (d ? new Date(d + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");
const num = (n) => (+n).toFixed(2).replace(/\.?0+$/, "").replace(/(\.\d)0$/, "$1"); // 77, 8.5
const money = (n) => num(n) + " CP"; // short, for pills and rows
const full = (n) => num(n) + " Credit Points"; // long, for sentences
const maxXI = (t) => t.xiSize || MIN_XI;
const match = (...v) => !state.q || v.join(" ").toLowerCase().includes(state.q.toLowerCase());

const mark = (t) => initials(t.name || "?"); // fallback when no logo: initials of the team name
const crest = (t, extra = "") => t.logo ? `<div class="crest logo ${extra}"><img src="${t.logo}" alt="${esc(t.name)} logo"></div>` : `<div class="crest ${extra}">${esc(mark(t))}</div>`;
const team = (id) => db.teams.find((t) => t.id === id);
const cur = () => { if (!team(session.teamId)) session.teamId = db.teams[0]?.id; return team(session.teamId); };
const isOwner = () => session.role === "Owner";
const squadOf = (tid) => db.players.filter((p) => p.teamId === tid && !p.archived);
const spent = (tid) => squadOf(tid).reduce((s, p) => s + p.price, 0);
const xiOf = (tid) => squadOf(tid).filter((p) => p.xi);
const captainOf = (t) => db.players.find((p) => p.id === t.captainId && p.teamId === t.id && !p.archived);

/* ---------- render (single page, tabs switch sections) ---------- */
const TABS = ["Squad", "Matches", "Archive", "Team"];
function render() {
  const t = cur();
  document.documentElement.style.setProperty("--team", t.color);
  $("#teamBox").innerHTML = `${crest(t)}<b class="tname">${esc(t.name)}</b>`;
  const nArch = db.players.filter((p) => p.teamId === t.id && p.archived).length;
  $("#tabs").innerHTML = TABS.map((x) =>
    `<button class="tab ${state.tab === x ? "active" : ""}" data-tab="${x}">${x}${x === "Archive" && nArch ? ` (${nArch})` : ""}</button>`).join("");
  $("#topRight").innerHTML = `<span class="pill" title="Credit Points remaining">${money(t.purse - spent(t.id))} left</span>
    <div class="seg" role="group" aria-label="Login as">
      <button data-role-sw="Owner" class="${session.role === "Owner" ? "on" : ""}">Owner</button>
      <button data-role-sw="Captain" class="${session.role === "Captain" ? "on" : ""}">Captain</button></div>`;
  const body = { Squad: squad, Matches: matches, Archive: archive, Team: teamTab }[state.tab](t);
  $("#content").innerHTML = (state.tab === "Squad" ? bannerHTML(t) + overview(t) : "") + `<section>${body}</section>`;
  showBanner();
  fitNames();
}

// shrink each player name until "FIRST LAST" fits on one line of its card
function fitNames() {
  document.querySelectorAll(".pcard .nm").forEach((el) => {
    el.style.fontSize = ""; el.style.whiteSpace = "";
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth && size > 13) { size -= 0.5; el.style.fontSize = size + "px"; }
    if (el.scrollWidth > el.clientWidth) { el.style.whiteSpace = "normal"; el.style.fontSize = "16px"; el.style.lineHeight = "1.1"; } // very long name: allow 2 lines
  });
}
let fitRaf = 0;
window.addEventListener("resize", () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fitNames); });
if (document.fonts) document.fonts.ready.then(fitNames);

function purseBar(t) {
  const s = spent(t.id), pct = Math.min(100, (s / t.purse) * 100);
  return `<div class="bar"><i style="width:${pct}%" class="${pct > 90 ? "hot" : ""}"></i></div>
    <small>${num(s)} spent of ${num(t.purse)} Credit Points · <b>${num(t.purse - s)} left</b></small>`;
}

function overview(t) {
  const sp = spent(t.id), pct = Math.min(100, (sp / t.purse) * 100), xi = xiOf(t.id).length;
  return `<div class="strip">
    <div class="sp"><small>Credit Points left</small>
      <div class="big">${num(t.purse - sp)} <span>of ${num(t.purse)}</span></div>
      <div class="bar"><i style="width:${pct}%" class="${pct > 90 ? "hot" : ""}"></i></div></div>
    <div class="ss"><small>Players</small><div class="big">${squadOf(t.id).length}</div></div>
    <div class="ss"><small>Playing</small><div class="big">${xi}<span>/${maxXI(t)}</span></div></div>
  </div>`;
}

function teamTab(t) {
  const c = captainOf(t);
  return `<div class="toolbar"><h2 class="sec">Team</h2></div>
  <div class="tcard" style="--c:${esc(t.color)}"><div class="thead">${crest(t)}<div><b>${esc(t.name)}</b><small>${squadOf(t.id).length} players</small></div></div>
    <div class="kv"><span>Owner</span><b>${esc(t.owner)}</b></div>
    <div class="kv"><span>Captain</span><b>${c ? esc(c.name) : "Not set"}</b></div>
    <div class="kv"><span>Playing squad</span><b>${xiOf(t.id).length}/${maxXI(t)}</b></div>
    <div class="kv"><span>Purse</span><b>${full(t.purse)}</b></div>
    <div class="btns left">${isOwner() ? `<button class="ghost" data-editteam="${t.id}">Edit team</button><button class="ghost" data-banners>Home page photos (${bnPics(t).length}/${MAX_BANNERS})</button>` : ""}
      <button class="primary" data-share="xi">Share Playing XI</button><button class="ghost" data-share="png">Share as Image</button><button class="ghost" data-share="pdf">Share as PDF</button></div></div>
  <div class="foot"><button class="linkbtn" id="resetBtn">Reset all data</button></div>`;
}

function playerCard(p, t, archived, preview) {
  const acts = preview ? "" : archived
    ? (isOwner() ? `<button data-restore="${p.id}" title="Restore">${ACT_ICON.restore}</button><button class="bad" data-del="${p.id}" title="Delete forever">${ACT_ICON.del}</button>` : "")
    : `<button class="${p.xi ? "on" : ""}" data-xi="${p.id}" title="${p.xi ? "Remove from" : "Add to"} Playing XI">${p.xi ? ACT_ICON.inxi : ACT_ICON.add}</button>` +
      (isOwner() ? `<button data-edit="${p.id}" title="Edit">${ACT_ICON.edit}</button><button data-arch="${p.id}" title="Archive">${ACT_ICON.arch}</button>` : "");
  const parts = p.name.trim().split(/\s+/), first = parts.shift(), last = parts.join(" ");
  const isCap = t.captainId === p.id, hasNo = p.jersey !== "" && p.jersey != null;
  return `<div class="pcard ${p.xi ? "inxi" : ""}" data-role="${esc(p.role)}" ${archived || preview ? "" : `data-pid="${p.id}"`}>
    ${hasNo ? `<span class="jno" aria-hidden="true">${esc(p.jersey)}</span>` : ""}
    <div class="info">
      <div class="tags"><span class="rolepill">${ROLE_ICON[p.role] || ""} ${esc(p.role)}</span>${isCap ? '<span class="tag cap">Captain</span>' : ""}${p.xi ? '<span class="tag xi">Playing</span>' : ""}</div>
      <div class="nm" title="${esc(p.name)}">${esc(first)}${last ? ` ${esc(last)}` : ""}</div>
      <div class="meta">${esc(p.state)}${hasNo ? ` · #${esc(p.jersey)}` : ""}</div>
    </div>
    <div class="photo">${p.photo ? `<img src="${p.photo}" alt="${esc(p.name)}">` : esc(initials(p.name))}</div>
    ${isCap ? '<span class="capc" title="Captain">C</span>' : ""}<span class="price" title="Credit Points">${money(p.price)}</span>
    ${acts ? `<div class="actions">${acts}</div>` : ""}</div>`;
}

function squad(t) {
  const all = squadOf(t.id);
  const list = all.filter((p) => (state.role === "All" || (state.role === PLAYING ? p.xi : p.role === state.role)) && match(p.name, p.state, p.role));
  const head = `<div class="sqhead"><h2 class="sec">Squad <span class="count">${all.length}</span></h2>
    <div class="rolechips">${["All", ...ROLES, PLAYING].map((r) => `<button class="rchip ${state.role === r ? "on" : ""}" data-rolechip="${r}">${r === "All" ? "All" : r === PLAYING ? `✅ Playing XI <span class="rc">${xiOf(t.id).length}/${maxXI(t)}</span>` : ROLE_ICON[r] + " " + r}</button>`).join("")}</div>
    <div class="right">
      <button class="sq-btn ${state.layout === "list" ? "on" : ""}" data-layout="list" title="List">☰</button>
      <button class="sq-btn ${state.layout === "grid" ? "on" : ""}" data-layout="grid" title="Grid">▦</button>
      ${isOwner() ? '<button class="primary" data-new>New Player</button>' : ""}
    </div></div>`;
  const body = GROUPS.map(([label, roles]) => {
    const g = list.filter((p) => roles.includes(p.role));
    return g.length ? `<div class="group"><h2>${label} <span>${g.length}</span></h2><div class="${state.layout}">${g.map((p) => playerCard(p, t)).join("")}</div></div>` : "";
  }).join("");
  const empty = all.length
    ? `<div class="empty"><b>${state.role === PLAYING ? "No players selected yet" : "No players in this filter"}</b>${state.role === PLAYING ? "Tap ➕ on a player card to add them to the Playing XI." : "Try another role."}</div>`
    : `<div class="empty big-empty"><div class="eico">${ICO_BAT}</div><b>Your squad is empty</b>${isOwner() ? 'Add your first player to start building the team.<br><button class="primary" data-new style="margin-top:16px">Add first player</button>' : "The owner has not added any players yet."}</div>`;
  return head + (body || empty);
}

function archive(t) {
  const l = db.players.filter((p) => p.teamId === t.id && p.archived);
  return `<div class="toolbar"><h2 class="sec">Archived players</h2></div>` +
    (l.length ? `<div class="grid">${l.map((p) => playerCard(p, t, true)).join("")}</div>` : `<div class="empty"><b>Archive is empty</b>Archived players appear here.</div>`);
}

function matches(t) {
  const mine = db.fixtures.filter((f) => f.teamId === t.id && match(f.opponent, f.venue));
  const sorted = mine.sort((a, b) => a.date.localeCompare(b.date));
  const pomName = (f) => { const p = db.players.find((x) => x.id === f.pom); return p ? esc(p.name) : "—"; };
  const del = (f) => (isOwner() ? `<button class="ghost danger sm" data-delfix="${f.id}">Delete</button>` : "");
  const resCell = (f) => f.result
    ? `<span class="badge ${f.result === "Won" ? "w" : f.result === "Lost" ? "l" : ""}">${esc(f.result)}</span>`
    : `<button class="ghost sm" data-result="${f.id}">Add result</button>`;
  const rows = sorted.map((f) => `<tr><td><b>vs ${esc(f.opponent)}</b></td><td>${fmtDate(f.date)}</td><td>${esc(f.venue)}</td>
    <td>${resCell(f)}</td><td>${f.result ? pomName(f) : "—"}</td><td class="ta">${f.result ? `<button class="ghost sm" data-result="${f.id}">Edit</button> ` : ""}${del(f)}</td></tr>`).join("");
  return `<div class="toolbar"><h2 class="sec">Matches</h2>${isOwner() ? '<button class="primary" data-newfix>New Fixture</button>' : ""}</div>
  <div class="panel tblwrap">${rows
    ? `<table class="tbl"><thead><tr><th>Match</th><th>Date</th><th>Venue</th><th>Result</th><th>Player of the Match</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
    : "<small>No matches yet. Click <b>New Fixture</b> to add one.</small>"}</div>`;
}

/* ---------- modal ---------- */
function openModal(html, onSubmit, opts = {}) {
  const m = $("#modal");
  m.className = "modal " + (opts.cls || ""); m.oninput = null;
  m.innerHTML = html + `<div class="btns"><button type="button" class="ghost" data-close>Cancel</button>
    ${opts.again ? '<button class="ghost" name="act" value="again">Save &amp; add another</button>' : ""}
    <button class="primary" name="act" value="save">${opts.saveLabel || "Save"}</button></div>`;
  $("#modalBg").hidden = false;
  m.onsubmit = (e) => {
    e.preventDefault();
    const res = onSubmit(new FormData(m));
    if (res === false) return; // validation failed, keep open
    if (typeof res === "string") { const el = $("#err"); if (el) { el.textContent = res; el.hidden = false; el.scrollIntoView({ block: "nearest" }); } else alert(res); return; }
    save(); closeModal(); render();
    if (opts.again && e.submitter && e.submitter.value === "again") opts.again();
  };
  const f = m.querySelector("input,select,textarea"); f && f.focus();
}
const closeModal = () => { $("#modalBg").hidden = true; };

function playerForm(p = {}) {
  const t = cur();
  let photo = p.photo || "";
  const left = t.purse - squadOf(t.id).filter((x) => x.id !== p.id).reduce((s, x) => s + x.price, 0);
  const role = p.role || "Batsman";
  openModal(`<h2>${p.id ? "Edit Player" : "Add Player"}</h2>
    <div class="upl"><div class="photo lg" id="pvPhoto"></div>
      <div><button type="button" class="ghost sm" id="pickPhoto">Add photo</button> <button type="button" class="ghost sm" id="rmPhoto">Remove</button>
        <small class="hint">Best: portrait ~400 × 600 px (2:3), face near the top.</small></div>
      <input type="file" accept="image/*" id="photoIn" hidden></div>
    <label class="field">Full name *<input name="name" required maxlength="60" placeholder="e.g. Jasprit Bumrah" value="${esc(p.name)}"></label>
    <div class="two-f">
      <label class="field">State *<select name="state">${STATES.map((s) => `<option ${s === (p.state || STATES[0]) ? "selected" : ""}>${s}</option>`).join("")}</select></label>
      <label class="field">Jersey no.<input name="jersey" type="number" min="0" max="99" value="${p.jersey ?? ""}"></label>
    </div>
    <div class="field">Role *<div class="chips">${ROLES.map((r) =>
      `<label class="chip"><input type="radio" name="role" value="${r}" ${r === role ? "checked" : ""}><span>${ROLE_ICON[r]} ${r}</span></label>`).join("")}</div></div>
    <label class="field">Credit Points *<input name="price" type="number" min="0" max="${t.purse}" step="0.05" required placeholder="e.g. 8.5" value="${p.price ?? ""}"></label>
    <small class="hint" id="hint"></small>
    <div class="err" id="err" role="alert" hidden></div>`,
  (fd) => {
    const price = Math.round(parseFloat(fd.get("price")) * 100) / 100;
    const name = fd.get("name").trim(), jersey = fd.get("jersey");
    if (!name) return "Please enter the player's name.";
    if (!(price >= 0)) return "Enter a valid price.";
    if (price > left) return `Not enough purse. You have ${full(left)} left but this player costs ${full(price)}.`;
    if (jersey !== "" && db.players.some((x) => x.teamId === t.id && x.id !== p.id && !x.archived && String(x.jersey) === String(+jersey)))
      return `Jersey #${+jersey} is already taken in your squad.`;
    const data = { name, state: fd.get("state"), role: fd.get("role"), price, teamId: t.id,
      jersey: jersey === "" ? "" : +jersey, photo, season: p.season || "2025" };
    if (p.id) Object.assign(db.players.find((x) => x.id === p.id), data);
    else db.players.push({ id: uid(), archived: false, xi: false, ...data });
  }, { saveLabel: p.id ? "Save changes" : "Add Player", again: p.id ? null : () => playerForm() });

  const m = $("#modal");
  const refresh = () => {
    const fd = new FormData(m), price = parseFloat(fd.get("price")) || 0, nm = (fd.get("name") || "").trim();
    $("#pvPhoto").innerHTML = photo ? `<img src="${photo}" alt="">` : esc(nm ? initials(nm) : "?");
    $("#rmPhoto").hidden = !photo;
    $("#hint").innerHTML = `Credit Points left: ${num(left)} → after: <b class="${left - price < 0 ? "neg" : "pos2"}">${num(left - price)}</b>`;
  };
  m.oninput = refresh;
  $("#pickPhoto").onclick = () => $("#photoIn").click();
  $("#rmPhoto").onclick = () => { photo = ""; $("#photoIn").value = ""; refresh(); };
  $("#photoIn").onchange = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const img = new Image();
    img.onload = () => { // downscale to keep localStorage small
      const k = 400 / Math.max(img.width, img.height, 400), cv = document.createElement("canvas");
      cv.width = img.width * k; cv.height = img.height * k;
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      photo = cv.toDataURL("image/jpeg", 0.8); URL.revokeObjectURL(img.src); refresh();
    };
    img.src = URL.createObjectURL(file);
  };
  refresh();
}

function teamForm(t = {}) {
  const sq = t.id ? squadOf(t.id) : [];
  let logo = t.logo || "";
  openModal(`<h2>Edit Team</h2>
    <div class="upl"><div class="crest logo big" id="opv"></div><div><b>Team logo</b><br><button type="button" class="ghost sm" id="opick">Add logo</button> <button type="button" class="ghost sm" id="orm">Remove</button><small class="hint">Square PNG with transparent background works best.</small></div><input type="file" accept="image/*" id="ofile" hidden></div>
    <label class="field">Team name<input name="name" required maxlength="40" value="${esc(t.name)}"></label>
    <label class="field">Owner<input name="owner" required maxlength="60" value="${esc(t.owner)}"></label>
    <label class="field">Purse (Credit Points)<input name="purse" type="number" min="1" step="1" required value="${t.purse ?? 120}"></label>
    <label class="field">Playing squad size (${MIN_XI}–${MAX_XI_LIMIT})<input name="xisize" type="number" min="${MIN_XI}" max="${MAX_XI_LIMIT}" step="1" required value="${maxXI(t)}"></label>
    <label class="field">Team colour<input name="color" type="color" value="${esc(t.color || "#1a4fd6")}"></label>
    ${`<label class="field">Captain<select name="cap"><option value="">— none —</option>${sq.map((p) => `<option value="${p.id}" ${p.id === t.captainId ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>`}`,
    (fd) => {
      const purse = parseFloat(fd.get("purse"));
      if (!(purse >= 1)) { alert("Purse must be at least 1 Credit Point."); return false; }
      if (t.id && purse < spent(t.id)) { alert(`Purse cannot be lower than the amount already spent (${full(spent(t.id))}).`); return false; }
      const xiSize = parseInt(fd.get("xisize"), 10);
      if (!(xiSize >= MIN_XI && xiSize <= MAX_XI_LIMIT)) { alert(`Playing squad size must be between ${MIN_XI} and ${MAX_XI_LIMIT}.`); return false; }
      if (t.id && xiSize < xiOf(t.id).length) { alert(`${xiOf(t.id).length} players are already in the playing squad. Remove some first.`); return false; }
      const data = { name: fd.get("name").trim(), owner: fd.get("owner").trim(), purse, xiSize, color: fd.get("color") };
      Object.assign(team(t.id), data, { captainId: fd.get("cap") || "", logo });
      delete team(t.id).ownerPhoto; delete team(t.id).short;
    });
  const show = () => { $("#opv").innerHTML = logo ? `<img src="${logo}" alt="">` : esc(mark({ name: $("#modal [name=name]").value || t.name })); $("#opv").classList.toggle("logo", !!logo); $("#orm").hidden = !logo; };
  $("#opick").onclick = () => $("#ofile").click();
  $("#orm").onclick = () => { logo = ""; $("#ofile").value = ""; show(); };
  $("#ofile").onchange = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const img = new Image();
    img.onload = () => { // downscale to keep localStorage small
      const k = 256 / Math.max(img.width, img.height, 256), cv = document.createElement("canvas");
      cv.width = img.width * k; cv.height = img.height * k;
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      logo = cv.toDataURL("image/png"); URL.revokeObjectURL(img.src); show();
    };
    img.src = URL.createObjectURL(file);
  };
  $("#modal").oninput = show;
  show();
}

/* ---------- home banner: up to 3 photos, auto swipe ---------- */
const bnPics = (t) => (t.banners || []).filter(Boolean);
let bnIdx = 0, bnTimer = null;
function bannerHTML(t) {
  const pics = bnPics(t);
  const manage = isOwner() ? `<button class="ghost sm bn-manage" data-banners>${pics.length ? "Edit photos" : "Add photos"} (${pics.length}/${MAX_BANNERS})</button>` : "";
  if (!pics.length) return isOwner() ? `<div class="banner empty-bn"><span>Add up to ${MAX_BANNERS} photos for the home page slider · best size ${BANNER_W}×${BANNER_H} px</span>${manage}</div>` : "";
  return `<div class="banner" id="banner"><div class="bn-track">${pics.map((s) => `<div class="bn-slide"><img src="${s}" alt="" draggable="false"></div>`).join("")}</div>
    ${pics.length > 1 ? `<div class="bn-dots">${pics.map((_, i) => `<i data-dot="${i}"></i>`).join("")}</div>` : ""}${manage}</div>`;
}
function showBanner(i) {
  const el = $("#banner"); if (!el) return;
  const n = el.querySelectorAll(".bn-slide").length;
  bnIdx = ((i ?? bnIdx) % n + n) % n;
  el.querySelector(".bn-track").style.transform = `translateX(-${bnIdx * 100}%)`;
  el.querySelectorAll(".bn-dots i").forEach((d, k) => d.classList.toggle("on", k === bnIdx));
}
function startBannerTimer() {
  clearInterval(bnTimer);
  bnTimer = setInterval(() => { const el = $("#banner"); if (el && el.querySelectorAll(".bn-slide").length > 1 && $("#modalBg").hidden) showBanner(bnIdx + 1); }, BANNER_MS);
}
startBannerTimer();

// Banner is shown at 8:3 (same as CSS aspect-ratio 16/6). Crop-to-fill to exactly BANNER_W x BANNER_H
// so the saved image looks the same as the preview and is sharp on large screens.
const BANNER_W = 1600, BANNER_H = 600;
function readImage(file, done) {
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement("canvas"); cv.width = BANNER_W; cv.height = BANNER_H;
    const k = Math.max(BANNER_W / img.width, BANNER_H / img.height), w = img.width * k, h = img.height * k;
    cv.getContext("2d").drawImage(img, (BANNER_W - w) / 2, (BANNER_H - h) / 2, w, h);
    URL.revokeObjectURL(img.src); done(cv.toDataURL("image/jpeg", 0.8));
  };
  img.src = URL.createObjectURL(file);
}

function bannerForm(t) {
  const pics = Array.from({ length: MAX_BANNERS }, (_, i) => (t.banners || [])[i] || "");
  openModal(`<h2>Home page photos</h2><small class="hint">Up to ${MAX_BANNERS} photos. They slide automatically on the Squad page.<br><b>Best size: ${BANNER_W} × ${BANNER_H} px (wide, 8:3)</b>. Other sizes are centre-cropped to fit, so keep faces and text in the middle.</small>
    ${pics.map((_, i) => `<div class="upl"><div class="bn-prev" id="bp${i}"></div>
      <div><button type="button" class="ghost sm" data-pick="${i}">Choose photo ${i + 1}</button> <button type="button" class="ghost sm" data-rm="${i}">Remove</button></div>
      <input type="file" accept="image/*" data-file="${i}" hidden></div>`).join("")}`,
  () => { team(t.id).banners = pics.filter(Boolean); bnIdx = 0; });
  const m = $("#modal");
  const show = () => pics.forEach((s, i) => { $("#bp" + i).innerHTML = s ? `<img src="${s}" alt="">` : "Empty"; m.querySelector(`[data-rm="${i}"]`).hidden = !s; });
  m.querySelectorAll("[data-pick]").forEach((b) => (b.onclick = () => m.querySelector(`[data-file="${b.dataset.pick}"]`).click()));
  m.querySelectorAll("[data-rm]").forEach((b) => (b.onclick = () => { pics[+b.dataset.rm] = ""; show(); }));
  m.querySelectorAll("[data-file]").forEach((f) => (f.onchange = (e) => {
    const file = e.target.files[0]; if (file) readImage(file, (url) => { pics[+f.dataset.file] = url; show(); });
  }));
  show();
}

// swipe the banner with finger / mouse
let bnDown = null;
document.addEventListener("pointerdown", (e) => { const b = e.target.closest("#banner"); if (b && !e.target.closest("button")) bnDown = e.clientX; });
document.addEventListener("pointerup", (e) => {
  if (bnDown == null) return;
  const dx = e.clientX - bnDown; bnDown = null;
  if (Math.abs(dx) > 40) { showBanner(bnIdx + (dx < 0 ? 1 : -1)); startBannerTimer(); }
});
document.addEventListener("click", (e) => { const d = e.target.closest("[data-dot]"); if (d) { showBanner(+d.dataset.dot); startBannerTimer(); } });

/* ---------- share team as image / PDF ---------- */
function drawTeamSheet(t) {
  const W = 1080, pad = 48, rowH = 62, groupH = 56, head = 250;
  const groups = GROUPS.map(([label, roles]) => [label, squadOf(t.id).filter((p) => roles.includes(p.role))]).filter(([, l]) => l.length);
  const H = head + groups.reduce((h, [, l]) => h + groupH + l.length * rowH, 0) + 80;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = Math.max(H, 420);
  const c = cv.getContext("2d"), F = "-apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  c.fillStyle = "#fff"; c.fillRect(0, 0, W, cv.height);
  c.fillStyle = t.color; c.fillRect(0, 0, W, 190);
  c.fillStyle = "#fff"; c.font = `800 52px ${F}`; c.textBaseline = "alphabetic"; c.fillText(t.name, pad, 90);
  c.font = `500 26px ${F}`; c.fillStyle = "rgba(255,255,255,.88)";
  const cap = captainOf(t);
  c.fillText(`Owner: ${t.owner}${cap ? `   ·   Captain: ${cap.name}` : ""}`, pad, 135);
  c.fillText(`${squadOf(t.id).length} players   ·   Playing ${xiOf(t.id).length}/${maxXI(t)}   ·   Spent ${num(spent(t.id))} of ${full(t.purse)}`, pad, 170);
  let y = head;
  groups.forEach(([label, list]) => {
    c.fillStyle = "#8a8aa3"; c.font = `700 22px ${F}`; c.fillText(label.toUpperCase(), pad, y);
    c.fillStyle = "#ececf4"; c.fillRect(pad, y + 14, W - pad * 2, 2); y += groupH - 10;
    list.forEach((p, i) => {
      if (i % 2 === 0) { c.fillStyle = "#f6f7fb"; c.fillRect(pad, y - 36, W - pad * 2, rowH - 4); }
      c.fillStyle = "#14142b"; c.font = `700 28px ${F}`;
      c.fillText(`${p.jersey !== "" && p.jersey != null ? "#" + p.jersey + "  " : ""}${p.name}${t.captainId === p.id ? " (C)" : ""}${p.xi ? "  ★" : ""}`, pad + 14, y);
      c.fillStyle = "#666"; c.font = `500 24px ${F}`; c.fillText(`${p.role}  ·  ${p.state}`, 560, y);
      c.textAlign = "right"; c.fillStyle = "#12814a"; c.font = `700 26px ${F}`; c.fillText(money(p.price), W - pad - 14, y); c.textAlign = "left";
      y += rowH;
    });
    y += 10;
  });
  c.fillStyle = "#8a8aa3"; c.font = `500 20px ${F}`; c.fillText("★ = in playing squad   ·   Squad HQ", pad, cv.height - 30);
  return cv;
}

// wrap a JPEG into a one-page PDF (no libraries)
function jpegToPdf(dataUrl, w, h) {
  const jpg = Uint8Array.from(atob(dataUrl.split(",")[1]), (ch) => ch.charCodeAt(0));
  const enc = new TextEncoder(), parts = [], off = []; let len = 0;
  const add = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const PW = 595, PH = Math.round((595 * h) / w), content = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
  add("%PDF-1.4\n");
  off[1] = len; add("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  off[2] = len; add("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  off[3] = len; add(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);
  off[4] = len; add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); add(jpg); add("\nendstream\nendobj\n");
  off[5] = len; add(`5 0 obj\n<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);
  const xref = len;
  add(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map((i) => String(off[i]).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}

const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
const svgUrl = (svg) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);

// "Probable XI" poster: blue background, 3 photo cards per row, small first name + bold surname
async function drawXISheet(t) {
  const players = xiOf(t.id), W = 1080, pad = 60, gap = 36, cols = 3;
  const cw = (W - pad * 2 - gap * (cols - 1)) / cols, ph = 250, rowH = ph + 124, head = 310;
  const rows = Math.ceil(players.length / cols), H = head + rows * rowH + 70;
  const [photos, icons, logoImg] = await Promise.all([
    Promise.all(players.map((p) => (p.photo ? loadImg(p.photo) : null))),
    Promise.all(ROLES.map((r) => loadImg(svgUrl(ROLE_ICON[r])))),
    t.logo ? loadImg(t.logo) : null,
  ]);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"), F = "-apple-system, 'Segoe UI', Roboto, Arial, sans-serif", OR = "#ff5a36";
  const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const fit = (txt, maxW, size, wt) => { let s = size; do { c.font = `${wt} ${s}px ${F}`; s -= 2; } while (c.measureText(txt).width > maxW && s > 12); };
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#2e9bf8"); g.addColorStop(1, "#1a6fd0");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // header
  c.fillStyle = "#fff"; rr(pad, 60, 190, 125, 12); c.fill();
  c.textBaseline = "alphabetic";
  if (logoImg) { const k = Math.min(166 / logoImg.width, 101 / logoImg.height); c.drawImage(logoImg, pad + 95 - (logoImg.width * k) / 2, 122.5 - (logoImg.height * k) / 2, logoImg.width * k, logoImg.height * k); }
  else { c.fillStyle = t.color; rr(pad + 8, 68, 174, 109, 8); c.fill();
    c.fillStyle = "#fff"; c.textAlign = "center"; fit(mark(t), 150, 56, 900); c.fillText(mark(t), pad + 95, 140); }
  c.textAlign = "left"; const tx = pad + 190 + 34;
  fit(t.name.toUpperCase(), W - tx - pad, 38, 600); c.fillText(t.name.toUpperCase(), tx, 108);
  fit("PLAYING XI", W - tx - pad, 92, 900); c.fillText("PLAYING XI", tx, 188);
  const next = db.fixtures.filter((f) => f.teamId === t.id && !f.result).sort((a, b) => a.date.localeCompare(b.date))[0];
  const sub = (next ? `VS ${next.opponent} · ${fmtDate(next.date)}` : MATCH_VENUE).toUpperCase();
  c.font = `700 24px ${F}`; const sw = Math.min(c.measureText(sub).width + 56, W - tx - pad);
  c.fillStyle = "#e8412c"; rr(tx, 214, sw, 50, 10); c.fill();
  c.fillStyle = "#fff"; fit(sub, sw - 40, 24, 700); c.fillText(sub, tx + 28, 248);
  // cards
  players.forEach((p, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, players.length - row * cols), col = i % cols;
    const x = (W - (inRow * cw + (inRow - 1) * gap)) / 2 + col * (cw + gap), y = head + row * rowH;
    c.fillStyle = OR; rr(x, y, cw, ph, 20); c.fill();
    c.fillStyle = "#fff"; rr(x + 6, y + 6, cw - 12, ph - 12, 15); c.fill();
    c.save(); rr(x + 12, y + 12, cw - 24, ph - 24, 10); c.clip();
    const bw = cw - 24, bh = ph - 24, im = photos[i];
    if (im) { const k = Math.max(bw / im.width, bh / im.height); c.drawImage(im, x + 12 + (bw - im.width * k) / 2, y + 12, im.width * k, im.height * k); }
    else {
      const pg = c.createLinearGradient(0, y, 0, y + ph); pg.addColorStop(0, t.color); pg.addColorStop(1, "#0b1030");
      c.fillStyle = pg; c.fillRect(x + 12, y + 12, bw, bh);
      c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `800 72px ${F}`; c.fillText(initials(p.name), x + cw / 2, y + ph / 2 + 25);
    }
    c.restore();
    // role badge (top-right) and captain badge (top-left)
    c.fillStyle = "#fff"; c.strokeStyle = OR; c.lineWidth = 3;
    c.beginPath(); c.arc(x + cw - 36, y + 38, 24, 0, Math.PI * 2); c.fill(); c.stroke();
    const ic = icons[ROLES.indexOf(p.role)]; if (ic) c.drawImage(ic, x + cw - 36 - 16, y + 38 - 16, 32, 32);
    if (t.captainId === p.id) {
      c.fillStyle = OR; c.beginPath(); c.arc(x + 36, y + 38, 24, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `800 28px ${F}`; c.fillText("C", x + 36, y + 48);
    }
    // name: first name small, surname bold
    const parts = p.name.trim().split(/\s+/), first = parts.shift(), last = parts.join(" ");
    c.fillStyle = "#fff"; c.textAlign = "center";
    if (last) { fit(first.toUpperCase(), cw, 24, 500); c.fillText(first.toUpperCase(), x + cw / 2, y + ph + 36); }
    const big = (last || first).toUpperCase(); fit(big, cw, 32, 900); c.fillText(big, x + cw / 2, y + ph + 74);
  });
  c.textAlign = "center"; c.fillStyle = "#fff"; c.font = `italic 800 34px ${F}`; c.fillText("Squad HQ", W / 2, H - 28);
  return cv;
}

async function shareTeam(kind, t) {
  if (kind === "xi" && !xiOf(t.id).length) return alert("Select Playing XI players first (tap ➕ on a player card).");
  const cv = kind === "xi" ? await drawXISheet(t) : drawTeamSheet(t), base = t.name.replace(/[^\w-]+/g, "_") + (kind === "xi" ? "-playing-xi" : "-team");
  const blob = kind === "pdf" ? jpegToPdf(cv.toDataURL("image/jpeg", 0.92), cv.width, cv.height) : await new Promise((r) => cv.toBlob(r, "image/png"));
  const file = new File([blob], `${base}.${kind === "pdf" ? "pdf" : "png"}`, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: t.name }); return; } catch (err) { if (err.name === "AbortError") return; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- drag a player card (press + move) to reorder ---------- */
let drag = null;
const cardAt = (x, y) => document.elementFromPoint(x, y)?.closest(".pcard[data-pid]");
function dragStart() { if (!drag) return; drag.active = true; drag.el.classList.add("dragging"); document.body.classList.add("no-select"); }
function dragEnd() {
  if (!drag) return;
  clearTimeout(drag.timer);
  const { el, active, over } = drag; drag = null;
  document.body.classList.remove("no-select");
  document.querySelectorAll(".dropover").forEach((x) => x.classList.remove("dropover"));
  if (!active) return;
  el.classList.remove("dragging"); el.style.transform = "";
  if (over) {
    const from = db.players.findIndex((p) => p.id === el.dataset.pid), [moved] = db.players.splice(from, 1);
    const to = db.players.findIndex((p) => p.id === over.dataset.pid);
    db.players.splice(from <= to ? to + 1 : to, 0, moved);
    save();
  }
  render();
}
document.addEventListener("pointerdown", (e) => {
  if (e.button > 0 || e.target.closest("button")) return;
  const el = e.target.closest(".pcard[data-pid]"); if (!el) return;
  drag = { el, x: e.clientX, y: e.clientY, active: false, over: null, touch: e.pointerType !== "mouse" };
  if (drag.touch) drag.timer = setTimeout(dragStart, 350); // long-press on touch screens
});
document.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.active) {
    if (Math.hypot(dx, dy) < 8) return;
    if (drag.touch) { clearTimeout(drag.timer); drag = null; return; } // finger moved first = scrolling
    dragStart();
  }
  drag.el.style.transform = `translate(${dx}px,${dy}px) scale(1.03)`;
  drag.el.style.pointerEvents = "none";
  const o = cardAt(e.clientX, e.clientY);
  drag.el.style.pointerEvents = "";
  document.querySelectorAll(".dropover").forEach((x) => x.classList.remove("dropover"));
  drag.over = o && o !== drag.el && o.parentElement === drag.el.parentElement ? o : null;
  if (drag.over) drag.over.classList.add("dropover");
});
document.addEventListener("pointerup", dragEnd);
document.addEventListener("pointercancel", dragEnd);
document.addEventListener("touchmove", (e) => { if (drag && drag.active) e.preventDefault(); }, { passive: false });

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const t = e.target.closest("button"); if (!t) { if (e.target.id === "modalBg") closeModal(); return; }
  const d = t.dataset, P = (id) => db.players.find((p) => p.id === id), T = cur();
  const needOwner = () => { if (!isOwner()) { alert("Only the Owner can do this."); return true; } return false; };
  if (d.tab) { state.tab = d.tab; return render(); }
  if (d.rolechip) { state.role = d.rolechip; return render(); }
  if (d.layout) { state.layout = d.layout; return render(); }
  if (d.roleSw) { session.role = d.roleSw; save(); return render(); }
  if ("close" in d) return closeModal();
  if ("new" in d) return needOwner() || playerForm();
  if (d.edit) return needOwner() || playerForm(P(d.edit));
  if (d.arch) { if (needOwner()) return; const p = P(d.arch); p.archived = true; p.xi = false; if (T.captainId === p.id) T.captainId = ""; save(); return render(); }
  if (d.restore) { if (needOwner()) return; const p = P(d.restore); if (spent(T.id) + p.price > T.purse && !confirm("Restoring exceeds the purse. Continue?")) return; p.archived = false; save(); return render(); }
  if (d.del) { if (needOwner()) return; if (confirm("Delete this player permanently?")) { db.players = db.players.filter((p) => p.id !== d.del); save(); render(); } return; }
  if (d.xi) {
    const p = P(d.xi);
    if (!p.xi && xiOf(T.id).length >= maxXI(T)) return alert(`Playing squad already has ${maxXI(T)} players. Increase the limit (max ${MAX_XI_LIMIT}) in Edit team.`);
    p.xi = !p.xi; save(); return render();
  }
  if (d.share) return shareTeam(d.share, T);
  if ("banners" in d) return bannerForm(T);
  if ("newfix" in d) return openModal(`<h2>New Fixture</h2>
    <label class="field">Opponent<input name="opponent" required maxlength="60"></label>
    <label class="field">Date<select name="date">${MATCH_DATES.map((x) => `<option value="${x}">${fmtDate(x)}</option>`).join("")}</select></label>
    <label class="field">Venue<input value="${MATCH_VENUE}" readonly></label>`,
    (fd) => db.fixtures.push({ id: uid(), teamId: T.id, opponent: fd.get("opponent").trim(), date: fd.get("date"), venue: MATCH_VENUE, result: "", pom: "" }));
  if (d.result) {
    const f = db.fixtures.find((x) => x.id === d.result);
    return openModal(`<h2>Match Result</h2>
    <label class="field">Result<select name="r">${["Won", "Lost", "Draw", "No Result"].map((r) => `<option ${f.result === r ? "selected" : ""}>${r}</option>`).join("")}</select></label>
    <label class="field">Player of the Match<select name="pom"><option value="">— none —</option>${db.players.filter((p) => p.teamId === T.id).map((p) => `<option value="${p.id}" ${p.id === f.pom ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>`,
    (fd) => { f.result = fd.get("r"); f.pom = fd.get("pom"); });
  }
  if (d.delfix) { if (needOwner()) return; db.fixtures = db.fixtures.filter((f) => f.id !== d.delfix); save(); return render(); }
  if (d.editteam) return needOwner() || teamForm(team(d.editteam));
  if (t.id === "resetBtn" && confirm("Reset ALL teams and data to the demo? Your changes will be lost.")) {
    db = seed(); session = { teamId: "mum", role: "Owner" }; save(); render();
  }
});

document.addEventListener("change", (e) => {
  const d = e.target.dataset;
});
document.addEventListener("keydown", (e) => e.key === "Escape" && closeModal());

render();
