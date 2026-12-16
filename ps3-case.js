/* ==========================================================================
   Modelo físico da caixa padrão de PlayStation 3 (estojo Blu-ray transparente)
   --------------------------------------------------------------------------
   A geometria (plástico) é independente das texturas (encarte impresso).
   Cada face impressa vira:  plástico  >  encarte  >  película  >  moldagem
   A arte vive só dentro de .ps3-insert, nas medidas reais do encarte.
   Usado igual na prateleira (makeBox) e na visualização 360° (buildCube).
   O motor é genérico: cada plataforma registra o seu modelo em CASE_MODELS
   (PS4 em ps4-case.js). As camadas usam as classes .ps3-* para todos; a
   plataforma recebe ainda a classe do modelo (ex.: .ps4-case) para o plástico.
   ========================================================================== */
var PS3_CASE_MODEL = {
  key: "ps3",
  // Estojo fechado, em mm (medidas do estojo oficial; ver bluRayCaseBox).
  outer: { w: 135, h: 171, d: 14 },
  // Plástico em volta do encarte na frente e no verso, em mm (medido em foto
  // de estojo original: encarte visível de ~129,7 x 153 mm).
  front: { top: 13.9, bottom: 4.1, hinge: 1.1, open: 4.2 },
  // Plástico em volta da lombada impressa, em mm.
  spine: { top: 13.9, bottom: 4.1, side: 0.5 },
  // Raio dos cantos, em mm: faces grandes e faces estreitas.
  radius: { face: 2.4, side: 1.2 },
  // Linhas moldadas no plástico, em mm a partir da borda correspondente.
  mold: { rim: [0.7, 1.7], rimShade: 2.4, step: 1.8, ridge: [1.0, 2.6], base: [1.1, 2.5], wall: 1.1 },
  // Encaixe da arte no encarte.
  //  cover: diferença de proporção até a qual a arte preenche (corte mínimo, sem deformar);
  //  clean: proporção considerada encarte limpo (não procura borda plástica embutida);
  //  maxCrop: fração máxima recortada de cada lado quando a imagem traz o estojo.
  fit: { cover: 0.12, clean: 0.025, maxCrop: 0.26, spineFill: false, fillChildren: false },
  // Borda plástica embutida na imagem: o que conta como linha de plástico e
  // quais lados precisam aparecer para recortar.
  frame: {
    line: function (r, g, b, sat, sd, lum) { return lum >= 145 && sat <= 55 && sd <= 30; },
    framed: function (t, b, l, r) { var n = [t, b, l, r].filter(Boolean).length; return (t && n >= 2) || n >= 3; }
  },
  // Cores das linhas moldadas (o plástico em si está em ps3-case.css).
  ink: { hi: "rgba(255,255,255,.78)", lo: "rgba(64,74,86,.34)", rimShade: "rgba(255,255,255,.5)" }
};

var CASE_MODELS = { ps3: PS3_CASE_MODEL };

function caseModelFor(g, s) {
  if (!g || !s || s.material === "metal") return null;
  var M = CASE_MODELS[g.key] || null;
  // Modelos que só valem para um material (ex.: DVD de plástico; o GameCube
  // japonês de papelão fica de fora).
  if (M && M.materials && M.materials.indexOf(s.material) < 0) return null;
  return M;
}
function ps3UsesModel(g, s) { return !!caseModelFor(g, s); }

/* Ponto de entrada: recebe as faces já pintadas pelo pipeline existente e
   reorganiza cada uma em camadas. f = {front, back, spine, opening, top, bot}. */
function dressDiscCase(f, g, s, dim) {
  var M = caseModelFor(g, s);
  if (!M) return;
  ps3InstallRotationHook();
  var k = dim.H / s.h; // px por mm
  var stretch = typeof gameStretch === "function" && gameStretch(g);
  var sm = { top: M.spine.top, bottom: M.spine.bottom, hinge: M.spine.side, open: M.spine.side };
  if (f.front) ps3DressPrint(M, f.front, "front", M.front, k, stretch, false);
  if (f.back) ps3DressPrint(M, f.back, "back", M.front, k, stretch, true);
  if (f.spine) ps3DressPrint(M, f.spine, "spine", sm, k, stretch, false);
  if (f.opening) ps3DressEdge(M, f.opening, "opening", k);
  if (f.top) ps3DressEdge(M, f.top, dim.shelf ? "cap-x" : "cap-y", k);
  if (f.bot) ps3DressEdge(M, f.bot, dim.shelf ? "cap-x" : "cap-y", k);
}
var dressPS3Case = dressDiscCase;

function ps3Px(v) { return (Math.round(v * 100) / 100) + "px"; }
function ps3CssUrl(v) { var m = /url\(\s*["']?(.*?)["']?\s*\)/.exec(v || ""); return m ? m[1] : ""; }

/* Descobre a arte que o pipeline pintou na face (imagem, .art ou fatia de wrap). */
function ps3ArtSource(face) {
  var imgs = face.querySelectorAll(":scope > img");
  if (imgs.length) { var im = imgs[imgs.length - 1]; var u = im.getAttribute("src") || im.src; if (u) return { url: u }; }
  var bg = face.style.backgroundImage;
  if (bg && /url\(/.test(bg)) {
    var size = (face.style.backgroundSize || "").match(/^(-?[0-9.]+)px\s+(-?[0-9.]+)px$/);
    if (size) return { slice: { u: ps3CssUrl(bg), sw: +size[1], pos: parseFloat(face.style.backgroundPosition) || 0 } };
    return { url: ps3CssUrl(bg) };
  }
  var art = face.querySelector(":scope > .art");
  if (art && /url\(/.test(art.style.backgroundImage || "") && !/px/.test(art.style.backgroundSize || "")) {
    return { url: ps3CssUrl(art.style.backgroundImage) };
  }
  return {};
}

/* Face impressa (frente, verso ou lombada): plástico + encarte + película + moldagem.
   mirror=true no verso: a dobradiça fica à direita. */
function ps3DressPrint(M, face, role, m, k, stretch, mirror) {
  if (face.classList.contains("ps3-face")) return;
  var W = parseFloat(face.style.width), H = parseFloat(face.style.height);
  if (!(W > 0) || !(H > 0)) return;
  var L = (mirror ? m.open : m.hinge) * k, R = (mirror ? m.hinge : m.open) * k, T = m.top * k, B = m.bottom * k;
  var iw = Math.max(1, W - L - R), ih = Math.max(1, H - T - B);

  var ins = document.createElement("div");
  ins.className = "ps3-insert";
  Object.assign(ins.style, { left: ps3Px(L), top: ps3Px(T), width: ps3Px(iw), height: ps3Px(ih) });

  var src = ps3ArtSource(face);
  if (src.url) {
    ins.appendChild(ps3ArtImage(M, src.url, iw, ih, role, stretch));
  } else if (src.slice) {
    // Fatia de capa completa (wrap): o wrap é o encarte, então a fatia passa a ocupar o encarte.
    var r = iw / W;
    Object.assign(ins.style, {
      backgroundImage: 'url("' + src.slice.u + '")', backgroundRepeat: "no-repeat",
      backgroundSize: ps3Px(src.slice.sw * r) + " " + ps3Px(ih), backgroundPosition: ps3Px(src.slice.pos * r) + " 0px"
    });
  } else {
    // Lombada gerada, placeholder etc.: o conteúdo vai inteiro para dentro do encarte.
    while (face.firstChild) ins.appendChild(face.firstChild);
    var kids = ins.querySelectorAll(":scope > .spine-paper, :scope > .art, :scope > .ph");
    for (var i = 0; i < kids.length; i++) Object.assign(kids[i].style, { top: "0", bottom: "0", left: "0", right: "0", height: "auto", width: "auto" });
    if (M.fit.fillChildren) {
      // Moldura montada pelo pipeline (ex.: faixa PS4 + arte): passa a ser o encarte inteiro.
      var all = Array.prototype.slice.call(ins.children);
      for (var j = 0; j < all.length; j++) {
        if (all[j].classList.contains("cgloss")) { all[j].remove(); continue; }
        if (all[j].tagName === "DIV") Object.assign(all[j].style, { top: "0", bottom: "0", left: "0", right: "0", height: "auto", width: "auto" });
      }
    }
  }

  face.replaceChildren();
  face.style.background = "";
  face.classList.add("ps3-face", "ps3-" + role);
  if (M.cls) face.classList.add.apply(face.classList, M.cls.split(" "));
  face.style.borderRadius = ps3Px((role === "spine" ? M.radius.side : M.radius.face) * k);

  var sleeve = document.createElement("div");
  sleeve.className = "ps3-sleeve";
  Object.assign(sleeve.style, { left: ps3Px(L - 0.5), top: ps3Px(T - 0.5), width: ps3Px(iw + 1), height: ps3Px(ih + 1) });

  var mold = document.createElement("div");
  mold.className = "ps3-mold";
  mold.style.backgroundImage = ps3MoldLines(M, role, W, H, k, mirror, T);

  face.append(ins, sleeve, mold);
}

/* Arte normalizada: uma <img> encaixada no encarte sem deformar.
   Lombadas deitadas (scan horizontal) são giradas -90°. */
function ps3ArtImage(M, url, iw, ih, role, stretch) {
  var box = document.createElement("div");
  box.className = "ps3-art";
  Object.assign(box.style, { left: "0px", top: "0px", width: ps3Px(iw), height: ps3Px(ih) });
  var im = document.createElement("img");
  im.alt = ""; im.draggable = false; im.decoding = "async";
  Object.assign(im.style, { left: "0px", top: "0px", width: "100%", height: "100%", objectFit: stretch ? "fill" : "cover" });
  box.appendChild(im);
  im.addEventListener("load", function () {
    var nw = im.naturalWidth, nh = im.naturalHeight;
    if (!nw || !nh) return;
    var ratio = nw / nh, rotate = role === "spine" && ratio > 1.25;
    var fill = stretch || (role === "spine" && M.fit.spineFill);
    ps3PlaceArt(M, box, im, null, iw, ih, rotate, fill);
    var clean = Math.abs((rotate ? 1 / ratio : ratio) / (iw / ih) - 1) <= M.fit.clean;
    if (clean || stretch || role === "spine") return;
    ps3DetectFrame(M, url, im).then(function (crop) { if (crop) ps3PlaceArt(M, box, im, crop, iw, ih, rotate, fill); });
  });
  im.src = url;
  return box;
}

/* Posiciona a imagem: a área útil (crop) ocupa o encarte em escala uniforme.
   Até M.fit.cover de diferença de proporção: preenche (corte mínimo);
   acima disso: cabe inteira (sem cortar a arte). "Esticar artes" preenche exato. */
function ps3PlaceArt(M, box, im, crop, iw, ih, rotate, stretch) {
  var nw = im.naturalWidth, nh = im.naturalHeight, c = crop || { x: 0, y: 0, w: 1, h: 1 };
  var sw = nw * c.w, sh = nh * c.h;
  var bw = rotate ? ih : iw, bh = rotate ? iw : ih;
  var kx, ky;
  if (stretch) { kx = bw / sw; ky = bh / sh; }
  else {
    var diff = Math.abs((sw / sh) / (bw / bh) - 1);
    kx = ky = diff <= M.fit.cover ? Math.max(bw / sw, bh / sh) : Math.min(bw / sw, bh / sh);
  }
  Object.assign(box.style, {
    width: ps3Px(bw), height: ps3Px(bh), left: ps3Px((iw - bw) / 2), top: ps3Px((ih - bh) / 2),
    transform: rotate ? "rotate(-90deg)" : "none"
  });
  // Sobrando altura, ancora pelo topo: a faixa do logo (PS3/PS4) é a parte que não pode sumir.
  var offY = sh * ky > bh && !rotate ? 0 : (bh - sh * ky) / 2;
  Object.assign(im.style, {
    width: ps3Px(nw * kx), height: ps3Px(nh * ky), objectFit: "fill",
    left: ps3Px((bw - sw * kx) / 2 - nw * c.x * kx), top: ps3Px(offY - nh * c.y * ky)
  });
}

/* Imagem que já traz o estojo fotografado/renderizado: acha a borda plástica
   (faixas claras, pouco saturadas e uniformes) e devolve o recorte do encarte.
   Só recorta se houver plástico em pelo menos 3 lados. Resultado em cache por URL. */
var PS3_FRAME_CACHE = new Map();
function ps3DetectFrame(M, url, im) {
  var ck = M.key + "|" + url;
  if (PS3_FRAME_CACHE.has(ck)) return PS3_FRAME_CACHE.get(ck);
  var p = new Promise(function (resolve) {
    function read(source) { try { resolve(ps3FrameFromPixels(M, source)); return true; } catch (_) { return false; } }
    if (read(im)) return;
    // Outra origem sem CORS: tenta uma cópia com crossOrigin; se não der, não recorta.
    if (!/^https?:/i.test(url)) { resolve(null); return; }
    var probe = new Image();
    probe.crossOrigin = "anonymous";
    probe.onload = function () { if (!read(probe)) resolve(null); };
    probe.onerror = function () { resolve(null); };
    probe.src = url;
  });
  PS3_FRAME_CACHE.set(ck, p);
  return p;
}
function ps3FrameFromPixels(M, img) {
  var nw = img.naturalWidth, nh = img.naturalHeight, cw = 96, ch = Math.max(8, Math.round(96 * nh / nw));
  var cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
  var cx = cv.getContext("2d", { willReadFrequently: true });
  cx.drawImage(img, 0, 0, cw, ch);
  var d = cx.getImageData(0, 0, cw, ch).data; // SecurityError se a imagem não puder ser lida
  function plastic(n, at) {
    var sl = 0, sl2 = 0, sat = 0, sr = 0, sg = 0, sb = 0;
    for (var i = 0; i < n; i++) {
      var o = at(i) * 4, r = d[o], g = d[o + 1], b = d[o + 2], l = 0.299 * r + 0.587 * g + 0.114 * b;
      sl += l; sl2 += l * l; sat += Math.max(r, g, b) - Math.min(r, g, b); sr += r; sg += g; sb += b;
    }
    var mean = sl / n, sd = Math.sqrt(Math.max(0, sl2 / n - mean * mean));
    return M.frame.line(sr / n, sg / n, sb / n, sat / n, sd, mean);
  }
  // segments (opcional): foto de caixa em fundo variado (parede + mesa). A linha
  // conta como borda se cada trecho for plástico/fundo do modelo ou liso.
  function plasticSeg(n, at) {
    var parts = M.frame.segments, size = Math.floor(n / parts);
    if (!parts || size < 4) return plastic(n, at);
    for (var p = 0; p < parts; p++) {
      var off = p * size, m = p === parts - 1 ? n - off : size;
      var sl = 0, sl2 = 0;
      for (var i = 0; i < m; i++) { var o = at(off + i) * 4, l = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2]; sl += l; sl2 += l * l; }
      var mean = sl / m, sd = Math.sqrt(Math.max(0, sl2 / m - mean * mean));
      if (sd > 16 && !plastic(m, function (i) { return at(off + i); })) return false;
    }
    return true;
  }
  var lim = M.fit.maxCrop;
  function scan(len, isPlastic) { var k = 0; while (k < Math.floor(len * lim) && isPlastic(k)) k++; return k; }
  // topLine (opcional): regra própria para o topo, quando a faixa impressa do
  // encarte é clara e não pode ser confundida com plástico (PS5).
  var line = M.frame.line;
  if (M.frame.topLine) M.frame.line = M.frame.topLine;
  var t;
  try { t = scan(ch, function (j) { return plastic(cw, function (i) { return j * cw + i; }); }); }
  finally { M.frame.line = line; }
  var b = scan(ch, function (j) { return plasticSeg(cw, function (i) { return (ch - 1 - j) * cw + i; }); });
  var l = scan(cw, function (i) { return plasticSeg(ch, function (j) { return j * cw + i; }); });
  var r = scan(cw, function (i) { return plasticSeg(ch, function (j) { return j * cw + (cw - 1 - i); }); });
  // Lados com faixa de plástico de pelo menos 1,5%; a regra de quais lados
  // bastam é do modelo (PS3: topo + outro lado, ou 3 lados).
  var q = 0.015;
  if (!M.frame.framed(t / ch >= q, b / ch >= q, l / cw >= q, r / cw >= q)) return null;
  var pad = 0.006;
  var x0 = Math.min(0.4, l / cw + pad), y0 = Math.min(0.4, t / ch + pad);
  var x1 = Math.max(0.6, 1 - r / cw - pad), y1 = Math.max(0.6, 1 - b / ch - pad);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/* Linhas moldadas no plástico (um único elemento com gradientes: barato no Safari). */
function ps3Line(dir, pos, color, width) {
  var a = dir === "h" ? "180deg" : "90deg", p = ps3Px(pos), q = ps3Px(pos + (width || 1));
  return "linear-gradient(" + a + ",transparent " + p + "," + color + " " + p + "," + color + " " + q + ",transparent " + q + ")";
}
function ps3MoldLines(model, role, W, H, k, mirror, T) {
  var M = model.mold, ink = model.ink, layers = [];
  // Borda superior arredondada (aba plástica sem impressão) e degrau antes do encarte.
  layers.push("linear-gradient(180deg," + ink.rimShade + " 0px,transparent " + ps3Px(M.rimShade * k) + ")");
  layers.push(ps3Line("h", M.rim[0] * k, ink.hi), ps3Line("h", M.rim[1] * k, ink.lo));
  layers.push(ps3Line("h", T - M.step * k, ink.lo), ps3Line("h", T - M.step * k + 1, ink.hi));
  // Borda inferior: rebordo duplo.
  layers.push(ps3Line("h", H - M.base[1] * k, ink.hi), ps3Line("h", H - M.base[0] * k, ink.lo));
  layers.push("linear-gradient(0deg," + (ink.baseShade || "rgba(60,70,82,.16)") + " 0px,transparent " + ps3Px(M.base[0] * k) + ")");
  if (role !== "spine") {
    // Lado da abertura: nervura vertical dupla (frente à direita, verso à esquerda).
    var a = M.ridge[0] * k, b = M.ridge[1] * k;
    layers.push(ps3Line("v", mirror ? a : W - a - 1, ink.lo), ps3Line("v", mirror ? b : W - b - 1, ink.hi));
  }
  return layers.join(",");
}

/* Faces sem impressão: abertura (encontro das duas metades) e topo/base. */
function ps3DressEdge(model, face, role, k) {
  if (face.classList.contains("ps3-edge")) return;
  var W = parseFloat(face.style.width), H = parseFloat(face.style.height);
  if (!(W > 0) || !(H > 0)) return;
  var M = model.mold, ink = model.ink, layers = [];
  face.replaceChildren();
  face.style.background = "";
  face.classList.add("ps3-edge", "ps3-" + role);
  if (model.cls) face.classList.add.apply(face.classList, model.cls.split(" "));
  face.style.borderRadius = ps3Px(model.radius.side * k);
  if (role === "opening") {
    // Divisão entre as duas metades da caixa, no meio da espessura.
    var mid = W / 2;
    layers.push(ps3Line("v", mid - 0.6, ink.seam || "rgba(52,60,70,.55)", 1.2), ps3Line("v", mid - 1.8, ink.hi), ps3Line("v", mid + 1.6, ink.hi));
    layers.push(ps3Line("h", M.rim[0] * k, ink.hi), ps3Line("h", H - M.base[0] * k, ink.lo));
  } else {
    // Topo/base: paredes das duas metades ao longo do comprimento.
    var along = role === "cap-x" ? "v" : "h", len = role === "cap-x" ? W : H, w = M.wall * k;
    layers.push(ps3Line(along, w, ink.lo), ps3Line(along, len - w - 1, ink.lo));
    layers.push(ps3Line(along, w + 1, ink.hi), ps3Line(along, len - w - 2, ink.hi));
  }
  var mold = document.createElement("div");
  mold.className = "ps3-mold";
  mold.style.backgroundImage = layers.join(",");
  face.appendChild(mold);
}

/* Giro manual das artes (↻F/↻V/↻L): nos estojos modelados gira só o encarte, nunca o plástico. */
function ps3InstallRotationHook() {
  if (window.__ps3RotationHook || typeof makeRotationLayer !== "function") return;
  window.__ps3RotationHook = true;
  var base = makeRotationLayer;
  makeRotationLayer = function (face, deg) {
    if (face && face.classList) {
      if (face.classList.contains("ps3-edge")) return;
      if (face.classList.contains("ps3-face")) {
        var ins = face.querySelector(":scope > .ps3-insert");
        return ins ? base(ins, deg) : undefined;
      }
    }
    return base(face, deg);
  };
}
window.addEventListener("load", ps3InstallRotationHook);
