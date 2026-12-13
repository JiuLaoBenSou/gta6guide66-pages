// Progressive enhancement only. Reading history and bookmarks stay on this device.
(() => {
  const $ = s => document.querySelector(s);
  const menu = $('.header-categories'), header = $('.header-tools');
  if (!menu || !header || $('.map-tool') || $('.vx-menu')) return;
  const locale = location.pathname.match(/^\/(zh-hans|zh-hant|ja|ko|de|ru|fr|tr|es|es-es|pl|pt-br|it)\//)?.[1] || 'en';
  const prefix = locale === 'en' ? '/' : '/' + locale + '/';
  const page = location.pathname.slice(prefix.length).replace(/index\.html$/, '');
  const lang = locale === 'es-es' ? 'es' : locale;
  function labels(keys, rows) {
    const values = rows[lang].split('|');
    return Object.fromEntries(keys.split(' ').map((key, i) => [key, values[i]]));
  }
  const ui = labels('navigation save saved error close zoom resume bookmarks recent clear', {
    en: 'Navigation|Save|Saved|Storage unavailable|Close|Enlarge image|Continue|Saved|Recent|Clear recent pages',
    'zh-hans': '分类导航|收藏|已收藏|本地存储不可用|关闭|放大图片|继续上次|我的收藏|最近浏览|清除浏览记录',
    'zh-hant': '分類導覽|收藏|已收藏|無法儲存至裝置|關閉|放大圖片|繼續上次進度|我的收藏|最近瀏覽|清除瀏覽紀錄',
    ja: 'カテゴリー|保存|保存済み|保存できません|閉じる|画像を拡大|続きから|お気に入り|閲覧履歴|閲覧履歴を消去',
    ko: '카테고리|저장|저장됨|저장할 수 없습니다|닫기|이미지 확대|이어서 보기|즐겨찾기|최근 본 공략|기록 지우기',
    de: 'Navigation|Merken|Gemerkt|Speichern nicht möglich|Schließen|Bild vergrößern|Weiterlesen|Merkliste|Zuletzt gelesen|Verlauf löschen',
    fr: 'Navigation|Enregistrer|Enregistré|Stockage indisponible|Fermer|Agrandir l’image|Reprendre|Favoris|Lecture récente|Effacer l’historique',
    es: 'Navegación|Guardar|Guardado|No se pudo guardar|Cerrar|Ampliar imagen|Continuar|Favoritos|Vistos recientemente|Borrar el historial',
    'pt-br': 'Navegação|Salvar|Salvo|Não foi possível salvar|Fechar|Ampliar imagem|Continuar|Favoritos|Vistos recentemente|Limpar histórico',
    it: 'Navigazione|Salva|Salvato|Impossibile salvare|Chiudi|Ingrandisci immagine|Continua|Preferiti|Guide recenti|Cancella cronologia',
    pl: 'Nawigacja|Zapisz|Zapisano|Nie można zapisać|Zamknij|Powiększ obraz|Kontynuuj|Ulubione|Ostatnio przeglądane|Wyczyść historię',
    ru: 'Навигация|Сохранить|Сохранено|Не удалось сохранить|Закрыть|Увеличить изображение|Продолжить|Избранное|Недавние|Очистить историю',
    tr: 'Gezinme|Kaydet|Kaydedildi|Kaydedilemiyor|Kapat|Görseli büyüt|Devam et|Favoriler|Son okunanlar|Geçmişi temizle'
  });
  const toggle = document.createElement('button');
  toggle.className = 'vx-menu';
  toggle.setAttribute('aria-label',ui.navigation);
  menu.id ||= 'vx-nav';
  toggle.setAttribute('aria-controls',menu.id);
  toggle.setAttribute('aria-expanded','false');
  toggle.innerHTML='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
  header.append(toggle);
  header.querySelectorAll(':scope > a').forEach(a => {
    if (!a.hasAttribute('aria-label')) a.setAttribute('aria-label',a.textContent.trim());
  });
  menu.classList.add('vx-ready');
  function toggleNav(open) {
    toggle.setAttribute('aria-expanded',String(open));
    menu.classList.toggle('vx-expanded',open);
    if (open) header.querySelector('details[open]')?.removeAttribute('open');
  }
  toggle.onclick=()=>toggleNav(!menu.classList.contains('vx-expanded'));
  document.addEventListener('click',e=>{
    if (menu.classList.contains('vx-expanded') && !toggle.contains(e.target)) toggleNav(false);
  });
  document.addEventListener('keydown', e=>{
    if(e.key==='Escape' && menu.classList.contains('vx-expanded')) {toggleNav(false);toggle.focus()}
  });

  const storage = 'gta6-guides:library:v1:' + prefix;
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  };
  const safe = item => typeof item?.url === 'string' && item.url.startsWith(prefix)
    && /^\/(?:[a-z0-9-]+\/)+$/.test(item.url) && typeof item.title === 'string';
  function getLibrary() {
    const data=read(storage,{});
    const list=key=>Array.isArray(data[key]) ? data[key].filter(safe) : [];
    return {favorites:list('favorites'),recent:list('recent').slice(0,5)};
  }
  const save = data => {try {localStorage.setItem(storage,JSON.stringify(data));return true} catch {return false}};
  const body = $('.article-body');
  if (body && $('h1') && $('.breadcrumbs') && page) {
    const current={url:prefix+page,title:$('h1').textContent.trim()};
    const icon = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
    const star = document.createElement('button');
    star.className='vx-bookmark';
    $('.breadcrumbs').append(star);
    const other = b=>b.url!==current.url;
    function sync(){
      const saved=getLibrary().favorites.some(b=>!other(b));
      star.setAttribute('aria-pressed',String(saved));
      star.innerHTML=icon+(saved?ui.saved:ui.save);
    }
    star.onclick=()=>{
      const data=getLibrary();
      const next=data.favorites.filter(other);
      if(next.length===data.favorites.length) next.unshift(current);
      data.favorites=next;
      if(!save(data)){star.textContent=ui.error;return}
      sync();
    };
    const data=getLibrary();
    data.recent=[current,...data.recent.filter(other)].slice(0,5);
    save(data);
    sync();
    window.addEventListener('storage',sync);
    window.addEventListener('pageshow',sync);
  }

  const images = body?.querySelectorAll('figure img');
  if (images?.length && window.HTMLDialogElement?.prototype.showModal) {
    const lightbox = document.createElement('dialog');
    lightbox.className='vx-zoom';
    lightbox.setAttribute('aria-label',ui.zoom);
    lightbox.innerHTML='<form method="dialog"><button aria-label="'+ui.close+'">×</button></form><img alt=""><p></p>';
    document.body.append(lightbox);
    const large=lightbox.querySelector('img');
    lightbox.onclick=e=>{if(e.target===lightbox)lightbox.close()};
    large.onclick=()=>lightbox.classList.toggle('vx-original');
    lightbox.onclose=()=>{
      document.documentElement.classList.remove('vx-zooming');
      lightbox.classList.remove('vx-original');
      large.removeAttribute('src');
    };
    images.forEach(img=>{
      if(img.closest('a,button')) return;
      const btn = document.createElement('button');
      btn.className='vx-expand';
      btn.setAttribute('aria-label',ui.zoom+(img.alt?' · '+img.alt:''));
      btn.setAttribute('aria-haspopup','dialog');
      const content=img.closest('picture') || img;
      content.before(btn);
      btn.append(content);
      btn.onclick=()=>{
        large.src=img.currentSrc||img.src;large.alt=img.alt;
        lightbox.querySelector('p').textContent=img.alt;
        lightbox.showModal();
        document.documentElement.classList.add('vx-zooming');
        lightbox.scrollTo(0,0);
      };
    });
  }

  const main = $('.home-showcase');
  if (!main && page!=='collectibles/') return;
  const collections = labels('birds flamingos goal cards deck sets dives wrecks collectibles all', {
    en: 'Cocaine Flamingos|Flamingos|100 for completion|Cards|Collectible cards|Browse all 18 sets|Dive sites|Wrecks and treasure|Collectibles|All collections',
    'zh-hans': '火烈鸟|火烈鸟|任意 100 只达标|收集卡|收集卡|按 18 套卡牌查找|水下发现|沉船位置与寻宝路线|收集品|全部收集攻略',
    'zh-hant': '紅鶴|紅鶴|任意 100 隻即可達標|收藏卡|收藏卡|按 18 套卡片查找|水下發現|沉船位置與尋寶路線|收集品|全部收集攻略',
    ja: 'コカインフラミンゴ|フラミンゴ|達成には100体が必要|カード|収集カード|全18セットを確認|ダイビングスポット|沈没船とお宝の場所|収集品|収集品一覧',
    ko: '코카인 플라밍고|플라밍고|100개로 목표 달성|카드|수집 카드|전체 18세트 보기|잠수 지점|난파선과 보물 위치|수집품|모든 수집품',
    de: 'Kokain-Flamingos|Flamingos|100 reichen für den Abschluss|Karten|Sammelkarten|Alle 18 Sets durchsuchen|Tauchplätze|Wracks und Schätze|Sammelobjekte|Alle Sammlungen',
    fr: 'Flamants de cocaïne|Flamants|100 suffisent pour finir à 100 %|Cartes|Cartes à collectionner|Voir les 18 séries|Sites de plongée|Épaves et trésors|Objets à collectionner|Toutes les collections',
    es: 'Flamencos de cocaína|Flamencos|Bastan 100 para el 100 %|Cartas|Cartas coleccionables|Consulta las 18 series|Puntos de buceo|Pecios y tesoros|Coleccionables|Todas las colecciones',
    'pt-br': 'Flamingos de cocaína|Flamingos|100 bastam para concluir|Cartas|Cartas colecionáveis|Veja as 18 séries|Pontos de mergulho|Naufrágios e tesouros|Colecionáveis|Todas as coleções',
    it: 'Fenicotteri di cocaina|Fenicotteri|Ne bastano 100 per il 100%|Carte|Carte collezionabili|Sfoglia le 18 serie|Immersioni|Relitti e tesori|Collezionabili|Tutte le raccolte',
    pl: 'Kokainowe flamingi|Flamingi|Wystarczy 100 do ukończenia gry|Karty|Karty kolekcjonerskie|Zobacz 18 zestawów|Miejsca do nurkowania|Wraki i skarby|Znajdźki|Wszystkie kolekcje',
    ru: 'Кокаиновые фламинго|Фламинго|Для прохождения хватит 100|Карточки|Коллекционные карточки|Все 18 наборов|Места для дайвинга|Затонувшие корабли и сокровища|Коллекции|Все коллекции',
    tr: 'Kokain flamingoları|Flamingolar|Tamamlamak için 100 yeterli|Kartlar|Koleksiyon kartları|18 setin tümünü incele|Dalış noktaları|Batıklar ve hazineler|Koleksiyonlar|Tüm koleksiyonlar'
  });

  const paths = {flamingos:'collectibles/cocaine-flamingos/',cards:'collectibles/card-sets/',dives:'collectibles/underwater-discoveries/',completion:'100-percent-completion/'};
  // All core guide routes now have a local page.
  function route(path) { return prefix + path; }
  const shortcuts=[
    [paths.flamingos,'125',collections.birds,collections.goal,'birds'],
    [paths.cards,'480',collections.deck,collections.sets,'cards'],
    [paths.dives,'33',collections.dives,collections.wrecks,'dives']
  ];
  const tools=()=>'<nav class="vx-stops" aria-label="'+collections.collectibles+'">'+shortcuts.map(([url,num,name,hint,art])=>'<a class="vx-'+art+'" href="'+route(url)+'"><span>'+num+'</span><strong>'+name+' ↗</strong><small>'+hint+'</small></a>').join('')+'</nav>';
  if (page==='collectibles/') {
    $('.article-head')?.classList.add('vx-collect');
    if (!$('.vx-stops')) $('.article-head')?.insertAdjacentHTML('afterend',tools());
    return;
  }
  const home=labels('lead map count chapter codes story start find club stash check requirements prologue',{
    en:'Find a mission, check a code or finish a collection.|Interactive map|# places|Chapter #|Door codes|Story walkthrough|Start the prologue|Find a chapter|Vice City nightlife|Stash your cash|100% checklist|Check all 35 requirements for Story Mode.|Prologue',
    'zh-hans':'找任务、查密码、补齐最后一件收集品。|互动地图|# 个地点|第#章|门禁密码|主线与支线|从序章开始|选择章节|罪城夜店在哪？|杰森家的藏钱处|100% 完成度|核对故事模式的 35 项要求。|序章',
    'zh-hant':'找任務、查密碼、補齊最後一件收集品。|互動地圖|# 個地點|第#章|門禁密碼|主線與支線|從序章開始|選擇章節|罪惡城的夜店在哪？|傑森家的藏錢處|100% 完成度|核對故事模式的 35 項要求。|序章',
    ja:'ミッションの進め方や暗証番号、収集アイテムの場所を検索。|インタラクティブマップ|#地点|第#章|暗証番号|ストーリー攻略|プロローグから始める|章を選ぶ|バイスシティのナイトクラブ|ジェイソンの隠し金|達成率100%|ストーリーモードの35項目を確認。|プロローグ',
    ko:'미션 공략과 비밀번호를 찾고 남은 수집품을 확인하세요.|인터랙티브 지도|장소 #곳|챕터 #|출입문 암호|스토리 공략|프롤로그부터 시작|챕터 선택|바이스 시티의 클럽|제이슨의 현금 은닉처|100% 달성 목록|스토리 모드의 35가지 조건을 확인하세요.|프롤로그',
    de:'Finde eine Mission, prüfe einen Code oder vervollständige deine Sammlung.|Interaktive Karte|# Orte|Kapitel #|Türcodes|Story-Lösung|Zum Prolog|Kapitel wählen|Nachtleben in Vice City|Geld verstecken|100%-Checkliste|Prüfe alle 35 Ziele im Story-Modus.|Prolog',
    fr:'Trouvez une mission, vérifiez un code ou terminez une collection.|Carte interactive|# lieux|Chapitre #|Codes|Guide du scénario|Commencer le prologue|Choisir un chapitre|Les clubs de Vice City|Cacher son argent|Objectif 100 %|Vérifiez les 35 conditions du mode Histoire.|Prologue',
    es:'Busca una misión, consulta un código o completa una colección.|Mapa interactivo|# lugares|Capítulo #|Códigos|Guía de la historia|Empezar el prólogo|Elegir capítulo|La noche en Vice City|Dónde guardar el dinero|Lista del 100 %|Revisa los 35 requisitos del modo Historia.|Prólogo',
    'pt-br':'Encontre uma missão, consulte um código ou complete uma coleção.|Mapa interativo|# locais|Capítulo #|Códigos|Guia da história|Começar pelo prólogo|Escolha o capítulo|Boates de Vice City|Onde guardar dinheiro|Lista de 100%|Confira os 35 requisitos do modo História.|Prólogo',
    it:'Trova una missione, controlla un codice o completa una raccolta.|Mappa interattiva|# luoghi|Capitolo #|Codici|Guida alla storia|Inizia dal prologo|Scegli il capitolo|I locali di Vice City|Dove tenere i soldi|Obiettivo 100%|Controlla i 35 requisiti della modalità Storia.|Prologo',
    pl:'Znajdź misję, sprawdź kod lub uzupełnij kolekcję.|Mapa interaktywna|# miejsc|Rozdział #|Kody|Opis przejścia|Zacznij od prologu|Wybierz rozdział|Kluby w Vice City|Schowek na gotówkę|Gra na 100%|Sprawdź 35 wymagań trybu fabularnego.|Prolog',
    ru:'Найдите задание, проверьте код или соберите всю коллекцию.|Интерактивная карта|# места|Глава #|Коды|Прохождение сюжета|Начать с пролога|Выбрать главу|Ночные клубы Вайс-Сити|Тайник для денег|Игра на 100%|Проверьте все 35 условий сюжетного режима.|Пролог',
    tr:'Bir görev bul, kodlara bak veya koleksiyonunu tamamla.|Etkileşimli harita|# konum|Bölüm #|Kapı kodları|Hikâye rehberi|Ön bölümden başla|Bölüm seç|Vice City gece hayatı|Para saklama yeri|%100 listesi|Hikâye modunun 35 koşulunu kontrol et.|Ön bölüm'
  });
  const chapter=n=>home.chapter.replace('#',lang.startsWith('zh')?'零一二三四五'[n]:n);
  $('.hero-copy .lead').textContent=home.lead;
  if (!$('.vx-map')) main.insertAdjacentHTML('beforeend','<a class="vx-map" href="'+prefix+'map/"><small>LEONIDA</small><strong>'+home.map+' ↗</strong><span>'+home.count.replace('#',(2532).toLocaleString(document.documentElement.lang))+'</span></a>');
  const links=[[route('campaign/chapter-1/'),chapter(1)],[prefix+'door-codes/',home.codes],[route(paths.cards),collections.cards],[route(paths.flamingos),collections.flamingos]];
  if (!$('.vx-paths')) main.insertAdjacentHTML('afterend','<div class="vx-library"></div><nav class="vx-paths" aria-label="'+ui.navigation+'">'+links.map(([url,title])=>'<a href="'+url+'">'+title+'</a>').join('')+'</nav>');
  const cards=[...document.querySelectorAll('.popular-card')];
  if (cards.length===6){
    cards[1].querySelector('h3').textContent=home.story;
    const prologue = document.createElement('a');
    prologue.href=cards[4].querySelector('a').href;
    prologue.className='vx-prologue';
    prologue.textContent=home.start+' →';
    cards[1].classList.add('vx-story');
    cards[1].querySelector('p').textContent=home.find;
    cards[1].append(prologue);
    cards[0].querySelector('h3').textContent=home.club;
    cards[2].querySelector('h3').textContent=home.stash;
    cards[4].querySelector('a').href=route(paths.completion);
    cards[4].querySelector('h3').textContent=home.check;
    cards[4].querySelector('p').textContent=home.requirements;
    cards[4].querySelector('svg').innerHTML='<path d="M4 6l2 2 4-5M4 16l2 2 4-5M13 6h8M13 16h8"/>';
  }
  if (!$('.vx-hub')) $('.home-routes')?.insertAdjacentHTML('afterend','<section class="vx-hub"><div class="vx-heading"><h2>'+collections.collectibles+'</h2><a href="'+prefix+'collectibles/">'+collections.all+' ↗</a></div>'+tools()+'</section>');
  function paintLibrary(){
    const container=$('.vx-library');
    container.replaceChildren();
    const loaded=getLibrary();
    const progress=[];
    const extraNames = {"en":["fishing and Cal’s challenge","WAiNK landmark scans","AHOL street art locations","Messages in a Bottle"],"de":["Angeln: Cals Aufgabe","Fundorte für WAiNK-Scans","112 Fundorte für AHOL Street Art","Flaschenpost – Alle sechs Fundorte bei den Shoeless Keys"],"es":["Pesca y desafío de Cal en","Ubicaciones para escanear con WAiNK","112 puntos de arte urbano de AHOL","Mensajes en botellas de : las seis ubicaciones en Shoeless Keys"],"fr":["La pêche et le défi de Cal dans","Emplacements à scanner avec WAiNK","112 emplacements de l’art de rue AHOL","Bouteilles à la mer de  – Les six emplacements de Shoeless Keys"],"pt-br":["Pesca e desafio do Cal no","Locais para escanear com o WAiNK","112 pontos de arte de rua AHOL","Mensagens em garrafas no  – As seis localizações em Shoeless Keys"],"pl":["Wędkowanie i wyzwanie Cala w","Miejsca do zeskanowania przez WAiNK","112 obiektów sztuki ulicznej AHOL","Wiadomości w butelkach w  – Wszystkie sześć miejsc na Shoeless Keys"],"tr":["balıkçılık ve Cal’ın görevi","WAiNK ile taranacak konumlar","112 AHOL sokak sanatı konumu","Şişedeki Mesajlar – Shoeless Keys’te Altı Konum"],"zh-hans":["钓鱼与卡尔的挑战","WAiNK 地标扫描路线","AHOL 街头艺术的 112 个位置","漂流瓶攻略｜Shoeless Keys 全部 6 瓶位置"],"zh-hant":["釣魚和卡爾的挑戰","WAiNK 地標掃描路線","AHOL 街頭藝術的 112 個地點","漂流瓶攻略｜Shoeless Keys 6 瓶全收集路線"],"ja":["の釣りとカルの依頼","WAiNKでスキャンする地名と目印","AHOLストリートアートの場所","ボトルメッセージ攻略｜Shoeless Keysの全6か所"],"it":["Dove pescare e come superare la sfida di Cal","Dove effettuare le scansioni WAiNK","Dove trovare le opere di AHOL","Dove raccogliere i sei messaggi in bottiglia"],"ko":["어종별 낚시터와 칼의 도전 과제","WAiNK 스캔 대상과 추천 경로","AHOL 작품 찾기와 스캔 방법","병에 담긴 편지 수집 경로"],"ru":["Места для рыбалки и испытание Кэла","Маршрут для сканирования WAiNK","Где найти уличные работы AHOL","Маршрут за посланиями в бутылках"],"es-es":["Pesca y desafío de Cal en","Ubicaciones para escanear con WAiNK","112 puntos de arte urbano de AHOL","Las seis botellas con mensaje de Shoeless Keys"]}[locale];
    const guides = [
      ['fishing','fishing/',extraNames[0]],
      ['waink','collectibles/waink-locations/',extraNames[1]],
      ['ahol','collectibles/ahol-street-art/',extraNames[2]],
      ['bottles','collectibles/messages-in-a-bottle/',extraNames[3]],

      ['flamingos',paths.flamingos,collections.flamingos],
      ['cards',paths.cards,collections.cards],
      ['dives',paths.dives,collections.dives],
      ['completion',paths.completion,home.check],
      ...Array.from({length:6},(_,n)=>['chapter-'+n,'campaign/chapter-'+n+'/',n?chapter(n):home.prologue])
    ];
    for(const [key,path,name] of guides){
      const record=read('gta6-guides:reader:v1:'+key,null);
      if(!Array.isArray(record?.done)||!record.done.length||!Number.isInteger(record.target)||record.target<1)continue;
      const title=name+'  '+record.done.length+' / '+(record.done.length>record.target&&record.total>record.target?record.total:record.target);
      const next=typeof record.next==='string' && /^[\w-]+$/.test(record.next)?'#'+record.next:'';
      progress.push({url:route(path)+next,title,updated:Number(record.updated)||0});
    }
    progress.sort((a,b)=>b.updated-a.updated);
    const seen=new Set();
    for(const [heading,items] of [[ui.resume,progress],[ui.bookmarks,loaded.favorites],[ui.recent,loaded.recent]]){
      const links=items.filter(x=>items===loaded.favorites||!seen.has(x.url.split('#')[0]));
      if(!links.length)continue;
      const row=document.createElement('div'),title=document.createElement('strong');
      title.textContent=heading;row.append(title);
      let more;
      for(const [i,item] of links.entries()){
        seen.add(item.url.split('#')[0]);
        const a=document.createElement('a');
        a.href=item.url;
        a.textContent=item.title.replace(/^GTA 6 /,'')+' ↗';
        if(i===2){
          more=document.createElement('details');
          const summary=document.createElement('summary');
          summary.textContent='+'+(links.length-2);
          summary.setAttribute('aria-label',heading+' +'+(links.length-2));
          more.append(summary);row.append(more);
        }
        (more||row).append(a);
      }
      container.append(row);
    }
    if(loaded.recent.length){
      const clear=document.createElement('button');
      clear.textContent=ui.clear;
      clear.onclick=()=>{
        if(!save({...getLibrary(),recent:[]})){clear.textContent=ui.error;return}
        paintLibrary();
      };
      container.append(clear);
    }
  }
  paintLibrary();
  window.addEventListener('pageshow',paintLibrary);
  window.addEventListener('storage',paintLibrary);
})();
