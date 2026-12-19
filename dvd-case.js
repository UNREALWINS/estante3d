/* ==========================================================================
   Modelo físico das caixas tipo DVD (keep case / Amaray) — PS2, GameCube,
   Wii, Wii U, Xbox clássico e Xbox 360
   --------------------------------------------------------------------------
   Todas usam o mesmo estojo de DVD: 135 x 190 x 14 mm fechado, película
   transparente por cima do encarte e encarte de 129,5 x 183 mm. Muda o
   plástico (cor, opacidade), o raio dos cantos e o que conta como borda
   plástica numa foto. Mesmo motor em camadas do PS3/PS4 (ps3-case.js).
   ========================================================================== */
function dvdCaseModel(o) {
  return {
    key: o.key,
    cls: "dvd-case dvd-" + o.key,
    materials: ["plastic"],
    // Estojo fechado, em mm. Profundidade 14 (caixas mais grossas de vários
    // discos continuam com a espessura medida no scan, ver dvdCaseDepth).
    outer: { w: 135, h: 190, d: 14 },
    // Encarte de 129,5 x 183: 3,5 mm em cima e embaixo; do lado da dobradiça
    // a película dobra rente (1,5), do lado da abertura fica a borda (4,0).
    front: Object.assign({ top: 3.5, bottom: 3.5, hinge: 1.5, open: 4.0 }, o.front || {}),
    spine: Object.assign({ top: 3.5, bottom: 3.5, side: 0.4 }, o.spine || {}),
    radius: Object.assign({ face: 2.5, side: 1.2 }, o.radius || {}),
    mold: Object.assign({ rim: [0.6, 1.4], rimShade: 1.8, step: 0.9, ridge: [1.0, 2.4], base: [0.9, 2.2], wall: 1.0 }, o.mold || {}),
    fit: { cover: 0.12, clean: 0.025, maxCrop: 0.26, spineFill: true, fillChildren: true },
    // Fotos de caixa em fundo variado: bordas laterais e de baixo avaliadas em 6 trechos.
    frame: Object.assign({ segments: 6 }, o.frame),
    ink: o.ink
  };
}

/* Regras de borda plástica embutida na foto (r,g,b médios da linha). */
var DVD_FRAME = {
  bg: function (r, g, b, sat, sd, lum) { return lum >= 200 && sat <= 30 && sd <= 20; },
  light: function (r, g, b, sat, sd, lum) { return lum >= 145 && sat <= 55 && sd <= 30; },
  dark: function (r, g, b, sat, sd, lum) { return lum <= 45 && sd <= 14; },
  blue: function (r, g, b, sat, sd) { return b >= 150 && b - r >= 90 && sd <= 28; },
  green: function (r, g, b, sat, sd) { return g >= 140 && g - b >= 60 && g - r >= 10 && sd <= 28; },
  sides: function (t, b, l, r) { return l && r && b; },
  sidesTop: function (t, b, l, r) { return l && r && (t || b); }
};
function dvdAny() {
  var fs = Array.prototype.slice.call(arguments);
  return function (r, g, b, sat, sd, lum) { for (var i = 0; i < fs.length; i++) if (fs[i](r, g, b, sat, sd, lum)) return true; return false; };
}

var DARK_INK = { hi: "rgba(255,255,255,.16)", lo: "rgba(0,0,0,.55)", rimShade: "rgba(255,255,255,.08)", seam: "rgba(0,0,0,.7)", baseShade: "rgba(0,0,0,.3)" };

var DVD_CASE_MODELS = {
  // PS2: preto opaco. A faixa "PlayStation 2" do encarte também é preta, por
  // isso o topo de uma foto só é recortado se for fundo claro.
  ps2: dvdCaseModel({
    key: "ps2",
    // Lombada PS2: encarte de ponta a ponta, sem margem de plástico.
    spine: { top: 0, bottom: 0, side: 0 },
    frame: { line: dvdAny(DVD_FRAME.dark, DVD_FRAME.bg), topLine: DVD_FRAME.bg, framed: DVD_FRAME.sides },
    ink: DARK_INK
  }),
  // GameCube (EUA/Europa): preto opaco, mesmo estojo de DVD; por dentro só
  // muda o suporte de mini-DVD e o encaixe do cartão de memória.
  gc: dvdCaseModel({
    key: "gc",
    front: { bottom: 4.0 },
    frame: { line: dvdAny(DVD_FRAME.dark, DVD_FRAME.bg), topLine: DVD_FRAME.bg, framed: DVD_FRAME.sides },
    ink: DARK_INK
  }),
  // Wii: branco opaco, cantos mais arredondados (estojo Nintendo).
  wii: dvdCaseModel({
    key: "wii",
    radius: { face: 4.0, side: 2.0 },
    frame: { line: DVD_FRAME.light, framed: DVD_FRAME.sidesTop },
    ink: { hi: "rgba(255,255,255,.9)", lo: "rgba(120,124,130,.35)", rimShade: "rgba(255,255,255,.6)", seam: "rgba(110,114,120,.5)" }
  }),
  // Wii U: o mesmo estojo do Wii em azul translúcido. A faixa azul do topo
  // é impressa no encarte, então o topo não conta como plástico.
  wiiu: dvdCaseModel({
    key: "wiiu",
    radius: { face: 4.0, side: 2.0 },
    frame: { line: dvdAny(DVD_FRAME.blue, DVD_FRAME.bg), topLine: DVD_FRAME.bg, framed: DVD_FRAME.sides },
    ink: { hi: "rgba(200,240,255,.7)", lo: "rgba(0,50,80,.42)", rimShade: "rgba(190,235,255,.4)", seam: "rgba(0,45,75,.6)" }
  }),
  // Xbox clássico: verde opaco; a faixa preta com o logo é do encarte.
  xbox: dvdCaseModel({
    key: "xbox",
    frame: { line: dvdAny(DVD_FRAME.green, DVD_FRAME.bg), framed: DVD_FRAME.sidesTop },
    ink: { hi: "rgba(210,255,180,.55)", lo: "rgba(10,50,10,.45)", rimShade: "rgba(200,255,170,.3)", seam: "rgba(10,45,10,.6)" }
  }),
  // Xbox 360: verde translúcido; a faixa branca/verde do topo é do encarte.
  x360: dvdCaseModel({
    key: "x360",
    frame: { line: dvdAny(DVD_FRAME.green, DVD_FRAME.bg), topLine: DVD_FRAME.green, framed: DVD_FRAME.sidesTop },
    ink: { hi: "rgba(235,255,190,.7)", lo: "rgba(40,70,0,.42)", rimShade: "rgba(230,255,170,.42)", seam: "rgba(40,65,0,.6)" }
  })
};
for (var dvdKey in DVD_CASE_MODELS) CASE_MODELS[dvdKey] = DVD_CASE_MODELS[dvdKey];

/* Espessura: 14 mm (estojo padrão); só caixas claramente mais grossas
   (2+ discos, 18 a 30 mm no scan da lombada) mantêm a medida do scan. */
function dvdCaseDepth(scanDepth) {
  return scanDepth >= 18 && scanDepth <= 30 ? Math.round(scanDepth * 10) / 10 : 14;
}

/* Compensação de largura visual — referência 297/264 = 1,125.
   A geometria original do encarte continua sendo usada para fatiar wraps.
   Jewel cases e steelbooks não são afetados.
   As duas funções são declaradas no motor da estante no mesmo script. */
function dvdDisplayWidth(g, spec) {
  if (!g || !spec || spec.jewel === true || spec.material === "jewel" ||
      spec.material === "metal" || !Number.isFinite(spec.w) || spec.w <= 0 ||
      spec.dvdScanWidth) return spec;
  var standardDvd = ["ps2", "wii", "wiiu", "xbox", "x360"].indexOf(g.key) >= 0 &&
    spec.material === "plastic" && spec.w === 135 && spec.h === 190;
  var expanded = ["snes", "gc", "ps3", "ps4", "ps5", "xone", "xsx", "seriesx", "fds", "gb", "gbc", "gba", "ngaes"].indexOf(g.key) >= 0 ||
    /^Xbox (One|Series X|Series S|Series X\/S)$/i.test(g.p || "");
  if (!standardDvd && !expanded) return spec;
  return Object.assign({}, spec, { w: spec.w * 1.125, dvdScanWidth: spec.w });
}
function dvdWrapSpec(spec) {
  return spec && spec.dvdScanWidth ? Object.assign({}, spec, { w: spec.dvdScanWidth }) : spec;
}
(function installDvdDisplayWidth() {
  // Mantém a mesma correção no layout da estante e no modelo 360°.
  // Não muda as dimensões originais usadas para recortar a arte.
  if (typeof physicalCaseSpec !== "function" || typeof wrapFrac !== "function") return;
  var baseSpec = physicalCaseSpec, baseWrapFrac = wrapFrac;
  wrapFrac = function (source, spec) {
    return baseWrapFrac.call(this, source, dvdWrapSpec(spec));
  };
  physicalCaseSpec = function (g) {
    return dvdDisplayWidth(g, baseSpec.call(this, g));
  };
})();

/* Compensação inversa na janela de detalhes, sem alterar a prateleira.
   Só os modelos que receberam a ampliação anterior são ajustados. */
function dvdDetailWidth(spec, host, g) {
  // Famicom Disk, Game Boy e Neo Geo AES: ampliação de 12,5% nas duas visualizações.
  if (g && ["fds", "gb", "gbc", "gba", "ngaes"].indexOf(g.key) >= 0) return spec;
  if (!spec || !spec.dvdScanWidth || !host || host.id !== "dCover") return spec;
  return Object.assign({}, spec, { w: spec.w * 0.875 });
}
(function installDvdDetailWidth() {
  if (typeof buildCube !== "function") return;
  var baseBuildCube = buildCube;
  buildCube = function (g, spec, host) {
    return baseBuildCube.call(this, g, dvdDetailWidth(spec, host, g), host);
  };
})();

/* PS1 europeu: reutiliza a frente quadrada e a tira de dobradiça do
   modelo japonês, sem trocar a região, as artes ou as medidas da caixa. */
function ps1EuropeanJewel(g, spec) {
  if(!g||g.key!=="ps1"||!spec||spec.jewel!==true||spec.h>150||/longbox/i.test(g.t||""))return false;
  var key=ovrKey(g);
  var manual=(typeof FACE_OVR!=="undefined"&&FACE_OVR[key]||{}).n64meta||{};
  var scan=(typeof N64_SHAPES!=="undefined"&&N64_SHAPES[key])||{};
  var cat=(typeof SS_CATALOG!=="undefined"&&SS_CATALOG[key])||[];
  var title=g.t||"";
  var explicit=/\((?:PAL|Europe|Europa|EU|EUR|UK|France|Germany|Spain|Italy|Portugal)\)/i.test(title);
  var region=String(manual.region||scan.region||(cat[0]&&cat[0].region)||"").trim().toLowerCase();
  // A edição indicada no título é usada quando não há escolha manual.
  if(explicit&&!manual.region)return true;
  return /^(eu|eur|europe|europa|pal|fr|de|es|it|uk|pt|nl|be|ch|at|ie|se|no|dk|fi|pl|gr|cz|hu|ru|au|nz)$/.test(region);
}
(function installEuropeanJewelFront(){
  if(typeof alignJewelFront!=="function"||typeof isJpPs1!=="function")return;
  var baseAlign=alignJewelFront;
  alignJewelFront=function(front,g){
    if(!front||!g||g.key!=="ps1"||!ps1EuropeanJewel(g,physicalCaseSpec(g)))return baseAlign.call(this,front,g);
    // O modo japonês aqui é apenas uma escolha de renderização local.
    // Não altera JP_OVR, a região da capa nem as preferências no servidor.
    var baseJp=isJpPs1;
    isJpPs1=function(game){return game===g||baseJp.call(this,game);};
    try{return baseAlign.call(this,front,g);}
    finally{isJpPs1=baseJp;}
  };
})();


/* Saturn japonês: jewel case com bandeja preta frisada à esquerda,
   conforme o estojo japonês original. A faixa é plástico, não parte do
   encarte quadrado, por isso não modifica nem recorta o arquivo da capa. */
function isJapaneseSaturnJewel(g, spec) {
  if (!g || g.key !== "saturn" || !spec || spec.jewel === false ||
      spec.h > 150 || /longbox/i.test(g.t || "")) return false;
  if (typeof selectedCaseFormat === "function" && selectedCaseFormat(g) === "longbox") return false;
  var k = ovrKey(g);
  var manual = (typeof FACE_OVR !== "undefined" && FACE_OVR[k] || {}).n64meta || {};
  var scan = (typeof N64_SHAPES !== "undefined" && N64_SHAPES[k]) || {};
  var cat = (typeof SS_CATALOG !== "undefined" && SS_CATALOG[k]) || [];
  var jp = /^(jp|jpn|japan|japanese|ntsc-j|jap[aã]o|japon[eê]s)$/i;
  if (manual.region) return jp.test(String(manual.region).trim());
  if (/[\[(](?:jp|jpn|japan|japanese|ntsc-j|jap[aã]o|japon[eê]s)[\])]/i.test(g.t || "")) return true;
  if (/[\[(](?:us|usa|ntsc-u|pal|eu|eur|europe)[\])]/i.test(g.t || "")) return false;
  return jp.test(String(scan.region || (cat[0] && cat[0].region) || "").trim());
}
(function installJapaneseSaturnHinge() {
  if (typeof alignJewelFront !== "function" || typeof physicalCaseSpec !== "function") return;
  var baseAlign = alignJewelFront;
  alignJewelFront = function(front, g) {
    var result = baseAlign.call(this, front, g);
    if (!front || !g || g.key !== "saturn" || !isJapaneseSaturnJewel(g, physicalCaseSpec(g))) return result;
    var w = parseFloat(front.style.width), h = parseFloat(front.style.height);
    if (!(w > h && h > 0) || front.querySelector(":scope > .saturn-jewel-left")) return result;
    var strip = document.createElement("div");
    strip.className = "saturn-jewel-left";
    strip.setAttribute("aria-hidden", "true");
    Object.assign(strip.style, {
      position: "absolute", left: "0", top: "0", bottom: "0",
      width: "calc(100% - " + h + "px)", boxSizing: "border-box",
      backgroundColor: "#171819",
      backgroundImage: "linear-gradient(90deg, #74767855 0%, #17181900 8%, #00000020 94%, #86898d66 97%, #0b0b0b 100%), repeating-linear-gradient(90deg, #111213 0%, #111213 1.2%, #3a3b3b 1.7%, #242526 2.3%, #171819 3.3%)",
      borderRadius: "1px 0 0 1px",
      boxShadow: "inset 1px 0 1px #ffffff35, inset -1px 0 1px #000a",
      pointerEvents: "none", zIndex: "2"
    });
    front.prepend(strip);
    return result;
  };
})();
