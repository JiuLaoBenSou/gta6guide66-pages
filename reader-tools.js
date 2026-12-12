// Keep the published article and its deep links usable without JavaScript.
(() => {
  const route = location.pathname.match(/^\/(?:(zh-hans|zh-hant|es-es|es|pt-br|ko|it|de|fr|pl|ja|tr|ru)\/)?(collectibles\/(?:cocaine-flamingos|card-sets|underwater-discoveries)|campaign\/chapter-[0-5]|100-percent-completion)(?:\/(?:index\.html)?)?$/);
  if (!route) return;
  const lang = route[1] || 'en';
  const path = '/' + route[2] + '/';
  const chapter = path.startsWith('/campaign/');
  const prologue = chapter && path.endsWith('-0/');
  const birds = path.endsWith('/cocaine-flamingos/');
  const cards = path.endsWith('/card-sets/');
  const dives = path.endsWith('/underwater-discoveries/');
  const table = cards || path.startsWith('/100-percent');
  const group = chapter ? route[2].split('/')[1] : birds ? 'flamingos' : cards ? 'cards' : dives ? 'dives' : 'completion';
  const body = document.querySelector('main .article-body');
  const list = birds ? body?.querySelector('#all-125-flamingos')?.parentElement : dives ? body?.querySelector('#all-underwater-discoveries')?.parentElement : body;
  if (!list || body.classList.contains('rt-active')) return;
  const nav = list.querySelector(birds ? 'nav.jump' : 'nav');
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  // Shared controls: progress, search, filters, tasks, unfinished, spoiler,
  // all, goal, full, clear, no results, reveal, next, complete, storage, memory, undo, mark, done, found.
  const translations = {
    en: 'Progress|Number or keyword|Filters|Tasks|Unfinished|Hide spoilers|All areas|Story · 100|All 125|Clear filters|No results|Show next task|Next|All done|Saved on this device|Session only|Undo|Mark complete|Done|Found',
    'zh-hans': '清单进度|搜编号或关键词|筛选|本章目录|只看未完成|隐藏后续任务|全部地区|达标 100|全收集 125|清除筛选|没有匹配项|显示下一项任务|继续|全部完成|进度保存在本机|进度仅本次有效|撤销|标为完成|已完成|找到了',
    'zh-hant': '清單進度|搜尋編號或關鍵字|篩選|本章目錄|只看未完成|隱藏後續任務|全部地區|達標 100|全收集 125|清除篩選|無相符項目|顯示下一項任務|繼續|全部完成|進度儲存於本機|僅限本次瀏覽|復原|標為完成|已完成|找到了',
    es: 'Progreso|Número o palabra clave|Filtros|Misiones|Solo pendientes|Ocultar misiones futuras|Todas las zonas|Historia · 100|Los 125|Quitar filtros|Sin resultados|Ver la siguiente misión|Seguir|Todo listo|Guardado en este dispositivo|Solo esta sesión|Deshacer|Marcar como completado|Hecho|Encontrado',
    'pt-br': 'Progresso|Número ou palavra-chave|Filtros|Missões|Só pendentes|Ocultar próximas missões|Todas as áreas|História · 100|Todos os 125|Limpar filtros|Sem resultados|Mostrar próxima missão|Seguir|Concluído|Salvo neste dispositivo|Só nesta sessão|Desfazer|Marcar como concluído|Feito|Encontrei',
    it: 'Progressi|Numero o parola chiave|Filtri|Missioni|Da completare|Nascondi le prossime missioni|Tutte le zone|Storia · 100|Tutti e 125|Azzera filtri|Nessun risultato|Mostra la prossima missione|Avanti|Finito|Salvato su questo dispositivo|Solo questa sessione|Annulla|Segna come completato|Fatto|Trovato',
    ko: '진행 상황|번호 또는 키워드|필터|임무|미완료만 보기|다음 임무 숨기기|모든 지역|스토리 100개|전체 125개|필터 해제|검색 결과 없음|다음 임무 표시|계속|모두 완료|이 기기에 저장됨|이번 세션만 유지|취소|완료로 표시|완료|발견',
    ru: 'Прогресс|Номер или ключевое слово|Фильтры|Задания|Только незавершённые|Скрыть следующие задания|Все районы|Сюжет · 100|Все 125|Сбросить фильтры|Нет результатов|Показать следующее задание|Далее|Готово|Сохранено на устройстве|Только на этот сеанс|Отменить|Отметить как выполненное|Готово|Нашёл',
    de: 'Fortschritt|Nummer oder Suchbegriff|Filter|Missionen|Nur offene|Spätere Missionen ausblenden|Alle Gebiete|Story · 100|Alle 125|Filter löschen|Keine Treffer|Nächste Mission anzeigen|Weiter|Fertig|Auf diesem Gerät gespeichert|Nur für diese Sitzung|Rückgängig|Als erledigt markieren|Erledigt|Gefunden',
    fr: 'Progression|Numéro ou mot-clé|Filtres|Missions|À terminer|Masquer les missions suivantes|Toutes les zones|Histoire · 100|Les 125|Effacer les filtres|Aucun résultat|Afficher la mission suivante|Suite|Terminé|Enregistré sur cet appareil|Session en cours uniquement|Annuler|Marquer comme terminé|Fait|Trouvé',
    pl: 'Postęp|Numer lub słowo kluczowe|Filtry|Misje|Tylko nieukończone|Ukryj kolejne misje|Wszystkie obszary|Fabuła · 100|Wszystkie 125|Wyczyść filtry|Brak wyników|Pokaż następną misję|Dalej|Gotowe|Zapisano na tym urządzeniu|Tylko ta sesja|Cofnij|Oznacz jako ukończone|Gotowe|Znalezione',
    ja: '進行状況|番号・キーワードで検索|絞り込み|目次|未完了のみ|先のミッションを隠す|全地域|達成 100体|全125体|絞り込み解除|該当なし|次のミッションを表示|続き|全て完了|この端末に保存|今回のみ有効|元に戻す|完了にする|完了|発見',
    tr: 'İlerleme|Numara veya anahtar sözcük|Filtreler|Görevler|Yalnızca eksikler|Sonraki görevleri gizle|Tüm bölgeler|Hikâye · 100|Tümü 125|Filtreleri temizle|Sonuç yok|Sonraki görevi göster|Devam|Bitti|Bu cihaza kaydedildi|Yalnızca bu oturum|Geri al|Tamamlandı olarak işaretle|Bitti|Buldum'
  };
  const [progress, search, filters, tasks, unfinished, spoilers, all, story, full, reset, noResults, reveal, go, complete, onDevice, temporary, undo, markLabel, checked, found] =
    translations[lang === 'es-es' ? 'es' : lang].split('|');
  const selector = birds ? 'li[id^="flamingo-stop-"]' : dives ? 'ol[start] > li' :
    cards ? 'tr.card-location' : table ? '.completion-table tbody tr' :
    prologue ? 'section#prologue' : 'section.mission-guide[id]';
  const rows = [...list.querySelectorAll(selector)].map((node, index) => {
    const heading = node.querySelector(table ? 'th' : chapter ? 'h2' : 'strong') || (prologue ? make('strong', '', document.querySelector('h1').textContent) : null);
    const region = birds || dives ? node.parentElement.previousElementSibling : null;
    const county = region?.textContent.split('·')[0].trim() || '';
    const anchor = chapter && !prologue ? nav?.querySelector('a[href="#' + node.id + '"]') : null;
    const section = table ? node.closest(cards ? 'details' : 'section') : null;
    const id = cards ? heading?.id : dives ? 'dive-stop-' + (index + 1) : table ? 'completion-item-' + (index + 1) : node.id;
    const title = heading?.textContent.trim() || '';
    const text = normalize([county, section?.firstElementChild?.textContent || '', id, node.textContent].join(' '));
    return { node, index, heading, region, county, anchor, text, id, number: index + 1, title, section };
  });
  if (!rows.length || rows.some(row => !row.heading || !row.id || (chapter && !prologue && !row.anchor))) return;
  const byId = new Map(rows.map(row => [row.id, row]));
  const regions = new Set(rows.map(row => row.region).filter(Boolean));
  const storageKey = 'gta6-guides:reader:v1:' + group;
  let local = true;
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { local = false; }
  const done = new Set(Array.isArray(saved?.done) ? saved.done.filter(id => byId.has(id)) : []);
  let target = birds && saved?.target !== 125 ? 100 : rows.length;
  let cursor = byId.get(saved?.next)?.index ?? 0;
  const next = () => rows.find(row => row.index >= cursor && !done.has(row.id)) || rows.find(row => !done.has(row.id));
  function make(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function button(cls, text, action) {
    const el = make('button', cls, text);
    el.type = 'button';
    el.addEventListener('click', action);
    return el;
  }
  const bar = make('div', 'rt-bar');
  const score = make('strong', 'rt-score');
  const resume = button('rt-next', '', () => {
    const pending = next();
    if (pending) jumpTo(pending);
  });
  const meter = make('progress', 'rt-meter');
  meter.setAttribute('aria-label', progress);
  const panel = make('div', 'rt-panel');
  const input = make('input', 'rt-input');
  input.type = 'search';
  input.placeholder = search;
  input.setAttribute('aria-label', input.placeholder);
  const tools = button('rt-tools', chapter ? tasks : filters, () => {
    if (chapter && !prologue) {
      clearFilters();
      render();
      directory.open = true;
    }
    panel.scrollIntoView({ block: 'start' });
    if (!chapter) input.focus({ preventScroll: true });
    else directory.querySelector('summary').focus({ preventScroll: true });
  });
  bar.append(score, resume, tools, meter);
  const controls = make('div', 'rt-controls');
  const filter = make('input', 'rt-filter');
  filter.type = 'checkbox';
  filter.checked = chapter && saved?.spoilers === true;
  const label = make('label', 'rt-toggle');
  label.append(filter, chapter ? spoilers : unfinished);
  const counties = make('select', 'rt-region');
  const goals = make('div', 'rt-goals');
  const counter = make('span', 'rt-counter');
  const storage = make('span', 'rt-storage');
  const hint = make('div', 'rt-hint');
  counter.setAttribute('aria-live', 'polite');
  hint.append(counter, storage);
  if (birds) {
    counties.setAttribute('aria-label', filters);
    counties.add(new Option(all, ''));
    for (const county of new Set(rows.map(row => row.county))) counties.add(new Option(county, county));
    for (const n of [100, 125]) {
      goals.append(button('rt-goal', n === 100 ? story : full, () => {
        target = n;
        save();
        render();
      }));
    }
    controls.append(goals, counties, label);
    for (const link of nav?.querySelectorAll('a') || []) if ([...regions].some(r => '#' + r.id === link.hash)) link.hidden = true;
  } else controls.append(label);
  const directory = make('details', 'rt-directory');
  const summary = make('summary', 'rt-summary', tasks);
  const empty = make('div', 'rt-empty');
  const resetSearch = button('rt-clear', reset, () => {
    clearFilters();
    render();
  });
  hint.insertBefore(resetSearch, storage);
  const clear = button('rt-clear', reset, () => {
    clearFilters();
    render();
    input.focus();
  });
  empty.append(noResults + ' ', clear);
  panel.append(input, controls, hint, empty);
  if (!chapter || prologue) {
    body.prepend(bar, panel);
    if (prologue) {
      panel.hidden = true;
      tools.hidden = true;
    }
  } else {
    nav.before(bar, panel);
    directory.append(summary, nav);
    panel.append(directory);
    nav.classList.add('rt-nav');
  }
  body.classList.add('rt-active');
  const unlock = button('rt-reveal', reveal, () => {
    const hidden = rows.find(row => row.locked);
    if (hidden) jumpTo(hidden);
  });
  if (chapter && !prologue) rows.at(-1).node.after(unlock);
  const sections = new Set(rows.map(row => row.section).filter(Boolean));
  for (const region of regions) region.nextElementSibling.classList.add('rt-stops');
  let filteringCards = false;
  const expanded = new Set();
  let revealed = -1;
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        done: [...done], next: next()?.id || '', target, spoilers: chapter && filter.checked,
        total: rows.length, path, updated: Date.now()
      }));
      local = true;
    } catch { local = false; }
  }
  function clearFilters() {
    input.value = '';
    counties.value = '';
    if (!chapter) filter.checked = false;
  }
  function jumpTo(row) {
    clearFilters();
    directory.open = false;
    if (chapter) revealed = Math.max(revealed, row.index);
    render();
    if (cards) row.section.open = true;
    row.node.scrollIntoView({ block: 'start' });
    row.node.focus({ preventScroll: true });
  }
  for (const row of rows) {
    const { node, heading, id, number } = row;
    node.classList.add('rt-item');
    node.tabIndex = -1;
    if (!node.id && !cards) node.id = id;
    const mark = button('rt-mark', '', () => {
      if (done.delete(id)) cursor = row.index;
      else {
        done.add(id);
        cursor = (row.index + 1) % rows.length;
      }
      save();
      render();
      if (node.hidden) {
        const after = rows.find(item => item.index > row.index && !item.node.hidden);
        (after?.mark || (empty.hidden ? input : clear)).focus();
      }
    });
    row.mark = mark;
    const line = make('div', 'rt-line');
    const num = make('span', 'rt-num', '#' + String(number).padStart(birds ? 3 : 2, '0'));
    if (table) {
      line.append(num, mark);
      line.classList.add('rt-cell');
      heading.append(line);
      continue;
    }
    node.prepend(line);
    line.append(num, heading, mark);
    if (birds || dives) {
      const desc = line.nextSibling;
      if (desc?.nodeType === Node.TEXT_NODE) desc.textContent = desc.textContent.replace(/^\s*·\s*/, '');
    } else if (row.anchor) {
      row.anchor.addEventListener('click', () => {
        directory.open = false;
        clearFilters();
        render();
      });
    }
  }
  function render() {
    const pending = next();
    const goalReached = done.size >= target;
    score.textContent = (goalReached ? '✓ ' : '') + done.size + ' / ' + target;
    meter.max = target;
    meter.value = Math.min(done.size, target);
    resume.disabled = !pending;
    resume.textContent = pending ? go + ' ' + '#' + pending.number + ' →' : complete;
    storage.textContent = local ? onDevice : temporary;
    if (birds) {
      goals.children[0].setAttribute('aria-pressed', target === 100);
      goals.children[1].setAttribute('aria-pressed', target === 125);
    }
    const query = normalize(input.value);
    const numeric = query.match(!chapter ? /^(?:第|火烈鸟|紅鶴|flamingo)?(\d{1,3})(?:只火烈鸟|隻紅鶴|只|号|號|番|번)?$/ : /^(?:第)?(\d{1,2})(?:项|个任务)?$/);
    const openThrough = Math.max(revealed, pending?.index ?? rows.length);
    let count = 0;
    for (const row of rows) {
      const has = done.has(row.id);
      const match = numeric ? row.number === Number(numeric[1]) : row.text.includes(query);
      row.locked = chapter && filter.checked && !has && row.index > openThrough;
      row.node.hidden = !match || row.locked || (!chapter && (filter.checked && has || counties.value && counties.value !== row.county));
      if (cards) {
        // Keep pickup illustrations attached to the correct card.
        let detail = row.node.nextElementSibling;
        while (detail && !detail.classList.contains('card-location')) {
          detail.hidden = row.node.hidden;
          detail = detail.nextElementSibling;
        }
      }
      if (row.anchor) {
        row.anchor.parentElement.hidden = row.node.hidden;
        row.anchor.classList.toggle('rt-done', has);
      }
      if (!row.node.hidden) count++;
      row.node.classList.toggle('rt-done', has);
      row.node.classList.toggle('rt-current', row === pending);
      if (row.done === has) continue;
      row.done = has;
      row.mark.setAttribute('aria-pressed', has);
      const action = has ? undo : markLabel;
      row.mark.setAttribute('aria-label', action + ' #' + row.number + ' ' + row.title);
      row.mark.textContent = has ? '✓ ' + checked : '+ ' + (chapter || table && !cards ? checked : found);
    }
    for (const region of regions) {
      region.hidden = !rows.some(row => row.region === region && !row.node.hidden);
      region.nextElementSibling.hidden = region.hidden;
    }
    const filtering = Boolean(query || counties.value || filter.checked);
    if (table) {
      if (cards && filtering && !filteringCards) {
        expanded.clear();
        for (const section of sections) if (section.open) expanded.add(section);
      }
      for (const section of sections) {
        section.hidden = !rows.some(row => row.section === section && !row.node.hidden);
        if (cards && filtering) section.open = !section.hidden;
        else if (cards && filteringCards) section.open = expanded.has(section);
      }
      filteringCards = filtering;
      for (const item of body.children) {
        if (item === bar || item === panel) continue;
        if (sections.has(item)) break;
        item.hidden = filtering;
      }
    } else if (birds || dives) {
      for (const item of body.children) {
        if (item === bar || item === panel) continue;
        if (item === list) break;
        item.hidden = filtering;
      }
      for (const item of list.children) {
        if (regions.has(item)) break;
        item.hidden = filtering;
      }
    } else {
      unlock.hidden = Boolean(query) || !rows.some(row => row.locked);
      directory.hidden = !count;
    }
    empty.hidden = count > 0;
    resetSearch.hidden = !count || !(query || counties.value || !chapter && filter.checked);
    counter.textContent = count + ' / ' + rows.length;
  }
  function followHash() {
    const dest = document.getElementById(location.hash.slice(1));
    if (!dest || !body.contains(dest)) return;
    const row = byId.get(dest.id) || byId.get(dest.closest('.rt-item')?.id);
    if (row) jumpTo(row);
    else {
      clearFilters();
      render();
      dest.scrollIntoView({ block: 'start' });
    }
  }
  input.addEventListener('input', () => {
    directory.open = false;
    render();
  });
  filter.addEventListener('change', () => {
    revealed = -1;
    if (chapter) save();
    render();
  });
  counties.addEventListener('change', render);
  // An open tab in another language can complete an item from the same checklist.
  window.addEventListener('storage', event => {
    if (event.key !== storageKey) return;
    let other;
    try { other = JSON.parse(event.newValue); } catch { return; }
    done.clear();
    if (Array.isArray(other?.done)) for (const id of other.done) if (byId.has(id)) done.add(id);
    target = birds && other?.target !== 125 ? 100 : rows.length;
    cursor = byId.get(other?.next)?.index ?? 0;
    if (chapter) filter.checked = other?.spoilers === true;
    render();
  });
  window.addEventListener('hashchange', followHash);
  render();
  followHash();
})();
