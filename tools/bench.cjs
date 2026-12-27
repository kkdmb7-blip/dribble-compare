// 정교함 시험: 정답 시간을 아는 영상 짝으로 정확도·같은 순간 맞추기 오차·터치·발 빠르기를 잰다.
// 쓰는 법: (저장소 폴더에서) python -m http.server 8791 --bind 127.0.0.1 → node tools/bench.cjs "" [짝이름,…]
//   SENS=1 이면 다른 동작 짝(민감도). 영상은 tools/make_clips.sh 로 만든다. playwright-core 는 C:/dev/look 것을 쓴다.
// 같은 동작 짝(정답 시간 대응을 아는 것)으로 정확도를 잰다
const { chromium } = require('C:/dev/look/node_modules/playwright-core');
const D = (process.env.DRIB_CLIPS || require('path').join(process.env.TEMP || process.env.TMPDIR || '/tmp', 'dribtest')).replace(/\\/g, '/') + '/';
const opts = process.argv[2] || '';
const only = process.argv[3] ? process.argv[3].split(',') : null;
const SENS = [
  ['S-tilt', 'kick.webm', 'ktilt.webm', t => t],
  ['S-diff', 'kick.webm', 'me.webm', t => t],
  ['S-other', 'kick.webm', 'other.webm', t => t],
];
const PAIRS0 = [
  ['kfast', 'kfast.webm', 'kick.webm', t => 1.4 * t],
  ['kickpro', 'kickpro.webm', 'kick.webm', t => 1.3 * t],
  ['ksmall', 'kick.webm', 'ksmall.webm', t => t],
  ['kwarp', 'kick.webm', 'kwarp.webm', t => t < 1.5 ? t / 0.8 : 1.875 + (t - 1.5) / 1.3],
  ['ksq', 'kick.webm', 'ksq.webm', t => t],
  ['klow', 'kick.webm', 'klow.webm', t => t],
  ['pro', 'pro.webm', 'me.webm', t => 1.5 * t],
];
const PAIRS = (process.env.SENS ? SENS : PAIRS0).filter(x => !only || only.includes(x[0]));
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--enable-gpu', '--use-angle=d3d11'] });
  const rows = [];
  for (const [name, pro, me, truth] of PAIRS) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    p.on('pageerror', e => console.log('[pageerror]', e.message));
    await p.goto('http://127.0.0.1:8791/?' + opts);
    await p.setInputFiles('input[data-clip=pro]', D + pro);
    await p.setInputFiles('input[data-clip=me]', D + me);
    await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 20000 });
    const t0 = Date.now();
    await p.click('#go');
    await p.waitForFunction(() => window.__result || document.querySelector('#err.on'), null, { timeout: 400000 });
    const secs = (Date.now() - t0) / 1000;
    const r = await p.evaluate(() => ({ r: window.__result, d: window.__dbg, err: document.querySelector('#err.on')?.textContent }));
    if (!r.r) { console.log(name, 'ERR', r.err); await p.close(); continue; }
    const errs = r.d.path.map(([i, j]) => Math.abs(j * r.d.mdt - truth(i * r.d.pdt)));
    const alignErr = errs.reduce((a, x) => a + x, 0) / errs.length;
    const row = { name, secs: +secs.toFixed(1), acc: r.r.acc, avg: +r.r.avg.toFixed(2), alignMs: Math.round(alignErr * 1000), spd: r.r.spd, eff: r.r.eff, footR: +r.r.footR.toFixed(2),
      ball: r.r.ball.score, found: [r.r.ball.proFound, r.r.ball.meFound].map(x => +x.toFixed(2)).join('/'), touch: `${r.r.ball.proTouch.length}/${r.r.ball.meTouch.length}`, fixes: r.r.fixes.join('|'), feet: [r.d.pFoot, r.d.mFoot].map(x => +x.toFixed(2)).join('/'), view: [r.d.pView, r.d.mView].map(x => +x.toFixed(2)).join('/'), zoom: [r.d.pZoom, r.d.mZoom].map(Number).join('/') };
    rows.push(row); console.log(JSON.stringify(row));
    await p.close();
  }
  const m = k => (rows.reduce((a, x) => a + x[k], 0) / rows.length).toFixed(1);
  console.log(`MEAN acc ${m('acc')} avg ${m('avg')} alignMs ${m('alignMs')} secs ${m('secs')}`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
