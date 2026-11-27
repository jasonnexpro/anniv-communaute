// Ouverture animée (la Terre du Milieu s'éveille) + musique d'ambiance de la Comté.
// Le navigateur n'autorise le son qu'après un geste : l'animation se termine donc par « Entrer ».
(function () {
  // Animations toujours actives : c'est une fête, et le réglage « animations réduites » de Windows les coupait.
  const reduce = false;

  // ---------- Musique d'ambiance ----------
  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'auto';
  let musicReady = false, wantPlay = false;
  let muted = false;
  try { muted = localStorage.getItem('cda-mute') === '1'; } catch {}

  const idb = {
    open() { return new Promise((res, rej) => { const r = indexedDB.open('cda-ambiance', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
    async get() { try { const d = await this.open(); return await new Promise((res) => { const r = d.transaction('f').objectStore('f').get('music'); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); } catch { return null; } },
    async set(v) { try { const d = await this.open(); d.transaction('f', 'readwrite').objectStore('f').put(v, 'music'); } catch {} },
  };
  async function loadMusic() {
    let blob = await idb.get();
    if (!blob) {
      try {
        await authReady;
        const s = await db.ref('ambiance/music').get();
        const url = s.val();
        if (typeof url !== 'string' || !url.startsWith('data:audio')) return;
        blob = await (await fetch(url)).blob();
        idb.set(blob);
      } catch { return; }
    }
    audio.src = URL.createObjectURL(blob);
    musicReady = true;
    if (wantPlay) startMusic();
  }
  function startMusic() {
    wantPlay = true;
    if (!musicReady || muted) return updateBtn();
    audio.volume = 0;
    audio.play().then(() => {
      let v = 0; const t = setInterval(() => { v = Math.min(.45, v + .03); audio.volume = v; if (v >= .45) clearInterval(t); }, 100);
    }).catch(() => {});
    updateBtn();
  }
  // Sur iPhone, un élément audio doit d'abord jouer pendant un geste : on joue un silence.
  function unlockAudio() {
    if (musicReady) return;
    const silent = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
    audio.src = silent; audio.play().catch(() => {});
  }

  // Bouton son, toujours accessible
  const btn = document.createElement('button');
  btn.className = 'sound-btn';
  btn.type = 'button';
  btn.hidden = true;
  document.body.appendChild(btn);
  function updateBtn() {
    btn.hidden = !musicReady || !wantPlay;
    btn.textContent = muted ? '♪ Son coupé' : '♪';
    btn.setAttribute('aria-label', muted ? 'Remettre la musique' : 'Couper la musique');
  }
  btn.onclick = () => {
    muted = !muted;
    try { localStorage.setItem('cda-mute', muted ? '1' : '0'); } catch {}
    if (muted) audio.pause(); else startMusic();
    updateBtn();
  };
  // Reprend la musique au retour sur la page (ex. après l'appareil photo).
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wantPlay && !muted && musicReady && audio.paused) audio.play().catch(() => {});
  });

  // ---------- Animation d'ouverture ----------
  const intro = document.createElement('div');
  intro.className = 'intro';
  intro.innerHTML = `
    <canvas class="intro-embers" aria-hidden="true"></canvas>
    <svg class="intro-mountains" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path class="m-far" d="M0 300 L0 210 L90 150 L160 190 L250 110 L330 170 L420 90 L520 180 L600 120 L690 175 L780 80 L870 160 L960 120 L1050 185 L1130 140 L1200 170 L1200 300 Z"/>
      <path class="m-near" d="M0 300 L0 250 L120 205 L210 240 L300 195 L420 245 L540 215 L640 250 L760 200 L880 245 L1000 210 L1100 240 L1200 220 L1200 300 Z"/>
      <path class="m-fire" d="M780 80 L792 62 L800 74 L808 58 L818 80 Z"/>
    </svg>
    <div class="intro-center">
      <svg class="intro-ring" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id="introGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".4" stop-color="#ffd97a"/><stop offset=".75" stop-color="#d4a64a"/><stop offset="1" stop-color="#8a6420"/></linearGradient>
          <path id="introPath" d="M100,100 m-70,0 a70,70 0 1,1 140,0 a70,70 0 1,1 -140,0"/>
        </defs>
        <circle class="ir-band" cx="100" cy="100" r="70" transform="rotate(-90 100 100)"/>
        <g class="ir-spin"><text class="ir-text"><textPath href="#introPath" textLength="435" lengthAdjust="spacing">Un vote pour les désigner tous ✦ Un vote pour les trouver ✦</textPath></text></g>
      </svg>
      <p class="intro-eyebrow">Il y a longtemps, en Terre du Milieu…</p>
      <h1 class="intro-title">${(() => { let i = 0; return "La Communauté de l'Anniv'".split(' ').map((w) => `<span class="word">${w.split('').map((c) => `<span style="--i:${i++}">${c}</span>`).join('')}</span>`).join(' '); })()}</h1>
      <p class="intro-sub">Un banquet se prépare à la Comté</p>
      <button class="btn intro-enter" type="button">Entrer dans la Comté</button>
    </div>
    <p class="intro-skip">Touche l'écran pour passer</p>`;
  document.body.appendChild(intro);
  document.body.classList.add('intro-open');

  const enterBtn = intro.querySelector('.intro-enter');
  let entered = false;
  function enter() {
    if (entered) return;
    entered = true;
    unlockAudio();
    startMusic();
    intro.classList.add('leaving');
    setTimeout(() => { intro.remove(); document.body.classList.remove('intro-open'); stopEmbers(); }, 1100);
  }
  enterBtn.onclick = (e) => { e.stopPropagation(); enter(); };
  // Toucher pendant l'animation la termine d'un coup ; ensuite il faut toucher « Entrer ».
  intro.addEventListener('click', () => { if (!intro.classList.contains('done')) intro.classList.add('done'); });
  setTimeout(() => intro.classList.add('done'), reduce ? 0 : 6200);
  requestAnimationFrame(() => intro.classList.add('play'));

  // Braises qui montent
  const cv = intro.querySelector('.intro-embers'), ctx = cv.getContext('2d');
  let W, H, parts = [], raf = 0;
  const dpr = Math.min(2, devicePixelRatio || 1);
  function resize() { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; }
  resize(); addEventListener('resize', resize);
  function tick() {
    if (parts.length < 70 && Math.random() < .35) parts.push({ x: Math.random() * W, y: H + 10, vx: (Math.random() - .5) * .4 * dpr, vy: -(.5 + Math.random() * 1.3) * dpr, r: (.8 + Math.random() * 1.8) * dpr, life: 1, d: .003 + Math.random() * .004, h: 22 + Math.random() * 25 });
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      p.x += p.vx + Math.sin(p.y / 50) * .25 * dpr; p.y += p.vy; p.life -= p.d;
      ctx.fillStyle = `hsla(${p.h},100%,65%,${Math.max(0, p.life)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    parts = parts.filter((p) => p.life > 0);
    raf = requestAnimationFrame(tick);
  }
  function stopEmbers() { cancelAnimationFrame(raf); }
  if (!reduce) tick();

  loadMusic();
})();
