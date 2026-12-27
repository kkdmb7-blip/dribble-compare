// 껍데기만 받아둔다. 영상은 기기 안에서만 다루므로 서비스워커가 영상을 만질 일은 없다.
// 먼저 네트워크를 보고, 안 되면 캐시 — 안 그러면 고친 것이 폰에 안 내려간다.
const V = 'dribble-v7';
// 분석에 쓰는 모델·라이브러리는 바뀌지 않는 파일이라 한 번 받으면 폰에 두고 쓴다 (두 번째부터 빨리 시작, 인터넷이 약해도 됨)
const MODELS = 'dribble-models-v1';
const MODEL_HOSTS = ['https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0', 'https://storage.googleapis.com/mediapipe-models/'];
const SHELL = ['./', './index.html', './manifest.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== MODELS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET' && MODEL_HOSTS.some(h => e.request.url.startsWith(h))) {
    e.respondWith(caches.open(MODELS).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
