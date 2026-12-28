(() => {
  const search = document.getElementById('guide-query');
  const entries = JSON.parse(document.getElementById('guide-search-data').textContent);
  const results = document.getElementById('guide-search-results');
  const status = document.getElementById('guide-search-status');
  const form = search.form;
  const lookup = form.closest('.guide-lookup');
  const { resultLimit, resultsLabel, noMatches } = lookup.dataset;
  const limit = Number(resultLimit);
  const onDirectory = !lookup.classList.contains('hero-lookup');
  const locale = document.documentElement.lang.toLowerCase();
  const isTurkish = locale.startsWith('tr');
  const commonWords = new Set('a an and are can do does for how i in is my on the to what where'.split(' '));

  function normalize(text) {
    const lower = text.toLowerCase();
    const searchable = isTurkish ? lower.replaceAll('ı', 'i') : lower;
    return searchable.normalize('NFKD').replace(/\p{M}+/gu, '').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  // Resolve topics against each page's actual index. Localized slugs and relative
  // paths differ between the homepage, directory and individual locales.
  const mapLink = document.querySelector('header a[href$="/map/"]');
  if (mapLink) entries.push({href: mapLink.getAttribute('href'), title: mapLink.textContent.trim(), description: 'Leonida'});
  const flamingos = 'collectibles/cocaine-flamingos/';
  const wildlife = 'collectibles/wildlife/';
  const spanishFallbacks = new Map([
    [flamingos, 'GTA 6: las 125 ubicaciones de los flamencos de cocaína'],
    [wildlife, 'Cazador legendario y encargos de Bret'],
    ['collectibles/card-sets/', 'Las 480 cartas coleccionables'],
    ['collectibles/underwater-discoveries/', 'Tesoros de Kenton y descubrimientos submarinos'],
    ['early-helicopter/', 'Dónde encontrar un helicóptero al principio'],
    ['100-percent-completion/', 'Lista para completar GTA 6 al 100 %'],
    ['campaign/chapter-1/', 'Guía del capítulo 1']
  ]);
  // Only redirect known fallback pages, never a local es-ES result or an
  // arbitrary English section whose translated anchor may not exist.
  if (locale === 'es-es') {
    for (const entry of entries) {
      const path = entry.href.replace(/^(\.\.\/)+/, '');
      if (!spanishFallbacks.has(path)) continue;
      entry.href = entry.href.slice(0, -path.length) + 'es/' + path;
      entry.keywords = [entry.title, entry.description, entry.keywords].join(' ');
      entry.title = spanishFallbacks.get(path);
      entry.description = '';
    }
  }

  const indexed = entries.map(entry => ({
    ...entry,
    name: normalize(entry.title),
    text: normalize(`${entry.title} ${entry.description} ${entry.keywords ?? ''}`)
  }));
  const pages = indexed.filter(entry => !entry.href.includes('#'));
  const topics = new Map();
  function topic(path, aliases) {
    const page = pages.find(entry => entry.href.endsWith('/' + path));
    if (!page) return;
    for (const term of aliases.split('|')) topics.set(normalize(term), page);
  }
  topic(flamingos, 'flamingo|flamingos|cocaine flamingos|火烈鸟|火烈鳥|红鹤|紅鶴|可卡因火烈鸟|可卡因紅鶴|フラミンゴ|コカインフラミンゴ|flamenco|flamencos|flamencos de cocaína|flamant rose|flamants roses|flamants|flamingi|flamingolar|fenicottero|fenicotteri|фламинго|홍학|플라밍고');
  topic('map/', 'gas station|gas stations|a gas station|petrol station|a petrol station|petrol stations|加油站|ガソリンスタンド|주유소|азс|заправка|gasolinera|gasolineras|distributore di benzina|tankstelle|station service|posto de gasolina|stacja benzynowa|benzin istasyonu|map|interactive map|地图|地圖|互动地图|互動地圖|マップ|地図|carte|karte|mapa|mappa|harita|карта|지도|leonida map');
  topic('exploration/club-locations/', 'nightclub|nightclubs|night club|night clubs|club|clubs|nine1nine|夜店|夜总会|夜總會|ナイトクラブ|clubes|discoteca|discotecas|boîte de nuit|nachtclub|nachtclubs|klub nocny|gece kulübü|locali notturni|ночной клуб|ночные клубы|나이트클럽|클럽');
  topic('money-and-banking/', 'save money|save cash|store cash|store money|deposit money|money storage|存钱|存錢|藏钱|藏錢|存款|お金を預ける|お金の保管|guardar dinero|guardar dinheiro|geld einzahlen|déposer de l argent|wpłacić pieniądze|para yatırma|depositare soldi|mettere al sicuro i soldi|положить деньги|хранить деньги|돈 보관|돈 입금');
  topic('early-money/', 'make money|earn money|early money|fast money|赚钱|賺錢|刷钱|刷錢|金策|お金稼ぎ|ganar dinero|ganhar dinheiro|geld verdienen|gagner de l argent|zarabianie|para kazanma|fare soldi|guadagnare soldi|заработать деньги|돈 벌기');
  topic('door-codes/', 'codes|door codes|door code|safe codes|密码|密碼|门禁密码|门锁密码|門鎖密碼|門禁密碼|保险箱密码|保險箱密碼|暗証番号|türcodes|codes des portes|códigos de puertas|códigos das portas|kody do drzwi|kapı kodları|codici porte|коды дверей|문 비밀번호');
  topic('missions/not-showing/', 'next mission|next mission not showing|mission not showing|no missions|下一任务|下一任務|下一个任务|下一個任務|下一项任务|下一項任務|任务不出现|任務沒出現|次のミッションが出ない|no aparece la siguiente misión|prossima missione|следующая миссия|다음 미션');
  topic('early-helicopter/', 'helicopter|helicopters|直升机|直升機|ヘリ|ヘリコプター|hubschrauber|hélicoptère|helicóptero|helikopter|elicottero|вертолет|헬기|헬리콥터');
  topic('100-percent-completion/', '100|100 completion|100 percent|100 percent completion|completion|100 完成度|完成度|全成就|達成率|completamento|completar al 100|прохождение на 100|달성률');
  topic('campaign/chapter-1/', 'chapter 1|stuck chapter 1|chapter one|第一章|第1章|1章|第 1 章|capitolo 1|capítulo 1|глава 1|1장');
  topic('collectibles/card-sets/', 'cards|collectible cards|trading cards|卡牌|收集卡|收藏卡|卡片|カード|cartas|cartas coleccionables|cartes à collectionner|sammelkarten|karty|kartlar|carte collezionabili|figurine|карточки|коллекционные карточки|수집 카드|카드');
  topic('collectibles/underwater-discoveries/', 'shipwrecks|wrecks|underwater discoveries|沉船|水下发现|水下發現|沈没船|naufragios|descubrimientos submarinos|épaves|schiffswracks|wraki|batıklar|relitti|scoperte subacquee|подводные находки|затонувшие корабли|수중 발견|난파선');
  topic(wildlife, 'bret|布雷特|ブレット|legendary hunter|传奇猎人|傳奇獵人|cazador legendario|cacciatore leggendario|легендарный охотник|전설의 사냥꾼');
  topic('cheats/', 'cheats|cheat codes|作弊码|作弊碼|密技|チート|trucos|truques|codes de triche|kody|hileler|trucchi|читы|치트키');

  topic('weather/', 'weather|天氣|天气|天気|meteo|clima|tempo|wetter|pogoda|hava durumu|погода|날씨');
  topic('meditation/', 'meditation|meditate|冥想|瞑想|meditación|meditação|meditazione|medytacja|meditasyon|медитация|명상');
  topic('shooting-ranges/', 'shooting range|firing range|gun range|射击场|射擊場|射撃場|campo de tiro|stand de tir|schießstand|strzelnica|poligono di tiro|atış poligonu|тир|사격장');

  // Resolve section links relative to the localized guide, even when its
  // search index only contains the page. Never infer an ID from free text.
  function section(path, id) {
    const page = pages.find(e => e.href.endsWith('/' + path + '/'));
    if (!page) return;
    if (!id) return page;
    return indexed.find(e => e.href.endsWith('/' + path + '/#' + id))
      ?? {...page, href: page.href + '#' + id};
  }

  topic('home-repairs/', '家の修理');
  topic('stunt-jumps/', 'スタントジャンプ');
  topic('challenges/', 'challenge guide|challenges');
  topic('collectibles/waink-locations/', 'waink');

  // Accept one missing, extra or mistyped letter only for a unique long alias.
  function nearTopic(q) {
    if (!/^[a-z]{7,32}$/.test(q)) return;
    let match;
    for (const [alias, page] of topics) {
      if (!/^[a-z]{7,}$/.test(alias) || Math.abs(alias.length - q.length) > 1) continue;
      let i = 0;
      while (i < q.length && q[i] === alias[i]) i++;
      if (q.slice(i + Number(q.length >= alias.length)) !== alias.slice(i + Number(alias.length >= q.length))) continue;
      if (match && match !== page) return;
      match = page;
    }
    return match;
  }

  function intent(q) {
    if (/^(?:919|nine1nine) *(?:位置|在哪|酒吧|夜店|俱乐部|俱樂部|地图|地圖|map)?$|^(?:g?como (?:ir|llegar) a |donde (?:esta|queda) )nine1nine$/.test(q))
      return section('exploration/club-locations', 'nine1nine');
    if (/^(?:77 *)?不死鳥(?: *任務)?$|^(?:偷|找出)不死鳥$/.test(q)) return section('missions/unwanted-attention');
    const chapter = q.match(/^(?:chapter|チャフター|第)? *([0-5]) *章?$/);
    if (chapter && q !== chapter[1]) return section('campaign/chapter-' + chapter[1]);
    const cashChapter = q.match(/\bchapter ([123])\b/);
    if (cashChapter && /\b(?:stash|store|save|deposit)\b/.test(q) && /\b(?:cash|money)\b/.test(q) && !/\d/.test(q.replace(cashChapter[0], '')))
      return section('money-and-banking', ['floorboard-stash', 'chapter-2-cash', 'chapter-3-cash'][cashChapter[1] - 1]);

    // A court can have several hoop numbers. Use the same grouping as the guide.
    const hoop = q.match(/^(?:basketball )?hoop (?:location |number )?([0-9]{1,2})(?: [a-z ]+ county)?$/);
    if (hoop) {
      const n = Number(hoop[1]);
      const shared = {20:17,49:38,57:55,59:42,63:62,64:17,70:38,71:67,72:55,73:55,
        75:31,76:38,80:17,83:82,88:87,89:87,91:90,92:90,93:90,98:86};
      const match = section('basketball-hoops', 'court-' + (shared[n] ?? n));
      if (match) return {...match, title: '#' + n + ' · ' + match.title};
    }
    // Unknown numbers and error codes must not degrade to a generic topic.
    if (/\p{N}/u.test(q)) return;
    if (/\b(?:cash|money|stash|buck ?me)\b/.test(q)) {
      if (/\b(?:bag|bags|marked bills|loot)\b/.test(q)) return section('money-and-banking', 'chapter-3-cash');
      if (/\b(?:family savings|family account)\b/.test(q)) return section('money-and-banking', 'family-savings');
      if (/\b(?:deposit|bank|atm|withdraw|buck ?me)\b/.test(q) && /\b(?:cash|money|stash|full|transfer|deposit|withdraw)\b/.test(q))
        return section('money-and-banking', 'unlock-buckme');
      if (/\b(?:stash(?:ing|ed)?|stor(?:e|ing|age)|floorboards?)\b/.test(q) && /\b(?:money|cash)\b/.test(q))
        return section('money-and-banking', 'floorboard-stash');
    }
    if (/ヘリカンハレー *前哨|verlassene forschungsstation|abandoned research (?:facility|station)|(?:outpost|placowka).*pelican valley|pelican valley.*(?:outpost|safe|code|password)|(?:blue )?crab (?:safe|puzzle)|(?:access|unlock|open) the boat ?house/.test(q))
      return section('exploration/pelican-valley-outpost', 'crab-locks');
    if (/plane crash|crashed plane|abgesturztes flugzeug|rozbity samolot|飛行機 *墜落|墜落した飛行機|pilot.*frogswater|ハイロットを調へろ/.test(q))
      return section('exploration/plane-crash', /pilot|ハイロット/.test(q) ? 'check-the-pilot' : 'find-the-wreck');
    if (/^(?:ウァモス|vamos) *(?:ハスワート|暗証番号|code|password)$/.test(q)) return section('door-codes', 'vamos-garage');
    if (/^(?:怎么|如何)?(?:修理|维修|修复)(?:前门)?台阶$/.test(q)) return section('home-repairs', 'steps');
    if (/^aranma seviyesi (?:dusurme|nasil dusurulur)$/.test(q)) return section('wanted-heat');
    if (/\b(?:shooting|gun|firing) ranges?\b|gold in all ranges|射撃場|射击场|射擊場/.test(q))
      return section('shooting-ranges', /gold|score|medal|金牌/.test(q) ? 'gold-results' : 'waiver-pass');
    if (/\b(?:meditat(?:e|ion|ing)|meditazione|meditacion|meditacao)\b|瞑想|冥想/.test(q))
      return section('meditation', /location|spot|where|rocce|位置|場所/.test(q) ? 'meditation-locations' : /breath|呼吸/.test(q) ? 'breathe-out' : 'first-meditation');
    if (/\b(?:pilot pete|pete s delivery|pete missions)\b/.test(q)) return section('pilot-pete-deliveries');
    if (/\bw(?:ay|y)mans?\b.*\bcars?\b|\bwyman s? ?cars?\b/.test(q)) return section('collectibles/wymans-classic-cars');
    if (/^(?:en |para )?que (?:consolas|xbox).*jugar|^en cuales xbox|^plataformas oficiales/.test(q)) return section('release-and-platforms');
  }

  function preferred(query) {
    // normalize() folds accents and kana voicing marks before pattern matching.
    const plain = query.replace(/^(?:how (?:do i |can i |to )?|where (?:do i |can i |are |is )|stuck (?:on|in) |donde (?:estan |encontrar )?|dove (?:sono |trovare )?|где (?:наити )?|como |come |怎么找|怎么|怎麼|如何|在哪[里裡]?(?:找)?) */u, '')
      .replace(/^(?:find |get |the |all |tous les |les |los |i |全部|所有)/u, '')
      .replace(/ *(?:locations?|positions?|位置|地點|地点|在哪[里裡儿]?|怎么找|怎麼找|怎么办|怎麼辦|の場所|はとこ(?:てすか)?|위치|攻略|nerede)$/u, '').trim();
    if (topics.has(query) || topics.has(plain)) return topics.get(query) || topics.get(plain);

    const lab = pages.find(entry => /\/[^/]*lab-fees[^/]*\/$/.test(entry.href));
    if (/^(?:lab(?: fees)? (?:door )?(?:codes?|password)|实验室(?:门禁|大门)?密码|實驗室(?:門鎖|門禁)?密碼|作坊费用密码|ラボの暗証番号|codice laboratorio|код лаборатории|실험실 비밀번호)$/.test(plain)) return lab;
    if (/^(?:0420|7700|2727)$/.test(query)) {
      const anchor = { '0420': 'lab-fees', '7700': 'brians-lockup', '2727': 'vamos-garage' }[query];
      return indexed.find(e => e.href.endsWith('#keypad-' + query) || e.href.endsWith('/door-codes/#' + anchor));
    }
    const deck = plain.match(/^(?:bret ?s?|布雷特|ブレット|брет|브렛) *(?:(?:target )?deck|第|套牌|колода|덱)? *(\d{1,2}) *(?:套|组|組|委托|번)?$/);
    if (deck) {
      const section = indexed.find(e => e.href.includes('/wildlife/#bret-deck-' + deck[1] + '-'));
      if (section) return section;
      const guide = topics.get('bret');
      if (guide && deck[1] === '7') return {...guide, title: 'Bret · #7 · Ambrosia', href: guide.href + '#bret-deck-7-ambrosia-night-route'};
    }
    const numbered = plain.match(/^(?:第 *(\d{1,3}) *[只隻体] *(.*)|(.+?) *(?:第|no |n |number )? *(\d{1,3}) *[号號只隻体番번]?)$/);
    if (numbered) {
      const guide = topics.get((numbered[2] || numbered[3] || '').trim());
      const n = Number(numbered[1] || numbered[4]);
      if (guide?.href.endsWith('/' + flamingos) && n >= 1 && n <= 125) {
        return {...guide, title: '#' + n + ' · ' + guide.title, href: guide.href + '#flamingo-stop-' + n};
      }
    }
  }

  function updateResults() {
    const query = normalize(search.value);
    results.replaceChildren();
    if (!query) {
      status.textContent = '';
      return;
    }

    const clean = query.replace(/(?:\b(?:gta|grand theft auto)|クラセフ) *(?:6|vi)(?= |$|[\u3000-\u9fff])/g, ' ').replace(/ +/g, ' ').trim();
    const first = preferred(clean);
    const terms = clean.split(' ').filter(Boolean);
    const words = locale.startsWith('en') ? terms.filter(word => !commonWords.has(word)) : terms;
    if (words.length === 0 && !first) {
      status.textContent = noMatches ?? 'Enter a mission, item, location or error.';
      return;
    }
    const phrase = words.join(' ');
    const ranked = indexed
      .filter(entry => words.length && words.every(word => entry.text.includes(word)))
      .map(entry => {
        const exactTitle = entry.name === query ? 100 : 0;
        const titleMatches = words.filter(word => entry.name.includes(word)).length;
        const phraseMatch = entry.name.includes(phrase) ? 4 : entry.text.includes(phrase) ? 1 : 0;
        return { entry, rank: exactTitle + titleMatches + phraseMatch };
      })
      .sort((left, right) => right.rank - left.rank);
    const cashQuestion = /\b(?:cash|money)\b/.test(clean) && /\b(?:stash|bags?)\b/.test(clean);
    const fallback = !ranked.length || (cashQuestion && ranked[0].entry.name !== query);
    const best = first || (fallback && (intent(clean) || nearTopic(clean)));
    if (best) ranked.unshift({entry: best});
    // Keep the best result for each URL. Show a guide before its subtopics for
    // broad queries while keeping exact mission titles and codes discoverable.
    const seen = new Set();
    const matches = ranked.filter(({entry}) => {
      if (seen.has(entry.href)) return false;
      seen.add(entry.href);
      return true;
    });

    if (!matches.length) {
      status.textContent = noMatches ?? 'No guides match. Try the mission name, item, or error code.';
    } else if (resultsLabel) {
      status.textContent = `${resultsLabel} · ${matches.length}`;
    } else {
      status.textContent = `${matches.length} matching ${matches.length === 1 ? 'guide' : 'guides'}${matches.length > limit ? ` · showing ${limit}` : ''}`;
    }

    for (const { entry } of matches.slice(0, limit)) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      const copy = document.createElement('span');
      const title = document.createElement('strong');
      const summary = document.createElement('span');
      link.href = entry.href;
      title.textContent = entry.title;
      summary.className = 'guide-summary';
      summary.textContent = entry.description;
      copy.append(title, summary);
      link.append(copy);
      item.append(link);
      results.append(item);
    }
  }

  form.hidden = false;
  form.addEventListener('submit', event => {
    if (!onDirectory) return;
    event.preventDefault();
    const url = new URL(location.href);
    if (search.value.trim()) url.searchParams.set('q', search.value.trim());
    else url.searchParams.delete('q');
    url.hash = 'find-an-answer';
    history.replaceState(null, '', url);
    updateResults();
  });
  search.addEventListener('input', updateResults);
  search.value = new URLSearchParams(location.search).get('q')?.slice(0, search.maxLength) ?? search.value;
  updateResults();
})();
