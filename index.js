// Mise à jour : la version de NeoDex, la recherche de mises à jour et les plugins à mettre à jour.
// Plugin système : il utilise le pont de NeoDex (neo) pour lire la version et lancer la mise à jour ; NeoDex ne l'ouvre que s'il est signé.
export default async function (ctx) {
  const view = ctx.view;
  if (!ctx.host) { view.textContent = "Ce plugin doit être approuvé par NeoDex pour s'ouvrir."; return; }
  const { el, toast, newTab, pixIcon, PIX } = ctx.host;
  ctx.host.addStyle(`.muPage{display:none;flex-direction:column;gap:14px;max-width:1300px} .muPage.on{display:flex}
.muHero{display:flex;gap:26px;align-items:center;flex-wrap:wrap;padding:28px 30px;background:color-mix(in srgb,var(--magenta) 12%,var(--win));box-shadow:inset 0 0 0 3px var(--magenta)} .muHero img{width:96px;height:96px;image-rendering:pixelated} .muHero>div{flex:1 1 300px;min-width:0}
.muVer{font:26px/1.4 var(--title);color:var(--shell)} .muHero .hint{font-size:18px} .muOk{color:#7fe08a} .muNew{color:#ffd166}
.muRows{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px} .muRows>div{padding:16px 18px;background:var(--win);box-shadow:inset 0 0 0 3px var(--line);font:16px var(--text);color:var(--muted)} .muRows b{display:block;font:600 18px/1.4 var(--text);color:var(--shell)}
.muHero .muAct{margin-top:16px} .muAct{display:flex;gap:12px;flex-wrap:wrap;align-items:center} .muAct .btn{margin:0} .muProg{height:18px;background:var(--field);box-shadow:inset 0 0 0 3px var(--line);width:100%} .muProg i{display:block;height:100%;background:var(--magenta);width:0}
.muList,.muVers,.muBack{display:flex;flex-direction:column;gap:10px} .muLine{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:14px 18px;background:var(--win);box-shadow:inset 0 0 0 3px var(--line);font:18px var(--text);color:var(--shell)} .muLine .btn{margin:0} .muList>.btn{align-self:flex-start}`);
  const btn = (label, run, main) => { const b = el('button', 'btn px' + (main ? ' main' : ''), label); b.onclick = () => Promise.resolve(run(b)).catch(e => toast(String(e.message || e).replace(/^.*Error: /, ''), true)); return b; };
  const link = (label, pix, on, run, extra = '', cls = '') => { const b = el('button', 'smLink' + (on ? ' on' : '') + (cls ? ' ' + cls : '')); b.innerHTML = pix && PIX[pix] ? pixIcon(PIX[pix]) : ''; b.append(el('span', '', label)); if (extra !== '') b.append(el('i', '', String(extra))); if (on) b.setAttribute('aria-current', 'true'); b.onclick = run; return b; };  // une ligne du menu de gauche, comme dans NeoDex
  const nav = el('nav', 'smSide'), wrap = el('div', 'smMain'), lay = el('div', 'smLay'); nav.setAttribute('aria-label', 'Mise à jour'); lay.append(nav, wrap); view.replaceChildren(lay);
  let page = 'neodex', nPlug = '', openBack = () => {};
  function menu() {
    nav.replaceChildren(el('h1', 'smT', 'Mise à jour'), ...[['neodex', 'NeoDex', 'mHome'], ['plugins', 'Plugins', 'mPlug', nPlug], ['avant', 'Versions précédentes', 'mClock']].map(([k, n, ic, x]) => link(n, ic, page === k, () => { page = k; menu(); if (k === 'avant') openBack(); }, x || '', x ? 'dot' : '')),
      link('Notes de version', 'mList', false, () => newTab('https://github.com/NDesumeur/neodex-releases/releases')));
    wrap.querySelectorAll('.muPage').forEach(p => p.classList.toggle('on', p.dataset.p === page));
  }
  async function draw() {
    const info = await neo.appInfo().catch(() => ({ version: '?', packaged: false }));
    const upd = info.packaged ? await neo.appUpdateState().catch(() => null) : null;
    const hero = el('div', 'muHero'), img = el('img'); img.src = ctx.icon; img.alt = '';
    const t = el('div'), ver = el('div', 'muVer', 'NeoDex ' + info.version), st = el('div', 'hint', '');
    const rows = el('div', 'muRows');
    for (const [k, v] of [['Version', info.version], ['Moteur', 'Electron ' + (info.electron || '?')], ['Installation', info.packaged ? 'installée : mises à jour automatiques' : 'copie de développement']]) { const c = el('div', '', k); c.append(el('b', '', v)); rows.append(c); }
    const act = el('div', 'muAct'), plug = el('div', 'muList'), plugT = el('div', 'hint', 'Recherche des mises à jour des plugins…');
    t.append(ver, st, act); hero.append(img, t);
    // revenir en arrière : la liste des versions signées plus anciennes, lue au clic ; la version choisie s'installe comme une mise à jour
    const back = el('div', 'muBack');
    let backAt = 0;
    async function backList() {
      if (Date.now() - backAt < 6e4) return; backAt = Date.now();
      if (!neo.appVersions) return toast('Cette version de NeoDex ne sait pas encore revenir en arrière : il faut NeoDex 3.4.2 ou plus récent.', true);
      back.replaceChildren(el('div', 'hint', 'Lecture des versions…'));
      try {
        const r = await neo.appVersions();
        if (r.state === 'dev') { back.replaceChildren(el('div', 'hint', 'Copie de développement : le retour en arrière ne marche que dans NeoDex installé.')); return; }
        const vers = el('div', 'muVers');
        for (const x of r.list) {
          const row = el('div', 'muLine'), go = btn('Revenir à ' + x.version, () => rollback(x.version));
          row.append(el('span', '', 'NeoDex ' + x.version + (x.date ? ' · ' + new Date(x.date).toLocaleDateString() : '')), go); vers.append(row);
        }
        back.replaceChildren(el('div', 'hint', r.list.length ? 'Si la version ' + r.current + ' te pose un problème : NeoDex télécharge la version choisie (signée, vérifiée comme une mise à jour), se ferme et redémarre dessus. Tes données et tes plugins sont gardés.' : 'Aucune version plus ancienne disponible.'), vers);
      } catch (e) { back.replaceChildren(el('div', 'hint', 'Liste impossible : ' + String(e.message || e).replace(/^.*Error: /, ''))); }
    }
    async function rollback(v) {
      if (!confirm(ctx.host.t ? ctx.host.t('NeoDex va revenir à la version') + ' ' + v + ctx.host.t(', se fermer et redémarrer. Tes données et tes plugins sont gardés. Pour retrouver la dernière version plus tard : « Vérifier les mises à jour ». Continuer ?') : 'NeoDex va revenir à la version ' + v + ', se fermer et redémarrer. Tes données et tes plugins sont gardés. Pour retrouver la dernière version plus tard : « Vérifier les mises à jour ». Continuer ?')) return;
      const u = await neo.appRollback(v); showUpd(u);
    }
    const showUpd = u => {
      act.replaceChildren();
      if (u?.state === 'available') { st.textContent = 'NeoDex ' + u.version + ' est disponible.'; st.className = 'hint muNew'; act.append(btn('Télécharger et redémarrer', b => { b.disabled = true; return neo.appInstallUpdate(); }, true)); }
      else if (u?.state === 'downloading') { st.textContent = 'Téléchargement : ' + (u.percent || 0) + ' %'; const g = el('div', 'muProg'), i = el('i'); i.style.width = (u.percent || 0) + '%'; g.append(i); act.append(g); }
      else if (u?.state === 'ready') st.textContent = 'Prête : redémarrage…';
      else if (u?.state === 'error') { st.textContent = 'Mise à jour impossible : ' + (u.message || 'réseau indisponible'); act.append(btn('Réessayer', check, true)); }
      else { st.textContent = info.packaged ? 'Dernière vérification : à l\'instant ou au lancement.' : 'Version de développement : pas de mise à jour automatique.'; st.className = 'hint'; }
      if (!act.children.length || u?.state === 'none') act.append(btn('Vérifier les mises à jour', check, !u || u.state !== 'available'));
      if (u?.rollback && u.state === 'downloading') st.textContent = 'Retour à la version ' + u.version + ' : ' + (u.percent || 0) + ' %';
    };
    async function check() {
      st.textContent = 'Recherche en cours…'; const r = await neo.appCheckUpdate();
      if (r.state === 'none') { st.textContent = 'NeoDex est à jour (' + r.version + ').'; st.className = 'hint muOk'; } else if (r.state === 'dev') st.textContent = 'Version de développement : pas de mise à jour automatique.'; else showUpd(r);
      plugins();
    }
    async function plugins() {
      plug.replaceChildren();
      try {
        const list = await neo.pluginsList(), d = await neo.pluginsDiscover(), up = d.approved.filter(a => list.find(p => p.id === a.id && a.version.localeCompare(p.version, 'en', { numeric: true }) > 0));
        nPlug = up.length || ''; menu();
        plugT.textContent = up.length ? up.length + ' plugin(s) à mettre à jour' : 'Tous tes plugins sont à jour.';
        for (const a of up) { const r = el('div', 'muLine'); r.append(el('span', '', a.name), el('span', 'hint', list.find(p => p.id === a.id).version + ' → ' + a.version)); plug.append(r); }
        if (up.length) plug.append(btn('Ouvrir NeoStore', () => newTab('neodex:store'), true));
      } catch { plugT.textContent = 'Plugins : catalogue indisponible.'; }
    }
    showUpd(upd); if (upd?.state === 'available' || upd?.state === 'error' || !info.packaged) { /* déjà affiché */ }
    const pg = (k, title, ...kids) => { const p = el('div', 'muPage'); p.dataset.p = k; p.append(el('h1', 'smT', title), ...kids); return p; };
    wrap.replaceChildren(pg('neodex', 'NeoDex', hero, rows), pg('plugins', 'Plugins', plugT, plug), pg('avant', 'Versions précédentes', back));
    openBack = backList; menu(); if (page === 'avant') backList(); plugins();
  }
  const off = neo.onAppUpdate?.(u => { if (view.isConnected) draw(); });
  ctx.onOpen(draw);
  ctx.onClose?.(() => { try { off?.(); } catch {} });
}
