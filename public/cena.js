/* Cena 3D do topo. Se algo faltar (WebGL, animações desativadas, aparelho lento), fica o desenho SVG. */
(() => {
const palco = document.getElementById('palco'), hero = document.querySelector('.topo');
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
if (!palco || !window.THREE || calmo.matches || (navigator.hardwareConcurrency || 4) <= 2) return;
const T = THREE, tela = document.createElement('canvas');
tela.setAttribute('aria-hidden', 'true');
let r;
try { r = new T.WebGLRenderer({canvas: tela, alpha: true, antialias: true, powerPreference: 'low-power'}); } catch { return; }
palco.append(tela);
r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;

const cena = new T.Scene(), mundo = new T.Group(), ceu = new T.Group();
cena.add(ceu, mundo);
/* O mesmo enquadramento do SVG: 34 px por unidade, visto em isométrica */
const ALVO = new T.Vector3(2.25, 0, 5.99), U = .8165 / 34;
const DIR = new T.Vector3(1, 1, 1).normalize(), LADO = new T.Vector3(1, 0, -1).normalize(), CIMA = new T.Vector3(-1, 2, -1).normalize();
const FOV = 20, SOBRA_X = 1.24, SOBRA_Y = 1.2;
const cam = new T.PerspectiveCamera(FOV, 1, 1, 200);
const DIST = 600 * U * SOBRA_Y / 2 / Math.tan(T.MathUtils.degToRad(FOV / 2));
cam.position.copy(ALVO).addScaledVector(DIR, DIST); cam.lookAt(ALVO);
mundo.position.copy(ALVO);
const base = new T.Group(); base.position.copy(ALVO).negate(); mundo.add(base);
const noSVG = (x, y, prof) => { const k = 1 - prof / DIST; return ALVO.clone().addScaledVector(LADO, (x - 360) * U * k).addScaledVector(CIMA, (290 - y) * U * k).addScaledVector(DIR, prof); };

cena.add(new T.HemisphereLight('#ffffff', '#6d97ff', 2.25));
const sol = new T.DirectionalLight('#ffffff', 2.2);
sol.position.set(-1, 17, 17); sol.target.position.set(2, 0, 7); cena.add(sol, sol.target);
sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 5; sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
Object.assign(sol.shadow.camera, {left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 45});

const mat = (c, o = {}) => new T.MeshStandardMaterial({color: c, roughness: .55, ...o});
const BRANCO = mat('#f4f7ff'), AZULADO = mat('#c3d3ff'), ESCURO = mat('#111b33', {roughness: .4}), ESTEIRA = mat('#8fb0ff');
/* x, base, z, largura, altura, fundura, a partir do canto, como no SVG */
const caixa = (pai, x, y, z, a, h, b, m, raio = .08) => {
  const g = raio ? new T.RoundedBoxGeometry(a, h, b, 3, Math.min(raio, a / 2.1, h / 2.1, b / 2.1)) : new T.BoxGeometry(a, h, b);
  const o = new T.Mesh(g, m); o.position.set(x + a / 2, y + h / 2, z + b / 2);
  o.castShadow = o.receiveShadow = true; pai.add(o); return o;
};
const textura = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return [c.getContext('2d'), t]; };
const placa = (pai, w, h, tex, x, y, z, ry) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: tex, transparent: true})); p.position.set(x, y, z); p.rotation.y = ry; pai.add(p); return p; };

/* Plataformas, pontes e nomes */
const nomes = [];
for (const [z, chave] of [[0, 'sP'], [6, 'sT'], [12, 'sC']]) {
  caixa(base, 0, -1, z, 4, 1, 4, BRANCO, .12);
  if (z < 12) caixa(base, 1.8, -.42, z + 3.9, 1.4, .36, 2.2, AZULADO, .06);
  const [ctx, t] = textura(512, 128);
  placa(base, 3.6, .9, t, 4.012, -.52, z + 2, Math.PI / 2); nomes.push([ctx, t, chave]);
}
const escreve = () => { for (const [c, t, k] of nomes) {
  c.clearRect(0, 0, 512, 128); c.fillStyle = '#0B1220'; c.font = '700 84px "Red Hat Text", system-ui, sans-serif'; c.textBaseline = 'middle';
  c.fillText(document.querySelector(`#arte [data-t="${k}"]`).textContent, 14, 66); t.needsUpdate = true; } };
escreve();
document.fonts?.load('700 84px "Red Hat Text"').then(escreve, () => {});
new MutationObserver(() => requestAnimationFrame(escreve)).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});

/* Esteira com faixas em movimento */
const [ec, et] = textura(32, 64);
ec.fillStyle = '#a9c2ff'; ec.fillRect(0, 0, 32, 64); ec.fillStyle = '#7f9fef'; ec.fillRect(0, 0, 32, 8);
et.wrapS = et.wrapT = T.RepeatWrapping; et.repeat.set(1, 26);
caixa(base, 1.86, -.02, 1.9, 1.28, .07, 13.5, ESTEIRA, .03);
const faixa = new T.Mesh(new T.PlaneGeometry(1.1, 13.3), mat('#ffffff', {map: et, roughness: .8}));
faixa.rotation.x = -Math.PI / 2; faixa.position.set(2.5, .062, 8.65); faixa.receiveShadow = true; base.add(faixa);

/* Código: linhas que vão sendo escritas */
caixa(base, .4, 0, 12.4, .3, 2.75, 3.2, ESCURO, .07);
const linhas = [[0, 1.5, '#ffffff'], [.4, 1.8, '#7ea0ff'], [.4, 1.2, '#FA4802'], [.8, 1.6, '#7ea0ff'], [0, 1, '#ffffff']].map(([ini, tam, cor], i) => {
  const g = new T.BoxGeometry(.05, .17, 1); g.translate(0, 0, -.5);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({color: cor})); m.position.set(.72, 2.27 - i * .43, 15.3 - ini); m.userData.tam = tam; base.add(m); return m;
});

/* Produção: servidores com luzes */
const luzes = [], APAGADA = new T.Color('#b9c8ee'), BARRA = new T.Color('#0047F7'), PONTO = new T.Color('#FA4802');
const servidor = (x, z, h) => {
  caixa(base, x, 0, z, 1.35, h, 1.5, BRANCO, .07);
  for (let y = .4; y < h - .2; y += .46) for (const [z0, l, cor] of [[.2, .85, BARRA], [1.17, .16, PONTO]]) {
    const m = new T.MeshBasicMaterial({color: APAGADA}), o = new T.Mesh(new T.BoxGeometry(.03, .15, l), m);
    o.position.set(x + 1.355, y, z + z0 + l / 2); base.add(o); luzes.push({m, cor, y});
  }
};
servidor(.2, .3, 4.2); servidor(1.8, .3, 2.9); caixa(base, .2, 0, 2.3, 1.35, 1.6, 1.4, AZULADO, .08);

/* Testes: portal com visor */
for (const x of [1.32, 3.33]) caixa(base, x, 0, 7.7, .35, 2.1, .6, BRANCO, .06);
caixa(base, 1.22, 2, 7.6, 2.56, 1.2, .8, ESCURO, .1);
const [vc, vt] = textura(256, 128); placa(base, 2.3, 1.02, vt, 2.5, 2.6, 8.412, 0);
let visorAtual = '';
const visor = q => { if (q === visorAtual) return; visorAtual = q;
  vc.clearRect(0, 0, 256, 128); if (q === 'erro') { vc.fillStyle = '#FA4802'; vc.beginPath(); vc.roundRect(4, 4, 248, 120, 16); vc.fill(); }
  vc.strokeStyle = '#fff'; vc.lineWidth = 17; vc.lineCap = vc.lineJoin = 'round'; vc.beginPath();
  if (q === 'ok') { vc.moveTo(94, 66); vc.lineTo(118, 90); vc.lineTo(164, 38); }
  else if (q === 'erro') { vc.moveTo(102, 38); vc.lineTo(154, 90); vc.moveTo(154, 38); vc.lineTo(102, 90); }
  else { vc.strokeStyle = '#5f7fd6'; for (const x of [92, 128, 164]) { vc.moveTo(x, 64); vc.lineTo(x + .1, 64); } }
  vc.stroke(); vt.needsUpdate = true; };
visor('espera');

/* Bandeja onde cai o que foi barrado */
caixa(base, 4.75, -2.3, 5.75, 2, .3, 2, AZULADO, .08);
for (const [x, z, a, b] of [[4.75, 5.75, .14, 2], [6.61, 5.75, .14, 2], [4.75, 5.75, 2, .14], [4.75, 7.61, 2, .14]]) caixa(base, x, -2.1, z, a, .42, b, BRANCO, .05);
caixa(base, 3.8, -1.95, 6.45, 1.2, .24, .6, AZULADO, .05);

/* Contêineres */
const corpo = new T.RoundedBoxGeometry(1, .95, 1.3, 3, .05), ripas = [];
for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const g = new T.BoxGeometry(.05, .74, .09); g.translate(s * .5, 0, -.5 + i * .2); ripas.push(g); }
for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const g = new T.BoxGeometry(.09, .74, .05); g.translate(-.33 + i * .22, 0, s * .65); ripas.push(g); }
const ripa = T.mergeGeometries(ripas), LARANJA = new T.Color('#FA4802'), CINZA = new T.Color('#39445c');
const [xc, xt] = textura(128, 128); xc.strokeStyle = '#fff'; xc.lineWidth = 20; xc.lineCap = 'round'; xc.beginPath(); xc.moveTo(32, 32); xc.lineTo(96, 96); xc.moveTo(96, 32); xc.lineTo(32, 96); xc.stroke();
const frota = Array.from({length: 7}, () => {
  const g = new T.Group(), m = mat(LARANJA, {roughness: .45}), m2 = mat('#d63c00', {roughness: .5});
  for (const [geo, mm] of [[corpo, m], [ripa, m2]]) { const o = new T.Mesh(geo, mm); o.castShadow = o.receiveShadow = true; g.add(o); }
  const x = placa(g, .7, .7, xt, .54, 0, 0, Math.PI / 2), topo = placa(g, .7, .7, xt, 0, .49, 0, 0); topo.rotation.x = -Math.PI / 2;
  base.add(g); return {g, m, m2, x: [x, topo]};
});

/* Nuvens em camadas */
const nuvem = (pai, x, y, prof, k, m) => {
  const g = new T.Group(), e = U * k;
  const cap = new T.Mesh(new T.CapsuleGeometry(38 * e, 200 * e, 8, 24), m); cap.rotation.z = Math.PI / 2; g.add(cap);
  for (const [px, py, pr, pz] of [[-48, 24, 60, 0], [46, 20, 48, 6], [-6, 8, 36, 26], [-84, 8, 38, 14]]) { const s = new T.Mesh(new T.SphereGeometry(pr * e, 32, 20), m); s.position.set(px * e, py * e, pz * e); g.add(s); }
  g.position.copy(noSVG(x, y, prof)); g.quaternion.copy(cam.quaternion); pai.add(g); g.userData.p = g.position.clone(); return g;
};
const FUNDO = c => new T.MeshBasicMaterial({color: c});
const nuvens = [
  [nuvem(ceu, 540, 122, -16, 1.6, FUNDO('#1D5BFF')), .5, .10], [nuvem(ceu, 160, 250, -12, 1.2, FUNDO('#1D5BFF')), -.6, .13],
  [nuvem(ceu, 330, 520, -8, 1.45, FUNDO('#2C67FF')), .5, .11], [nuvem(ceu, 655, 560, 5, .7, mat('#ffffff', {roughness: 1})), -.45, .15]];

/* Linha do tempo: tudo é calculado a partir de t */
const VEL = 1.15, PASSO = 3.1, NASCE = 14.7, TESTE = 8, SAI = 6.75, FIM = 2.35, tTeste = (NASCE - TESTE) / VEL, tSai = (NASCE - SAI) / VEL, tFim = (NASCE - FIM) / VEL, INICIO = 9.4;
const sobe = (a, b, x) => T.MathUtils.smoothstep(x, a, b), ruim = n => ((n % 4) + 4) % 4 === 1;
const cor = new T.Color();
const quadro = t => {
  t += INICIO;
  et.offset.y = (t * VEL * 26 / 13.3) % 1;
  for (const f of frota) f.g.visible = false;
  let estado = 'espera', onda = 99;
  const ult = Math.floor(t / PASSO);
  for (let n = ult; n > ult - 7; n--) {
    const f = frota[((n % 7) + 7) % 7], i = t - n * PASSO, mau = ruim(n);
    const dt = i - tTeste; if (dt > -.35 && dt < 1.5) estado = dt < 0 ? 'espera' : mau ? 'erro' : 'ok';
    if (!mau && i > tFim) onda = Math.min(onda, i - tFim);
    if (mau ? i > tSai + 4.2 : i > tFim + .45) continue;
    f.g.visible = true;
    let x = 2.5, y = .56, z = NASCE - VEL * i, s = sobe(0, .5, i), giro = 0;
    if (mau && i > tSai) {
      const j = i - tSai; z = SAI;
      const anda = Math.min(j / 1.05, 1), q = Math.max(0, Math.min((j - .5) / .55, 1));
      x = 2.5 + 3.25 * anda; y = .56 - 2.05 * q * q; giro = -Math.sin(q * Math.PI) * .28;
      if (j > 1.05) y += Math.abs(Math.sin((j - 1.05) * 9)) * .16 * Math.exp(-(j - 1.05) * 5);
      s *= 1 - sobe(3.5, 4.1, j);
    } else if (!mau) s *= 1 - sobe(0, .4, i - tFim);
    f.g.position.set(x, y, z); f.g.rotation.z = giro; f.g.scale.setScalar(Math.max(s, .001));
    const e = mau ? sobe(0, .35, dt) : 0;
    f.m.color.copy(LARANJA).lerp(CINZA, e); f.m2.color.set('#d63c00').lerp(cor.set('#2a3347'), e);
    for (const p of f.x) p.visible = e > .5;
  }
  visor(estado);
  for (const l of luzes) l.m.color.copy(APAGADA).lerp(l.cor, .25 + .75 * sobe(0, .25, onda - l.y * .13) * (1 - sobe(1.7, 3, onda - l.y * .13)));
  const d = (t % (PASSO * 2)) / (PASSO * 2);
  linhas.forEach((m, i) => { const l = m.userData.tam * sobe(i * .13, i * .13 + .13, d) * (1 - sobe(.95, 1, d)); m.visible = l > .03; m.scale.z = Math.max(.03, l); });
  for (const [g, a, v] of nuvens) g.position.copy(g.userData.p).addScaledVector(LADO, Math.sin(t * v) * a);
};

/* Mouse: a cena gira de leve; sem mouse, balança sozinha */
let mx = 0, my = 0, gx = 0, gy = 0, mexeu = -9;
const inclina = (t, dt) => {
  const livre = t - mexeu > 4, ax = livre ? Math.sin(t * .35) * .45 : mx, ay = livre ? Math.sin(t * .27) * .3 : my, k = 1 - Math.exp(-dt * 3);
  gx += (ax - gx) * k; gy += (ay - gy) * k;
  mundo.rotation.y = gx * .16; mundo.rotation.x = gy * .05; mundo.rotation.z = -gy * .05;
  ceu.position.copy(LADO).multiplyScalar(-gx * .5).addScaledVector(CIMA, gy * .25);
};
let relogio = 0;
hero.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = hero.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width * 2 - 1; my = (e.clientY - b.top) / b.height * 2 - 1; mexeu = relogio; });

const mede = () => {
  const w = palco.clientWidth, h = w * 600 / 760; if (!w) return;
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w * SOBRA_X, h * SOBRA_Y, false);
  cam.aspect = (760 * SOBRA_X) / (600 * SOBRA_Y); cam.updateProjectionMatrix();
};
let vivo = true, visivel = true, pedido = 0, antes = 0, lentos = 0, contados = 0;
const desiste = () => { vivo = false; cancelAnimationFrame(pedido); palco.classList.remove('em3d'); tela.remove(); r.dispose(); };
const pinta = agora => {
  pedido = 0; if (!vivo || !visivel || document.hidden) { antes = 0; return; }
  const bruto = antes ? (agora - antes) / 1000 : .016, dt = Math.min(bruto, .1); antes = agora; relogio += dt;
  quadro(relogio); inclina(relogio, dt); r.render(cena, cam);
  if (++contados > 20 && contados <= 100 && bruto > .055) lentos++;
  if (contados === 100 && lentos > 45) return desiste();
  pedido = requestAnimationFrame(pinta);
};
const acorda = () => { if (vivo && !pedido) { antes = 0; pedido = requestAnimationFrame(pinta); } };
new ResizeObserver(() => { mede(); if (vivo) r.render(cena, cam); }).observe(palco);
new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) acorda(); }).observe(palco);
document.addEventListener('visibilitychange', acorda);
tela.addEventListener('webglcontextlost', desiste);
calmo.addEventListener('change', () => { if (calmo.matches) desiste(); });
mede(); quadro(0); r.render(cena, cam); palco.classList.add('em3d'); acorda();
})();
