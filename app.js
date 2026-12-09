"use strict";

/* ---------- constants ---------- */
const KEY = "squadhq.v4", SKEY = "squadhq.session";
const ROLES = ["Batsman", "Wicket-Keeper", "All-Rounder", "Bowler"];
const GROUPS = [["Batters", ["Batsman", "Wicket-Keeper"]], ["All Rounders", ["All-Rounder"]], ["Bowlers", ["Bowler"]]];
const BAT_TENNIS = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-45 12 12)"><rect x="10.7" y="1" width="2.6" height="6.5" rx="1.2" fill="#5a3a1e"/><path d="M8.2 8.6C8.2 7.3 9.2 6.6 12 6.6s3.8.7 3.8 2V19c0 1.7-1.2 2.6-3.8 2.6S8.2 20.7 8.2 19z" fill="#e8c27f" stroke="#b9873f" stroke-width=".8"/><path d="M12 9v9" stroke="#c99a52" stroke-width=".7"/></g><circle cx="19" cy="5" r="4.4" fill="#d4e40f" stroke="#9aa800" stroke-width=".6"/><path d="M15.5 2.9c1.5 1.3 1.5 3.9 0 5.2M22.5 2.9c-1.5 1.3-1.5 3.9 0 5.2" fill="none" stroke="#fff" stroke-width="1"/></svg>`;
const ROLE_ICON = { "Batsman": BAT_TENNIS, "Wicket-Keeper": "🧤", "All-Rounder": "⭐", "Bowler": "🎯" };
const FLAG = { India: "🇮🇳", "New Zealand": "🇳🇿", "South Africa": "🇿🇦", England: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", Australia: "🇦🇺", "West Indies": "🌴", Afghanistan: "🇦🇫", "Sri Lanka": "🇱🇰", Bangladesh: "🇧🇩", Zimbabwe: "🇿🇼", Ireland: "🇮🇪" };
const MAX_XI = 11, MAX_OVERSEAS_XI = 4;

const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------- seed ---------- */
function seed() {
  return {
    teams: [{ id: "mum", name: "Mumbai Blues", short: "MB", color: "#1a4fd6", owner: "Ronald Richards", purse: 120, captainId: "" }],
    players: [], fixtures: [],
  };
}

let db = JSON.parse(localStorage.getItem(KEY) || "null") || seed();
let session = JSON.parse(localStorage.getItem(SKEY) || "null") || { teamId: "mum", role: "Owner" };
const save = () => { localStorage.setItem(KEY, JSON.stringify(db)); localStorage.setItem(SKEY, JSON.stringify(session)); };
const state = { layout: "grid", role: "All", q: "", tab: "Squad" };

/* ---------- helpers ---------- */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const initials = (n) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const fmtDate = (d) => (d ? new Date(d + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");
const money = (n) => "₹" + (+n).toFixed(2).replace(/\.?0+$/, "") + " Cr";
const match = (...v) => !state.q || v.join(" ").toLowerCase().includes(state.q.toLowerCase());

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
  $("#teamBox").innerHTML = `<div class="crest">${esc(t.short)}</div><b class="tname">${esc(t.name)}</b>`;
  const nArch = db.players.filter((p) => p.teamId === t.id && p.archived).length;
  $("#tabs").innerHTML = TABS.map((x) =>
    `<button class="tab ${state.tab === x ? "active" : ""}" data-tab="${x}">${x}${x === "Archive" && nArch ? ` (${nArch})` : ""}</button>`).join("");
  $("#topRight").innerHTML = `<span class="pill" title="Purse remaining">${money(t.purse - spent(t.id))} left</span>
    <div class="seg" role="group" aria-label="Login as">
      <button data-role-sw="Owner" class="${session.role === "Owner" ? "on" : ""}">Owner</button>
      <button data-role-sw="Captain" class="${session.role === "Captain" ? "on" : ""}">Captain</button></div>`;
  const body = { Squad: squad, Matches: matches, Archive: archive, Team: teamTab }[state.tab](t);
  $("#content").innerHTML = (state.tab === "Squad" ? overview(t) : "") + `<section>${body}</section>`;
}

function purseBar(t) {
  const s = spent(t.id), pct = Math.min(100, (s / t.purse) * 100);
  return `<div class="bar"><i style="width:${pct}%" class="${pct > 90 ? "hot" : ""}"></i></div>
    <small>${money(s)} spent of ${money(t.purse)} · <b>${money(t.purse - s)} left</b></small>`;
}

function overview(t) {
  const up = db.fixtures.filter((f) => f.teamId === t.id && !f.result);
  const sp = spent(t.id), pct = Math.min(100, (sp / t.purse) * 100), xi = xiOf(t.id).length;
  return `<div class="strip">
    <div class="sp"><small>Purse left</small>
      <div class="big">${money(t.purse - sp)} <span>of ${money(t.purse)}</span></div>
      <div class="bar"><i style="width:${pct}%" class="${pct > 90 ? "hot" : ""}"></i></div></div>
    <div class="ss"><small>Players</small><div class="big">${squadOf(t.id).length}</div></div>
    <div class="ss"><small>Playing XI</small><div class="big">${xi}<span>/${MAX_XI}</span></div></div>
    <div class="ss"><small>Upcoming</small><div class="big">${up.length}</div></div>
  </div>`;
}

function teamTab(t) {
  const c = captainOf(t);
  return `<div class="toolbar"><h2 class="sec">Team</h2></div>
  <div class="tcard" style="--c:${esc(t.color)}"><div class="thead"><div class="crest">${esc(t.short)}</div><div><b>${esc(t.name)}</b><small>${squadOf(t.id).length} players</small></div></div>
    <div class="kv"><span>Owner</span><b>${esc(t.owner)}</b></div>
    <div class="kv"><span>Captain</span><b>${c ? esc(c.name) : "Not set"}</b></div>
    <div class="kv"><span>Playing XI</span><b>${xiOf(t.id).length}/${MAX_XI}</b></div>
    <div class="kv"><span>Purse</span><b>${money(t.purse)}</b></div>
    ${isOwner() ? `<div class="btns left"><button class="ghost" data-editteam="${t.id}">Edit team</button></div>` : ""}</div>
  <div class="foot"><button class="linkbtn" id="resetBtn">Reset all data</button></div>`;
}

function playerCard(p, t, archived, preview) {
  const acts = preview ? "" : archived
    ? (isOwner() ? `<button data-restore="${p.id}" title="Restore">↩</button><button data-del="${p.id}" title="Delete forever">🗑</button>` : "")
    : `<button data-xi="${p.id}" title="${p.xi ? "Remove from" : "Add to"} Playing XI">${p.xi ? "✅" : "➕"}</button>` +
      (isOwner() ? `<button data-cap="${p.id}" title="Make captain">©</button><button data-edit="${p.id}" title="Edit">✏️</button><button data-arch="${p.id}" title="Archive">📦</button>` : "");
  const parts = p.name.trim().split(/\s+/), first = parts.shift(), last = parts.join(" ");
  const isCap = t.captainId === p.id, hasNo = p.jersey !== "" && p.jersey != null;
  return `<div class="pcard ${p.xi ? "inxi" : ""}">
    ${hasNo ? `<span class="jno" aria-hidden="true">${esc(p.jersey)}</span>` : ""}
    <div class="info">
      <div class="tags">${isCap ? '<span class="tag cap">© Captain</span>' : ""}${p.xi ? '<span class="tag xi">Playing XI</span>' : ""}</div>
      <small>${esc(first)}</small><b>${esc(last || first)}</b>
      <div class="meta">${FLAG[p.country] || ""} ${esc(p.country)}${hasNo ? ` · #${esc(p.jersey)}` : ""}</div>
      <div class="row2"><span class="rolepill">${ROLE_ICON[p.role] || ""} ${esc(p.role)}</span><span class="price">${money(p.price)}</span></div>
      <div class="actions">${acts}</div>
    </div>
    <div class="photo">${p.photo ? `<img src="${p.photo}" alt="${esc(p.name)}">` : esc(initials(p.name))}</div></div>`;
}

function squad(t) {
  const all = squadOf(t.id);
  const list = all.filter((p) => (state.role === "All" || p.role === state.role) && match(p.name, p.country, p.role));
  const head = `<div class="sqhead"><h2 class="sec">Squad <span class="count">${all.length}</span></h2>
    <div class="rolechips">${["All", ...ROLES].map((r) => `<button class="rchip ${state.role === r ? "on" : ""}" data-rolechip="${r}">${r === "All" ? "All" : ROLE_ICON[r] + " " + r}</button>`).join("")}</div>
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
    ? `<div class="empty"><b>No players in this filter</b>Try another role.</div>`
    : `<div class="empty big-empty"><div class="eico">${BAT_TENNIS}</div><b>Your squad is empty</b>${isOwner() ? 'Add your first player to start building the team.<br><button class="primary" data-new style="margin-top:16px">Add first player</button>' : "The owner has not added any players yet."}</div>`;
  return head + (body || empty);
}

function archive(t) {
  const l = db.players.filter((p) => p.teamId === t.id && p.archived);
  return `<div class="toolbar"><h2 class="sec">Archived players</h2></div>` +
    (l.length ? `<div class="grid">${l.map((p) => playerCard(p, t, true)).join("")}</div>` : `<div class="empty"><b>Archive is empty</b>Archived players appear here.</div>`);
}

function matches(t) {
  const mine = db.fixtures.filter((f) => f.teamId === t.id && match(f.opponent, f.venue));
  const up = mine.filter((f) => !f.result).sort((a, b) => a.date.localeCompare(b.date));
  const done = mine.filter((f) => f.result).sort((a, b) => b.date.localeCompare(a.date));
  const del = (f) => (isOwner() ? `<button class="ghost danger" data-delfix="${f.id}">Delete</button>` : "");
  const info = (f) => `<div><b>vs ${esc(f.opponent)}</b><small>${esc(f.venue)} · ${fmtDate(f.date)}</small></div>`;
  return `<div class="toolbar"><h2 class="sec">Matches</h2>${isOwner() ? '<button class="primary" data-newfix>New Fixture</button>' : ""}</div>
  <div class="panel">${up.map((f) => `<div class="row">${info(f)}<div><button class="ghost" data-result="${f.id}">Add result</button> ${del(f)}</div></div>`).join("") +
    done.map((f) => `<div class="row">${info(f)}<div><span class="badge ${f.result === "Won" ? "w" : f.result === "Lost" ? "l" : ""}">${esc(f.result)}</span> ${del(f)}</div></div>`).join("") ||
    "<small>No matches yet. Click <b>New Fixture</b> to add one.</small>"}</div>`;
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
      <div><button type="button" class="ghost sm" id="pickPhoto">Add photo</button> <button type="button" class="ghost sm" id="rmPhoto">Remove</button></div>
      <input type="file" accept="image/*" id="photoIn" hidden></div>
    <label class="field">Full name *<input name="name" required maxlength="60" placeholder="e.g. Jasprit Bumrah" value="${esc(p.name)}"></label>
    <div class="two-f">
      <label class="field">Country *<input name="country" required maxlength="40" list="countries" value="${esc(p.country || "India")}"></label>
      <label class="field">Jersey no.<input name="jersey" type="number" min="0" max="99" value="${p.jersey ?? ""}"></label>
    </div>
    <datalist id="countries">${Object.keys(FLAG).map((c) => `<option value="${c}">`).join("")}</datalist>
    <div class="field">Role *<div class="chips">${ROLES.map((r) =>
      `<label class="chip"><input type="radio" name="role" value="${r}" ${r === role ? "checked" : ""}><span>${ROLE_ICON[r]} ${r}</span></label>`).join("")}</div></div>
    <label class="field">Price (₹ Cr) *<input name="price" type="number" min="0" max="${t.purse}" step="0.05" required placeholder="e.g. 8.5" value="${p.price ?? ""}"></label>
    <small class="hint" id="hint"></small>
    <div class="err" id="err" role="alert" hidden></div>`,
  (fd) => {
    const price = Math.round(parseFloat(fd.get("price")) * 100) / 100;
    const name = fd.get("name").trim(), jersey = fd.get("jersey");
    if (!name) return "Please enter the player's name.";
    if (!(price >= 0)) return "Enter a valid price.";
    if (price > left) return `Not enough purse. You have ${money(left)} left but this player costs ${money(price)}.`;
    if (jersey !== "" && db.players.some((x) => x.teamId === t.id && x.id !== p.id && !x.archived && String(x.jersey) === String(+jersey)))
      return `Jersey #${+jersey} is already taken in your squad.`;
    const data = { name, country: fd.get("country").trim(), role: fd.get("role"), price, teamId: t.id,
      jersey: jersey === "" ? "" : +jersey, photo, season: p.season || "2025" };
    if (p.id) Object.assign(db.players.find((x) => x.id === p.id), data);
    else db.players.push({ id: uid(), archived: false, xi: false, ...data });
  }, { saveLabel: p.id ? "Save changes" : "Add Player", again: p.id ? null : () => playerForm() });

  const m = $("#modal");
  const refresh = () => {
    const fd = new FormData(m), price = parseFloat(fd.get("price")) || 0, nm = (fd.get("name") || "").trim();
    $("#pvPhoto").innerHTML = photo ? `<img src="${photo}" alt="">` : esc(nm ? initials(nm) : "?");
    $("#rmPhoto").hidden = !photo;
    $("#hint").innerHTML = `Purse left: ${money(left)} → after: <b class="${left - price < 0 ? "neg" : "pos2"}">${money(left - price)}</b>`;
  };
  m.oninput = refresh;
  $("#pickPhoto").onclick = () => $("#photoIn").click();
  $("#rmPhoto").onclick = () => { photo = ""; $("#photoIn").value = ""; refresh(); };
  $("#photoIn").onchange = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const img = new Image();
    img.onload = () => { // downscale to keep localStorage small
      const k = 240 / Math.max(img.width, img.height, 240), cv = document.createElement("canvas");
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
  let ownerPhoto = t.ownerPhoto || "";
  openModal(`<h2>Edit Team</h2>
    <div class="upl"><div class="photo lg" id="opv"></div><div><b>Owner photo</b><br><button type="button" class="ghost sm" id="opick">Add photo</button> <button type="button" class="ghost sm" id="orm">Remove</button></div><input type="file" accept="image/*" id="ofile" hidden></div>
    <label class="field">Team name<input name="name" required maxlength="40" value="${esc(t.name)}"></label>
    <label class="field">Short code (2-4 letters)<input name="short" required maxlength="4" value="${esc(t.short)}"></label>
    <label class="field">Owner<input name="owner" required maxlength="60" value="${esc(t.owner)}"></label>
    <label class="field">Purse (₹ Cr)<input name="purse" type="number" min="1" max="1000" step="1" required value="${t.purse ?? 120}"></label>
    <label class="field">Team colour<input name="color" type="color" value="${esc(t.color || "#1a4fd6")}"></label>
    ${`<label class="field">Captain<select name="cap"><option value="">— none —</option>${sq.map((p) => `<option value="${p.id}" ${p.id === t.captainId ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>`}`,
    (fd) => {
      const purse = parseFloat(fd.get("purse"));
      if (t.id && purse < spent(t.id)) { alert(`Purse cannot be lower than the amount already spent (${money(spent(t.id))}).`); return false; }
      const data = { name: fd.get("name").trim(), short: fd.get("short").trim().toUpperCase(), owner: fd.get("owner").trim(), purse, color: fd.get("color") };
      Object.assign(team(t.id), data, { captainId: fd.get("cap") || "", ownerPhoto });
    });
  const show = () => { $("#opv").innerHTML = ownerPhoto ? `<img src="${ownerPhoto}" alt="">` : esc(initials($("#modal").owner.value || t.owner || "O")); $("#orm").hidden = !ownerPhoto; };
  $("#opick").onclick = () => $("#ofile").click();
  $("#orm").onclick = () => { ownerPhoto = ""; $("#ofile").value = ""; show(); };
  $("#ofile").onchange = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const img = new Image();
    img.onload = () => { // downscale to keep localStorage small
      const k = 240 / Math.max(img.width, img.height, 240), cv = document.createElement("canvas");
      cv.width = img.width * k; cv.height = img.height * k;
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      ownerPhoto = cv.toDataURL("image/jpeg", 0.8); URL.revokeObjectURL(img.src); show();
    };
    img.src = URL.createObjectURL(file);
  };
  $("#modal").oninput = show;
  show();
}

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
  if (d.cap) { if (needOwner()) return; T.captainId = d.cap; save(); return render(); }
  if (d.xi) {
    const p = P(d.xi);
    if (!p.xi) {
      const xi = xiOf(T.id);
      if (xi.length >= MAX_XI) return alert(`Playing XI already has ${MAX_XI} players.`);
      if (p.country !== "India" && xi.filter((x) => x.country !== "India").length >= MAX_OVERSEAS_XI) return alert(`Max ${MAX_OVERSEAS_XI} overseas players allowed in the XI.`);
    }
    p.xi = !p.xi; save(); return render();
  }
  if ("newfix" in d) return openModal(`<h2>New Fixture</h2>
    <label class="field">Opponent<input name="opponent" required maxlength="60"></label>
    <label class="field">Date<input name="date" type="date" required></label>
    <label class="field">Venue<input name="venue" required maxlength="80"></label>`,
    (fd) => db.fixtures.push({ id: uid(), teamId: T.id, opponent: fd.get("opponent").trim(), date: fd.get("date"), venue: fd.get("venue").trim(), result: "" }));
  if (d.result) return openModal(`<h2>Match Result</h2>
    <label class="field">Result<select name="r"><option>Won</option><option>Lost</option><option>Draw</option><option>No Result</option></select></label>`,
    (fd) => { db.fixtures.find((f) => f.id === d.result).result = fd.get("r"); });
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
