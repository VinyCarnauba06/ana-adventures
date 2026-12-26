// src/core/config.js — constantes globais e paleta do Ana's Adventure

const CFG = {
  W: 1280,
  H: 720,
  UNIT: 40,
  FONT_DISPLAY: "'Fredoka', 'Trebuchet MS', 'Segoe UI', sans-serif",
  FONT_TEXT: "'Nunito', 'Segoe UI', Arial, sans-serif",

  // Paleta principal: Grifinória (carmesim + dourado), Nordeste (turquesa + coral),
  // Stranger Things (neon vermelho + azul profundo) e Brasília (céu dourado + mármore)
  C: {
    crimson:     '#a61c2b',
    crimsonDeep: '#6b0f1a',
    crimsonSoft: '#f6c8ce',
    gold:        '#f2c14e',
    goldBright:  '#ffe28a',
    goldDeep:    '#c99220',
    cream:       '#fff7ea',
    ink:         '#23141c',
    plum:        '#2b0d17',
    turquoise:   '#17b8c9',
    oceanDeep:   '#0a5e78',
    sand:        '#f5deb3',
    coral:       '#ff6f59',
    upsideRed:   '#e6293d',
    upsideBlue:  '#121a3a',
    emerald:     '#1d8f6e',
    stageBlue:     '#005da8',
    stageGreen:    '#008a4e',
    marble:      '#f5f3ef'
  }
}

// Dev/QA: parâmetros de URL (?scene=title|recife|maceio|brasilia|finale|interlude&fast=1)
const QS = new URLSearchParams(location.search)
