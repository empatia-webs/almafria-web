import * as T from './lib/three.module.min.js';

// Escena 3D: una paleta, sus trozos de fruta y el vapor. La web solo le pasa el avance del scroll.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mezcla = (a, b, t) => a + (b - a) * t;
let semilla = 7;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

const ALTO = 2.06, ANCHO = 1.06, FONDO = 0.46;

function cajaBlanda(w, h, d, r, sw, sh, sd, deforme = 0) {
  const g = new T.BoxGeometry(w, h, d, sw, sh, sd), p = g.attributes.position, v = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r));
    v.sub(c); if (v.lengthSq() > 0) v.normalize().multiplyScalar(r); v.add(c);
    if (deforme) {
      const n = Math.sin(v.x * 5.1 + v.y * 3.3) * Math.sin(v.y * 4.7 + v.z * 6) * .6 + Math.sin(v.y * 11 + v.x * 9 + v.z * 8) * .4;
      v.multiplyScalar(1 + n * deforme);
    }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); soldarNormales(g);
  return g;
}
// Las caras de la caja no comparten vértices: promedio sus normales para que el borde sea continuo.
function soldarNormales(g) {
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => [p.getX(i), p.getY(i), p.getZ(i)].map(a => Math.round(a * 2000)).join();
  for (let i = 0; i < p.count; i++) { const q = k(i), s = m.get(q) || m.set(q, new T.Vector3()).get(q); s.x += n.getX(i); s.y += n.getY(i); s.z += n.getZ(i); }
  for (let i = 0; i < p.count; i++) { const s = m.get(k(i)).clone().normalize(); n.setXYZ(i, s.x, s.y, s.z); }
}

export async function crearPaleta(canvas, sabores, { quieto = false, alAvanzar = () => {} } = {}) {
  const render = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  render.toneMapping = T.NeutralToneMapping; render.toneMappingExposure = .86;
  const escena = new T.Scene(), camara = new T.PerspectiveCamera(26, 1, .1, 40);
  camara.position.z = 8;

  // Estudio: cajas de luz que se reflejan en la escarcha y el chocolate.
  const est = new T.Scene(); est.background = new T.Color(0x8a6a60);
  const luzCaja = (x, y, z, w, h, i, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); est.add(m); };
  luzCaja(-5, 3, 4, 3, 6, 7); luzCaja(5, 1, 3, 1.2, 7, 6, 0xfff0e0); luzCaja(0, 7, 0, 7, 3, 5); luzCaja(2, -1, -6, 7, 5, 2.2, 0xffd9c0); luzCaja(0, -6, 2, 8, 5, .7, 0xff9a70);
  const pm = new T.PMREMGenerator(render); escena.environment = pm.fromScene(est, .04).texture; escena.environmentIntensity = .62;
  const sol = new T.DirectionalLight(0xfff4e8, 1.7); sol.position.set(-3, 4, 5); escena.add(sol);
  const contra = new T.DirectionalLight(0xffffff, 1.4); contra.position.set(4, 2, -4); escena.add(contra);

  const car = new T.TextureLoader();
  let listas = 0; const totales = 3 + (sabores.length - 1) * 2;
  const tex = async (n, color = true) => { const t = await car.loadAsync(`./img/${n}`); alAvanzar(++listas / totales); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const conPiel = sabores.filter(s => s.id !== 'choco');
  const [relieve, palitoT, kiwiT, ...pieles] = await Promise.all([tex('relieve.jpg', false), tex('palito.jpg'), tex('kiwi.webp'), ...conPiel.flatMap(s => [tex(s.id + '.jpg'), tex(s.id + '-l.jpg')])]);
  const piel = conPiel.map((s, i) => ({ frente: pieles[i * 2], lado: pieles[i * 2 + 1] }));

  const relieveL = relieve.clone(); relieveL.wrapS = T.RepeatWrapping; relieveL.repeat.set(.45, 1); relieveL.needsUpdate = true;

  // ---------- paleta ----------
  const u = { uChoco: { value: 9 }, uCorte: { value: -9 }, uT: { value: 0 } };
  const ruido = `
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float borde(vec3 p){float a=atan(p.z*2.2,p.x);return .10*sin(a*3.+.6)+.07*sin(a*7.+2.)+.035*sin(a*13.);}
    float baño(vec3 p,float n){return smoothstep(0.,.05,p.y+borde(p)-n);}`.replaceAll('baño', 'bano');
  const material = esLado => {
    const A = { value: null }, B = { value: null };
    const m = new T.MeshPhysicalMaterial({ map: esLado ? piel[0].lado : piel[0].frente, roughness: .5, bumpMap: esLado ? relieveL : relieve, bumpScale: 2.2, clearcoat: .35, clearcoatRoughness: .42 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, { mapB: B, mapA: A });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;varying vec3 vNo;uniform float uChoco;${ruido}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position;vNo=normal;transformed+=normal*.032*bano(position,uChoco);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;varying vec3 vNo;uniform sampler2D mapA,mapB;uniform float uChoco,uCorte,uT;${ruido}`)
        .replace('#include <map_fragment>', `
          float lim=vO.y+.16*(vn(vO.xy*7.+vO.z*5.)-.5)+.05*vn(vO.xy*30.);
          float k=smoothstep(uCorte-.02,uCorte+.02,lim);
          vec4 tx=mix(texture2D(mapB,vMapUv),texture2D(mapA,vMapUv),k);
          float hielo=exp(-pow((lim-uCorte)*9.,2.));
          tx.rgb=mix(tx.rgb,vec3(1.),hielo*.85);
          float ch=bano(vO,uChoco);
          float lip=ch*(1.-smoothstep(0.,.14,vO.y+borde(vO)-uChoco));
          vec3 cho=mix(vec3(.052,.016,.007),vec3(.115,.032,.013),vn(vO.xy*3.+vO.z*4.));
          diffuseColor.rgb=mix(tx.rgb,cho,ch);`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(roughness-.16*vn(vO.xy*18.+vO.z*9.),.23,ch);`)
        .replace('#include <normal_fragment_maps>', `
          vec3 nLiso=normal;
          #include <normal_fragment_maps>
          normal=normalize(mix(normal,nLiso,ch));
          { float hh=ch*.05+.007*ch*vn(vO.xy*2.2+vO.z*2.); vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition); vec3 r1=cross(dy,normal),r2=cross(normal,dx); float det=dot(dx,r1); vec3 gr=sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2); normal=normalize(abs(det)*normal-gr); }`)
        .replace('#include <emissivemap_fragment>', `
          float bor=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.4);
          totalEmissiveRadiance+=(1.-ch)*(tx.rgb*.16+mix(tx.rgb,vec3(1.),.55)*bor*.22);`);
    };
    m.userData = { A, B, lado: esLado };
    return m;
  };
  const mFrente = material(false), mLado = material(true);
  const cuerpoG = cajaBlanda(ANCHO, ALTO, FONDO, .095, 22, 44, 12, .012);
  { // el molde real es más ancho del lado del palito
    const p = cuerpoG.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + ALTO / 2) / ALTO, k = mezcla(1.0, .86, t); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * mezcla(1, .92, t)); }
    cuerpoG.computeVertexNormals(); soldarNormales(cuerpoG);
  }
  const cuerpo = new T.Mesh(cuerpoG, [mLado, mLado, mLado, mLado, mFrente, mFrente]);
  const paleta = new T.Group(), giro = new T.Group(); giro.add(cuerpo); paleta.add(giro); escena.add(paleta);

  // palito con el sello de la marca
  const forma = new T.Shape(), pw = .155, pl = .78;
  forma.moveTo(-pw * .82, .25); forma.lineTo(-pw, -pl + pw); forma.absarc(0, -pl + pw, pw, Math.PI, 2 * Math.PI); forma.lineTo(pw * .82, .25); forma.closePath();
  const palG = new T.ExtrudeGeometry(forma, { depth: .05, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 24 }); palG.translate(0, 0, -.025);
  { const p = palG.attributes.position, uv = palG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (pw * 2.2) * (p.getZ(i) < 0 ? -1 : 1) + .5, (p.getY(i) + pl + .01) / (pl + .02)); }
  const palito = new T.Mesh(palG, new T.MeshStandardMaterial({ map: palitoT, roughness: .72 })); palito.position.y = -ALTO / 2; giro.add(palito);

  // escarcha: cristales pequeños que rompen la silueta, como en las fotos
  const movil = Math.min(innerWidth, innerHeight) < 600, nCris = movil ? 1500 : 2600;
  const criM = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .25, transparent: true, opacity: .62, emissive: 0xffffff, emissiveIntensity: .1 });
  criM.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uChoco;${ruido}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 ip=instanceMatrix[3].xyz;transformed*=1.-step(.02,bano(ip,uChoco));\n#endif`);
  };
  const cris = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), criM, nCris);
  { const p = cuerpoG.attributes.position, n = cuerpoG.attributes.normal, m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    for (let i = 0, k = 0; i < nCris; k++) {
      const a = Math.floor(azar() * p.count), nx = Math.abs(n.getX(a)), ny = Math.abs(n.getY(a)), nz = Math.abs(n.getZ(a)), filo = 1 - Math.max(nx, ny, nz);
      if (azar() > .16 + filo * 3 && k < nCris * 30) continue;
      const s = .0035 + Math.pow(azar(), 3) * .013, j = () => (azar() - .5) * .05;
      e.set(azar() * 6, azar() * 6, azar() * 6); q.setFromEuler(e);
      m.compose(new T.Vector3(p.getX(a) + j() * (1 - nx), p.getY(a) + j() * (1 - ny), p.getZ(a) + j() * (1 - nz)), q, new T.Vector3(s, s * (.6 + azar()), s)); cris.setMatrixAt(i++, m);
    } }
  giro.add(cris);

  // goterones de chocolate que cuelgan de la punta
  const gotas = [];
  const choM = new T.MeshPhysicalMaterial({ color: new T.Color(.075, .024, .010), roughness: .16, clearcoat: 1, clearcoatRoughness: .08 });
  [[-.27, .05, .042, 1], [-.05, -.06, .058, 1.55], [.17, .07, .036, .8], [.30, -.03, .046, 1.2]].forEach(([x, z, r, l]) => {
    const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; const rr = t < .72 ? mezcla(2.0, .42, suave(0, .34, t)) + .10 * t : Math.sqrt(Math.max(0, 1 - Math.pow((t - .80) / .20, 2))) * 1.0; pts.push(new T.Vector2(Math.max(.0001, (t < .72 ? Math.max(rr, .34) : Math.max(rr, t < .8 ? .40 : 0)) * r), t)); }
    const g = new T.Mesh(new T.LatheGeometry(pts, 20), choM); g.position.set(x, ALTO / 2 + .0, z); g.userData = { l }; g.scale.y = .001; g.visible = false; giro.add(g); gotas.push(g);
  });

  // ---------- trozos que flotan ----------
  const M = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: .38, clearcoat: .5, clearcoatRoughness: .25, emissive: c, emissiveIntensity: .12, ...o });
  const cubo = cajaBlanda(.3, .26, .26, .06, 6, 6, 6, .05), hieloG = cajaBlanda(.34, .34, .34, .07, 6, 6, 6, .05);
  const kiwiCara = new T.MeshPhysicalMaterial({ map: kiwiT, roughness: .3, clearcoat: .8, clearcoatRoughness: .2, emissiveMap: kiwiT, emissive: 0xffffff, emissiveIntensity: .3 }), kiwiPiel = M(0x6b4a24, { roughness: .9, clearcoat: 0 });
  const rodajaG = new T.CylinderGeometry(.27, .27, .055, 40);
  const galG = (() => { const p = [[0, -.04], [.24, -.04], [.26, -.02], [.26, .02], [.24, .04], [.215, .028], [.2, .04], [.06, .04], [.05, .028], [0, .028]].map(a => new T.Vector2(...a)); return new T.LatheGeometry(p, 40); })();
  const galM = new T.MeshStandardMaterial({ color: 0x20130e, roughness: .85, bumpMap: relieve, bumpScale: 4 });
  const migaG = new T.DodecahedronGeometry(.07, 0), bolaG = new T.IcosahedronGeometry(.16, 3), choG = cajaBlanda(.34, .1, .26, .02, 3, 2, 3);
  const hieloM = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .06, transparent: true, opacity: .34, clearcoat: 1, envMapIntensity: 2.2, side: 2, depthWrite: false });
  const mango = M(0xffa21a), kiwi = () => new T.Mesh(rodajaG, [kiwiPiel, kiwiCara, kiwiCara]), me = (g, m) => new T.Mesh(g, m);
  const hielo = () => me(hieloG, hieloM);
  const fabrica = {
    mango: i => [() => me(cubo, mango), kiwi, hielo, () => me(cubo, mango)][i % 4](),
    kiwi: i => [kiwi, () => me(cubo, M(0xd21528)), hielo, kiwi][i % 4](),
    colores: i => me(i % 2 ? bolaG : cubo, [M(0xffb31f), M(0xfff1cf), M(0xee4a98)][i % 3]),
    galleta: i => i % 3 === 2 ? me(migaG, galM) : me(galG, galM),
    choco: i => i % 3 === 2 ? hielo() : me(choG, choM)
  };
  // posición en unidades de media pantalla, profundidad y tamaño
  const sitios = [[-.74, .30, -.6, 1], [.80, .42, -1.2, .95], [-.86, -.40, .9, .95], [.78, -.22, .7, .9], [-.97, -.02, -2, .8], [.46, -.80, -1.5, .85], [.97, .16, -.8, .62], [-.55, -.84, -.4, .72]];
  const nubes = sabores.map((s, k) => { const g = new T.Group(); sitios.forEach(([x, y, z, e], i) => { const o = fabrica[s.trozos](i + (k === 0 ? 0 : 1)); o.userData = { x: x * (k % 2 ? -1 : 1), y, z, e, f: azar() * 6, v: .25 + azar() * .4 }; o.rotation.set(azar() * 6, azar() * 6, azar() * 6); g.add(o); }); escena.add(g); return g; });

  // vapor frío
  const vc = document.createElement('canvas'); vc.width = vc.height = 128; { const c = vc.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
  const vt = new T.CanvasTexture(vc), vapor = Array.from({ length: 12 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: vt, transparent: true, opacity: 0, depthWrite: false })); s.userData = { f: i / 12, x: (azar() - .5) * 1.1, z: azar() > .5 ? .5 : -.6 }; paleta.add(s); return s; });

  // ---------- control ----------
  let W = 1, H = 1, vw = 1, vh = 1, vertical = true;
  const medir = () => { W = canvas.clientWidth; H = canvas.clientHeight; render.setPixelRatio(Math.min(devicePixelRatio, 2)); render.setSize(W, H, false); camara.aspect = W / H; camara.updateProjectionMatrix(); vh = Math.tan(camara.fov * Math.PI / 360) * 8; vw = vh * W / H; vertical = W / H < .95; };
  medir(); new ResizeObserver(medir).observe(canvas);
  let arrastre = 0, inercia = 0, avance = 0, vista = 0, antes = performance.now(), reloj = 0;
  const N = sabores.length; // pasos: 0 portada, 1..N sabores

  function pintar(ahora = performance.now()) {
    const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora; reloj += dt;
    vista += (avance - vista) * (quieto ? 1 : 1 - Math.exp(-dt * 9));
    arrastre += inercia * dt; inercia *= Math.exp(-dt * 2.2);
    const p = vista, t = quieto ? 0 : reloj;
    u.uT.value = t;

    // sabor: de i a i+1 con un corte de escarcha que sube
    const s = clamp(p - 1, 0, conPiel.length - 1), i = Math.min(Math.floor(s), conPiel.length - 2), f = s - i, w = suave(.22, .78, f);
    for (const m of [mFrente, mLado]) { const k = m.userData.lado ? 'lado' : 'frente'; m.userData.A.value = piel[i][k]; m.userData.B.value = piel[i + 1][k]; }
    u.uCorte.value = mezcla(-ALTO / 2 - .25, ALTO / 2 + .25, w);

    // chocolate: la paleta se voltea y la cubierta avanza desde la punta
    const vuelta = suave(N - 1 + .12, N - 1 + .62, p), cubre = suave(N - 1 + .42, N - 1 + .97, p);
    u.uChoco.value = mezcla(ALTO / 2 + .3, -.30, cubre);
    gotas.forEach((g, k) => { const a = suave(.25 + k * .06, 1, cubre); g.visible = a > .01; const puls = quieto ? 1 : 1 + .10 * Math.sin(t * .9 + k * 1.7); g.scale.set(1, Math.max(.001, a * .34 * g.userData.l * puls), 1); });

    const enSabor = suave(0, 1, p), flota = quieto ? 0 : Math.sin(t * 1.1) * .035;
    const base = vertical ? 1.0 : 1.0;
    const esc = base * mezcla(vertical ? .98 : 1.12, vertical ? .88 : .98, enSabor) * mezcla(1, vertical ? .90 : .88, vuelta) * (vertical ? Math.min(.85, vw / 1.02) : 1);
    paleta.scale.setScalar(esc);
    const x = vertical ? (mezcla(.14, .02, enSabor) + .10 * vuelta) * vw : (mezcla(.45, .40, enSabor) + .04 * vuelta) * vw;
    const y = vertical ? (mezcla(-.17, -.02, enSabor) - .12 * vuelta) * vh : mezcla(-.16, .04, enSabor) * vh;
    paleta.position.set(x, y + flota + vuelta * .12, 0);
    paleta.rotation.z = mezcla(mezcla(vertical ? .15 : -.17, vertical ? .07 : -.10, enSabor) + .05 * Math.sin(p * Math.PI), Math.PI - .06, vuelta) + (quieto ? 0 : Math.sin(t * .7) * .015);
    // una vuelta completa por sabor, con pausa al llegar
    const paso = Math.floor(p), fr = p - paso, vueltas = paso + suave(.08, .92, fr);
    giro.rotation.y = -.42 + Math.min(vueltas, N - 1) * Math.PI * 2 + vuelta * .86 + arrastre + (quieto ? 0 : Math.sin(t * .5) * .16);
    paleta.rotation.x = mezcla(.10, .04, enSabor);

    nubes.forEach((g, k) => {
      const c = k + 1, d = k === 0 ? (p < 1 ? 0 : p - 1) : p - c, vis = 1 - suave(.18, .62, Math.abs(d)); g.visible = vis > .01 && !g.userData.no; if (!g.visible) return;
      g.children.forEach((o, j) => { const q = o.userData, prof = (8 - q.z) / 8; o.visible = !(vertical && q.y < -.7); // en celular, abajo van los textos
         let ox = q.x, oy = q.y; ox = vertical ? ox * 1.02 : .42 + ox * (ox < 0 ? .28 : .44);
        o.position.set(ox * vw * prof * (1 + (1 - vis) * .7), (oy - d * (.9 + (q.z + 2) * .28)) * vh * prof + (quieto ? 0 : Math.sin(t * q.v + q.f) * .07), q.z);
        o.scale.setScalar(q.e * vis * (vertical ? .74 : 1.12)); if (o.geometry === rodajaG || o.geometry === galG) { const a = quieto ? 0 : t * q.v; o.rotation.set(Math.PI / 2 - .25 + Math.sin(a + q.f) * .5, a * .6 + q.f, Math.sin(a * .8 + q.f * 2) * .5); } else if (!quieto) { o.rotation.x += dt * q.v * .5; o.rotation.y += dt * q.v * .7; } });
    });
    vapor.forEach(s => { const q = s.userData, a = (q.f + t * .07) % 1; s.position.set(q.x * (1 + a * .6), mezcla(.5, -1.45, a), q.z); s.scale.setScalar(.7 + a * 1.1); s.material.opacity = Math.sin(a * Math.PI) * .20 * (1 - vuelta); });
    render.render(escena, camara);
  }
  // Deja todo en la tarjeta gráfica antes de abrir, para que el primer scroll no tropiece.
  [relieve, relieveL, palitoT, kiwiT, ...pieles].forEach(t => render.initTexture(t));
  await render.compileAsync(escena, camara);
  return {
    pintar, solo: v => { nubes.forEach(n => { n.userData.no = v; }); vapor.forEach(x => { x.visible = !v; }); }, avance: v => { avance = v; }, saltar: v => { avance = vista = v; },
    girar: d => { arrastre += d; inercia = 0; }, soltar: v => { inercia = quieto ? 0 : clamp(v, -14, 14); }
  };
}
