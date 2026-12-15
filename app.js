/* Rino: teste de cores do logo
   Cada parte do SVG tem uma classe (ex.: "fundo-cima"). A página troca o fill dessas partes,
   guarda a escolha no navegador e exporta o resultado em PNG. */

"use strict";

/* ---------- Configuração ---------- */

const PARTES = [
  { classe: "fundo-cima",         nome: "Fundo de cima",         cor: "#2b2b2b" },
  { classe: "fundo-baixo",        nome: "Fundo de baixo",        cor: "#808080" },
  { classe: "texto-cima",         nome: "Texto de cima (RINO)",  cor: "#f1efec" },
  { classe: "texto-baixo",        nome: "Texto de baixo",        cor: "#f1efec" },
  { classe: "rino-preenchimento", nome: "Rinoceronte",           cor: "#f1efec" },
  { classe: "rino-sombra",        nome: "Sombras do rinoceronte", cor: "#000000" },
];

// Cores da marca
const PALETA_PRINCIPAL = ["#123458", "#3a5674", "#617890", "#899aac", "#b0bbc7", "#f1efec", "#2b2b2b"];

const CORES_EXTRA = [
  "#ffffff", "#000000", "#c0392b", "#e67e22", "#f1c40f", "#27ae60", "#16a085",
  "#2980b9", "#8e44ad", "#e84393", "#d35400", "#7f8c8d", "#34495e", "#95a5a6",
];

const FAIXA_MATIZ = Array.from({ length: 24 }, (_, i) => hslParaHex(i * 15, 70, 55));

const PALETAS_PRONTAS = [
  {
    nome: "Original",
    cores: Object.fromEntries(PARTES.map(p => [p.classe, p.cor])),
  },
  {
    nome: "Claro",
    cores: {
      "fundo-cima": "#f1efec", "fundo-baixo": "#123458",
      "texto-cima": "#123458", "texto-baixo": "#f1efec",
      "rino-preenchimento": "#ffffff", "rino-sombra": "#123458",
    },
  },
  {
    nome: "Azul",
    cores: {
      "fundo-cima": "#123458", "fundo-baixo": "#f1efec",
      "texto-cima": "#f1efec", "texto-baixo": "#123458",
      "rino-preenchimento": "#f1efec", "rino-sombra": "#3a5674",
    },
  },
];

const CHAVE_SALVA = "cores-logo-rino";
const ESCALA_PNG = 3;

/* ---------- Estado ---------- */

const cores = {};       // cor atual de cada parte
let selecionada = null; // classe da parte em edição

/* ---------- Elementos ---------- */

const $ = id => document.getElementById(id);

const el = {
  svgWrap: $("svg-wrap"),
  paletas: $("paletas"),
  chips: $("chips"),
  aviso: $("aviso"),
  editor: $("editor"),
  editorAmostra: $("editor-amostra"),
  editorNome: $("editor-nome"),
  swatchesMarca: $("swatches-marca"),
  swatchesExtra: $("swatches-extra"),
  swatchesMatiz: $("swatches-matiz"),
  areaSV: $("area-sv"),
  ponteiro: $("ponteiro"),
  sliderH: $("slider-h"),
  sliderS: $("slider-s"),
  sliderL: $("slider-l"),
  valorH: $("valor-h"),
  valorS: $("valor-s"),
  valorL: $("valor-l"),
  hex: $("input-hex"),
  btnBaixar: $("btn-baixar"),
  btnRestaurar: $("btn-restaurar"),
  btnAjuda: $("btn-ajuda"),
  ajuda: $("ajuda"),
  toast: $("toast"),
};

const svg = () => el.svgWrap.querySelector("svg");

/* ---------- Início ---------- */

function iniciar() {
  const salvas = lerCoresSalvas();
  PARTES.forEach(p => { cores[p.classe] = salvas[p.classe] || p.cor; });

  pintarSvg(svg(), cores);
  montarPaletas();
  montarChips();
  montarSwatches(el.swatchesMarca, PALETA_PRINCIPAL);
  montarSwatches(el.swatchesExtra, CORES_EXTRA);
  montarSwatches(el.swatchesMatiz, FAIXA_MATIZ);
  ligarLogo();
  ligarControles();
}

function lerCoresSalvas() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_SALVA)) || {};
  } catch {
    return {};
  }
}

function salvarCores() {
  localStorage.setItem(CHAVE_SALVA, JSON.stringify(cores));
}

/* ---------- Pintura do SVG ---------- */

function pintarParte(alvo, classe, cor) {
  alvo.querySelectorAll("." + classe).forEach(grupo => {
    grupo.style.fill = cor;
    grupo.querySelectorAll("path, rect, circle, ellipse, polygon").forEach(f => { f.style.fill = cor; });
  });
}

function pintarSvg(alvo, mapa) {
  PARTES.forEach(p => pintarParte(alvo, p.classe, mapa[p.classe]));
}

function mudarCor(classe, cor) {
  cores[classe] = cor;
  pintarParte(svg(), classe, cor);
  atualizarChips();
  salvarCores();
}

/* ---------- Combinações prontas ---------- */

// Cada cartão mostra o próprio logo com as cores da combinação
function montarPaletas() {
  const modelo = svg().cloneNode(true);
  modelo.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"));
  modelo.removeAttribute("width");
  modelo.removeAttribute("height");
  modelo.setAttribute("aria-hidden", "true");

  PALETAS_PRONTAS.forEach(paleta => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "paleta";

    const mini = modelo.cloneNode(true);
    pintarSvg(mini, paleta.cores);

    const nome = document.createElement("span");
    nome.textContent = paleta.nome;

    botao.append(mini, nome);
    botao.addEventListener("click", () => aplicarPaleta(paleta));
    el.paletas.appendChild(botao);
  });
}

function aplicarPaleta(paleta) {
  PARTES.forEach(p => { cores[p.classe] = paleta.cores[p.classe]; });
  pintarSvg(svg(), cores);
  atualizarChips();
  salvarCores();
  if (selecionada) mostrarCorNoEditor(cores[selecionada]);
  avisar(`Combinação "${paleta.nome}" aplicada`);
}

/* ---------- Partes do logo ---------- */

function montarChips() {
  PARTES.forEach(p => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.dataset.classe = p.classe;
    chip.setAttribute("aria-pressed", "false");
    chip.innerHTML = `<span class="amostra"></span><span>${p.nome}</span>`;
    chip.addEventListener("click", () => selecionar(p.classe));
    el.chips.appendChild(chip);
  });
  atualizarChips();
}

function atualizarChips() {
  el.chips.querySelectorAll(".chip").forEach(chip => {
    const classe = chip.dataset.classe;
    chip.setAttribute("aria-pressed", String(classe === selecionada));
    chip.querySelector(".amostra").style.background = cores[classe];
  });
}

function ligarLogo() {
  PARTES.forEach(p => {
    el.svgWrap.querySelectorAll("." + p.classe).forEach(grupo => {
      grupo.addEventListener("click", e => {
        e.stopPropagation();
        selecionar(p.classe);
      });
    });
  });
}

function selecionar(classe) {
  selecionada = classe;

  PARTES.forEach(p => {
    el.svgWrap.querySelectorAll("." + p.classe).forEach(g => {
      g.classList.toggle("selecionada", p.classe === classe);
    });
  });

  atualizarChips();
  el.editorNome.textContent = PARTES.find(p => p.classe === classe).nome;
  el.editor.hidden = false;
  el.aviso.hidden = true;
  mostrarCorNoEditor(cores[classe]);
}

/* ---------- Editor de cor ---------- */

function montarSwatches(container, lista) {
  lista.forEach(cor => {
    const sw = document.createElement("button");
    sw.type = "button";
    sw.className = "swatch";
    sw.style.background = cor;
    sw.dataset.cor = cor.toLowerCase();
    sw.title = cor.toUpperCase();
    sw.setAttribute("aria-label", "Cor " + cor.toUpperCase());
    sw.setAttribute("aria-pressed", "false");
    sw.addEventListener("click", () => escolherCor(cor));
    container.appendChild(sw);
  });
}

// Aplica uma cor na parte selecionada e atualiza o editor
function escolherCor(hex, hslExato) {
  if (!selecionada) return;
  hex = normalizarHex(hex);
  if (!hex) return;
  mudarCor(selecionada, hex);
  mostrarCorNoEditor(hex, hslExato);
}

// hslExato evita que os sliders "pulem" por arredondamento enquanto são arrastados
function mostrarCorNoEditor(hex, hslExato) {
  const [h, s, l] = hslExato || hexParaHsl(hex);

  el.editorAmostra.style.background = hex;
  if (document.activeElement !== el.hex) el.hex.value = hex.toUpperCase();
  el.hex.removeAttribute("aria-invalid");

  el.sliderH.value = h;
  el.sliderS.value = s;
  el.sliderL.value = l;
  el.valorH.textContent = Math.round(h) + "°";
  el.valorS.textContent = Math.round(s) + "%";
  el.valorL.textContent = Math.round(l) + "%";

  el.sliderS.style.background = `linear-gradient(to right, hsl(${h} 0% 50%), hsl(${h} 100% 50%))`;
  el.sliderL.style.background = `linear-gradient(to right, #000, hsl(${h} ${s}% 50%), #fff)`;
  el.areaSV.style.background =
    `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${h} 100% 50%))`;
  el.ponteiro.style.left = s + "%";
  el.ponteiro.style.top = (100 - l) + "%";
  el.areaSV.setAttribute("aria-valuetext", `Saturação ${Math.round(s)}%, luminosidade ${Math.round(l)}%`);

  document.querySelectorAll(".swatch").forEach(sw => {
    sw.setAttribute("aria-pressed", String(sw.dataset.cor === hex.toLowerCase()));
  });
}

function ligarControles() {
  // Sliders de matiz, saturação e luminosidade
  [el.sliderH, el.sliderS, el.sliderL].forEach(slider => {
    slider.addEventListener("input", () => {
      const hsl = [+el.sliderH.value, +el.sliderS.value, +el.sliderL.value];
      escolherCor(hslParaHex(...hsl), hsl);
    });
  });

  // Campo hex
  el.hex.addEventListener("input", () => {
    const hex = normalizarHex(el.hex.value);
    if (hex) escolherCor(hex);
    else el.hex.setAttribute("aria-invalid", "true");
  });
  el.hex.addEventListener("blur", () => {
    if (selecionada) el.hex.value = cores[selecionada].toUpperCase();
  });

  // Área de saturação/luminosidade: mouse, toque e teclado
  const moverSV = e => {
    const r = el.areaSV.getBoundingClientRect();
    const x = limitar((e.clientX - r.left) / r.width, 0, 1);
    const y = limitar((e.clientY - r.top) / r.height, 0, 1);
    const hsl = [+el.sliderH.value, Math.round(x * 100), Math.round((1 - y) * 100)];
    escolherCor(hslParaHex(...hsl), hsl);
  };

  el.areaSV.addEventListener("pointerdown", e => {
    el.areaSV.setPointerCapture(e.pointerId);
    moverSV(e);
  });
  el.areaSV.addEventListener("pointermove", e => {
    if (el.areaSV.hasPointerCapture(e.pointerId)) moverSV(e);
  });
  el.areaSV.addEventListener("keydown", e => {
    const passo = e.shiftKey ? 10 : 1;
    let s = +el.sliderS.value;
    let l = +el.sliderL.value;
    if (e.key === "ArrowRight") s += passo;
    else if (e.key === "ArrowLeft") s -= passo;
    else if (e.key === "ArrowUp") l += passo;
    else if (e.key === "ArrowDown") l -= passo;
    else return;
    e.preventDefault();
    const hsl = [+el.sliderH.value, limitar(s, 0, 100), limitar(l, 0, 100)];
    escolherCor(hslParaHex(...hsl), hsl);
  });

  // Ações
  el.btnBaixar.addEventListener("click", baixarPng);

  el.btnRestaurar.addEventListener("click", () => {
    aplicarPaleta(PALETAS_PRONTAS[0]);
    avisar("Cores originais restauradas");
  });

  el.btnAjuda.addEventListener("click", () => el.ajuda.showModal());
  el.ajuda.addEventListener("click", e => {
    if (e.target === el.ajuda) el.ajuda.close(); // clique fora da caixa fecha
  });
}

/* ---------- Exportação ---------- */

function baixarPng() {
  const clone = svg().cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.querySelectorAll(".selecionada").forEach(n => n.classList.remove("selecionada"));

  const [, , largura = 1062, altura = 1504] =
    (clone.getAttribute("viewBox") || "").split(/\s+/).map(Number);

  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml;charset=utf-8" })
  );

  const img = new Image();

  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = largura * ESCALA_PNG;
    canvas.height = altura * ESCALA_PNG;
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);

    canvas.toBlob(blob => {
      if (!blob) return avisar("Não foi possível gerar a imagem");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "logo-rino-cores.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      avisar("Logo baixado em PNG");
    }, "image/png");
  };

  img.onerror = () => {
    URL.revokeObjectURL(url);
    avisar("Não foi possível gerar a imagem. Tente de novo.");
  };

  img.src = url;
}

/* ---------- Aviso rápido ---------- */

let timerAviso;

function avisar(texto) {
  el.toast.textContent = texto;
  el.toast.classList.add("visivel");
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => el.toast.classList.remove("visivel"), 2200);
}

/* ---------- Utilitários de cor ---------- */

function limitar(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function normalizarHex(hex) {
  hex = String(hex).trim();
  if (!hex.startsWith("#")) hex = "#" + hex;
  return /^#[0-9a-f]{6}$/i.test(hex) ? hex.toLowerCase() : null;
}

function hexParaHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }

  return [h, s * 100, l * 100];
}

function hslParaHex(h, s, l) {
  s /= 100;
  l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  const hex = v => Math.round(v * 255).toString(16).padStart(2, "0");
  return "#" + hex(f(0)) + hex(f(8)) + hex(f(4));
}

document.addEventListener("DOMContentLoaded", iniciar);
