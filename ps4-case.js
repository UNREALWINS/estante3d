/* ==========================================================================
   Modelo físico da caixa padrão de PlayStation 4 (estojo Blu-ray azul)
   --------------------------------------------------------------------------
   Usa o mesmo motor em camadas do PS3 (ps3-case.js): plástico > encarte >
   película > moldagem. Aqui ficam só as medidas e regras do estojo de PS4.
   Medidas em mm, tiradas de render oficial de estojo fechado (Horizon
   Forbidden West, 1037 px = 135 mm) e conferidas com os scans do encarte
   (proporção 0,80).
   ========================================================================== */
var PS4_CASE_MODEL = {
  key: "ps4",
  cls: "ps4-case",
  // Estojo fechado, em mm (ver bluRayCaseBox: 135 x 170 x 14).
  outer: { w: 135, h: 170, d: 14 },
  // Plástico azul em volta do encarte na frente e no verso. No PS4 o encarte
  // ocupa quase a face toda; a aba de cima é um pouco mais alta que a de baixo
  // e o lado da abertura tem a nervura de fechamento.
  front: { top: 4.7, bottom: 4.2, hinge: 1.6, open: 3.1 },
  // Lombada impressa: mesmas abas de cima e de baixo, filete fino nas laterais.
  spine: { top: 4.7, bottom: 4.2, side: 0.4 },
  radius: { face: 3.0, side: 1.4 },
  // Linhas moldadas, em mm a partir da borda.
  mold: { rim: [0.6, 1.5], rimShade: 2.0, step: 1.0, ridge: [0.9, 2.2], base: [1.0, 2.6], wall: 1.0 },
  // Lombada sempre preenche a área impressa (scan é ~10% mais largo que 14 mm);
  // moldura do pipeline (faixa PS4 gerada + arte) vira o encarte inteiro.
  fit: { cover: 0.12, clean: 0.025, maxCrop: 0.26, spineFill: true, fillChildren: true },
  frame: {
    // Plástico azul vivo (b alto, muito mais azul que vermelho) ou fundo claro
    // da foto. A faixa PS4 impressa é azul escuro (b < 215) e não conta.
    line: function (r, g, b, sat, sd, lum) {
      return (lum >= 145 && sat <= 55 && sd <= 30) || (b >= 215 && b - r >= 120 && sd <= 28);
    },
    // As duas laterais + topo ou base: o topo sozinho nunca recorta (faixa PS4).
    framed: function (t, b, l, r) { return (l && r && (t || b)) || (t && b && (l || r)); }
  },
  ink: {
    hi: "rgba(178,214,255,.72)",
    lo: "rgba(0,22,84,.42)",
    rimShade: "rgba(150,200,255,.42)",
    seam: "rgba(0,18,70,.62)"
  }
};
CASE_MODELS.ps4 = PS4_CASE_MODEL;

/* PS5: mesmo estojo azul do PS4 (mesmas medidas e cores); muda só o encarte,
   que tem a faixa superior branca. Por isso o topo só é recortado quando for
   plástico azul de verdade, e o recorte exige as duas laterais + a base. */
var PS5_CASE_MODEL = Object.assign({}, PS4_CASE_MODEL, {
  key: "ps5",
  frame: {
    line: PS4_CASE_MODEL.frame.line,
    topLine: function (r, g, b, sat, sd, lum) { return b >= 215 && b - r >= 120 && sd <= 28; },
    framed: function (t, b, l, r) { return l && r && b; }
  }
});
CASE_MODELS.ps5 = PS5_CASE_MODEL;
