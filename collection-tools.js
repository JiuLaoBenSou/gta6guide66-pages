// Mirror manual checklist progress without writing to the player's 100% checklist.
(() => {
  const links = document.querySelectorAll('.ct-board [data-goal], .ct-value');
  if (!links.length) return;
  const setSizes = [["vice-city-flamingos", 24], ["vice-city-narcos", 24], ["vice-city-manatees", 24], ["vice-city-club-de-futbol", 30], ["liberty-city-swingers", 24], ["liberty-city-penetrators", 24], ["liberty-city-wrath", 24], ["los-santos-corkers", 24], ["los-santos-panic", 24], ["los-santos-pounders", 24], ["backyard-wrestling", 12], ["americas-next-top-hooker", 24], ["delights-dancers", 18], ["jack-of-hearts-dancers", 36], ["nine1nine-dancers", 36], ["the-legends-of-ratface", 36], ["right-wing-americas-hero", 36], ["ed-comics-universe", 36]];
  function draw() {
    for (const link of links) {
      const group = link.dataset.goal;
      let saved;
      try { saved = JSON.parse(localStorage.getItem('gta6-guides:reader:v1:' + group)); } catch { continue; }
      const done = new Set(Array.isArray(saved?.done) ? saved.done : []);
      const value = group === 'cards' ? setSizes.filter(([name,n]) =>
        Array.from({length:n}, (_,i) => name + '-card-' + (i+1)).every(id => done.has(id))).length : done.size;
      const counter = link.querySelector('b') || link;
      const goal = Number(counter.dataset.target ||= counter.textContent);
      counter.textContent = (value >= goal ? '✓ ' : '') + value + ' / ' + goal;
      link.closest('a').style.setProperty('--ct-progress', Math.min(100,100*value/goal) + '%');
    }
  }
  window.addEventListener('storage',draw);
  window.addEventListener('pageshow',draw);
  draw();
})();