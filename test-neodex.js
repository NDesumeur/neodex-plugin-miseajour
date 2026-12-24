// lancé par le test « local » de NeoDex : les trois pages de Mise à jour (menu de gauche), rien ne déborde, et le retour en arrière s'explique dans une copie de développement
module.exports = async ({ pj, sleep }) => {
  let ok = false; for (let i = 0; i < 20 && !(ok = await pj(`!!document.querySelector('.muRows')`)); i++) await sleep(300);
  if (!ok) throw new Error('page vide');
  await sleep(800); const seen = [];
  for (let i = 0; i < 3; i++) {
    const r = await pj(`(() => { document.querySelectorAll('.smSide .smLink')[${i}].click(); return { on: [...document.querySelectorAll('.muPage')].findIndex(p => p.classList.contains('on')), over: [...document.querySelectorAll('.smMain *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).length }; })()`);
    if (r.on !== i || r.over) throw new Error('page ' + i + ' : ' + JSON.stringify(r)); seen.push(r.on); await sleep(800);
  }
  const back = await pj(`document.querySelector('.muBack').textContent`);
  if (!/développement|development/.test(back)) throw new Error('retour en arrière : ' + back);
  return seen.length + ' pages, versions précédentes : copie de développement, refus expliqué';
};
