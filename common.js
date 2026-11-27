// Outils partagés entre la page invités et la page admin.
firebase.initializeApp(window.firebaseConfig);
const db = firebase.database();
// On attend que Firebase restaure la session enregistrée sur ce téléphone ;
// on n'en crée une nouvelle que s'il n'y en a aucune.
const authReady = new Promise((resolve, reject) => {
  let asked = false;
  firebase.auth().onAuthStateChanged((u) => {
    if (u) resolve(u.uid);
    else if (!asked) { asked = true; firebase.auth().signInAnonymously().catch(reject); }
  });
});

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initial = (n) => esc((n || '?').trim().charAt(0).toUpperCase());
// Les photos sont des data:image/jpeg ; on refuse tout autre format par sécurité.
const safePhoto = (p) => (p && typeof p.photo === 'string' && p.photo.startsWith('data:image/jpeg;base64,')) ? p.photo : null;
const avatar = (p, cls = 'avatar') => safePhoto(p) ? `<img class="${cls}" src="${safePhoto(p)}" alt="">` : `<span class="${cls} avatar blank">${initial(p && p.name)}</span>`;
const sorted = (obj) => Object.entries(obj || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

function toast(msg, isErr) {
  const t = document.createElement('div');
  t.className = 'toast' + (isErr ? ' err' : '');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}

function squareJpeg(file, size) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(); };
    img.src = url;
  });
}

function showFatal(el, msg) {
  el.innerHTML = `<section class="scroll"><h2>Oups</h2><p class="muted">${esc(msg)}</p></section>`;
}
if (String(window.firebaseConfig.apiKey).startsWith('A_REMPLIR')) {
  document.addEventListener('DOMContentLoaded', () => showFatal(document.getElementById('app'), 'Firebase n\'est pas encore configuré (fichier config.js).'));
}
