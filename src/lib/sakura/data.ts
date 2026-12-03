// Datos de demostración coherentes con las capturas del desk (11-14 nov, after-hours)
import { mulberry32, seriesFromWaypoints } from './fmt';

/* ---------------------------------- MidAsk --------------------------------- */

export type SignalRow = {
  id: string;
  hora: string;
  ticker: string;
  color: string;
  tipo: 'PUT' | 'CALL';
  strike: string;
  vol: number;
  oi: number;
  delta: number;
  theta: string;
  estado: 'ok' | 'cancela';
  estadoTxt: string;
  contrato: string;
  dte: number;
  bid: number;
  ask: number;
  mid: number;
  midActivo: number;
  sale: number;
  saleActivo: number;
  pnl: number;
  pnlPct: number;
  stop: number;
  stopPct: number;
  stopActivo: number;
  stopUsd: number;
  seDio: 'si' | 'no';
  trader: 'Wil' | 'Meli' | null;
};

export const MIDASK_META = {
  total: 2907,
  fecha: '13 nov, 15:59',
  wilCount: 9,
  wilGood: 1,
  wilBad: 0,
  meliCount: 0,
  meliGood: 0,
  meliBad: 0,
  seDioSi: 74,
  seDioNo: 93,
  wkTrades: 47,
};

export const MIDASK_ROWS: SignalRow[] = [
  {
    id: 's1', hora: '15:59', ticker: 'MU', color: '#2E7DD1', tipo: 'PUT', strike: '$725',
    vol: 204, oi: 272, delta: 0.34, theta: '-0.79 (17%)', estado: 'ok',
    estadoTxt: 'ya negociaba al MID al avisar · pon la venta al ASK',
    contrato: '.MU261224P725', dte: 41, bid: 43.20, ask: 48.00,
    mid: 45.60, midActivo: 777.54, sale: 48.00, saleActivo: 770.42,
    pnl: 240, pnlPct: 5, stop: 31.92, stopPct: 30, stopActivo: 981.13, stopUsd: -1368,
    seDio: 'si', trader: 'Wil',
  },
  {
    id: 's2', hora: '15:59', ticker: 'AMD', color: '#D64072', tipo: 'CALL', strike: '$580',
    vol: 2328, oi: 4760, delta: 0.24, theta: '0 s/d', estado: 'ok',
    estadoTxt: 'ya negociaba al MID al avisar · pon la venta al ASK',
    contrato: '.AMD261220C580', dte: 7, bid: 7.25, ask: 7.95,
    mid: 7.60, midActivo: 533.67, sale: 7.95, saleActivo: 535.12,
    pnl: 35, pnlPct: 5, stop: 5.32, stopPct: 30, stopActivo: 524.25, stopUsd: -228,
    seDio: 'si', trader: 'Wil',
  },
  {
    id: 's3', hora: '15:58', ticker: 'QQQ', color: '#5A9FD4', tipo: 'CALL', strike: '$660',
    vol: 212, oi: 5577, delta: 0.76, theta: '0 s/d', estado: 'cancela',
    estadoTxt: '16:28 · no_entres_cancela',
    contrato: '.QQQ261220C660', dte: 7, bid: 24.29, ask: 24.90,
    mid: 24.59, midActivo: 679.51, sale: 24.90, saleActivo: 679.91,
    pnl: 30, pnlPct: 1, stop: 17.22, stopPct: 30, stopActivo: 669.78, stopUsd: -738,
    seDio: 'no', trader: null,
  },
  {
    id: 's4', hora: '15:58', ticker: 'AMD', color: '#D64072', tipo: 'CALL', strike: '$575',
    vol: 200, oi: 1228, delta: 0.32, theta: '0 s/d', estado: 'ok',
    estadoTxt: 'ya negociaba al MID al avisar · pon la venta al ASK',
    contrato: '.AMD261217C575', dte: 14, bid: 13.30, ask: 14.50,
    mid: 13.90, midActivo: 534.60, sale: 14.50, saleActivo: 536.40,
    pnl: 60, pnlPct: 4, stop: 9.73, stopPct: 30, stopActivo: 521.63, stopUsd: -417,
    seDio: 'si', trader: 'Wil',
  },
  {
    id: 's5', hora: '15:58', ticker: 'PLTR', color: '#17171B', tipo: 'PUT', strike: '$177.5',
    vol: 346, oi: 537, delta: 0.77, theta: '0 s/d', estado: 'cancela',
    estadoTxt: '16:28 · no_entres_cancela',
    contrato: '.PLTR261212P177.5', dte: 7, bid: 10.90, ask: 11.50,
    mid: 11.20, midActivo: 167.64, sale: 11.50, saleActivo: 167.25,
    pnl: 30, pnlPct: 3, stop: 7.84, stopPct: 30, stopActivo: 172.01, stopUsd: -336,
    seDio: 'no', trader: null,
  },
  {
    id: 's6', hora: '15:58', ticker: 'AMD', color: '#D64072', tipo: 'CALL', strike: '$700',
    vol: 2470, oi: 4840, delta: 0.11, theta: '0 s/d', estado: 'cancela',
    estadoTxt: '16:28 · no_entres_cancela',
    contrato: '.AMD261218C700', dte: 35, bid: 4.65, ask: 5.25,
    mid: 4.95, midActivo: 534.54, sale: 5.25, saleActivo: 537.32,
    pnl: 30, pnlPct: 6, stop: 3.47, stopPct: 30, stopActivo: 520.84, stopUsd: -148,
    seDio: 'no', trader: null,
  },
  {
    id: 's7', hora: '15:57', ticker: 'SPY', color: '#0F172A', tipo: 'CALL', strike: '$755',
    vol: 1840, oi: 6412, delta: 0.41, theta: '-0.42 (9%)', estado: 'ok',
    estadoTxt: 'ya negociaba al MID al avisar · pon la venta al ASK',
    contrato: '.SPY261120C755', dte: 7, bid: 4.11, ask: 4.36,
    mid: 4.24, midActivo: 756.02, sale: 4.36, saleActivo: 756.51,
    pnl: 30, pnlPct: 4, stop: 2.97, stopPct: 30, stopActivo: 749.10, stopUsd: -127,
    seDio: 'si', trader: 'Wil',
  },
  {
    id: 's8', hora: '15:57', ticker: 'NVDA', color: '#76B900', tipo: 'PUT', strike: '$160',
    vol: 3112, oi: 8830, delta: 0.29, theta: '-0.11 (14%)', estado: 'ok',
    estadoTxt: 'ya negociaba al MID al avisar · pon la venta al ASK',
    contrato: '.NVDA261220P160', dte: 7, bid: 2.84, ask: 3.09,
    mid: 2.96, midActivo: 161.02, sale: 3.09, saleActivo: 160.38,
    pnl: 30, pnlPct: 5, stop: 2.07, stopPct: 30, stopActivo: 166.80, stopUsd: -89,
    seDio: 'si', trader: 'Wil',
  },
  {
    id: 's9', hora: '15:56', ticker: 'META', color: '#0081FB', tipo: 'CALL', strike: '$645',
    vol: 918, oi: 2340, delta: 0.19, theta: '0 s/d', estado: 'cancela',
    estadoTxt: '16:12 · no_entres_cancela',
    contrato: '.META261220C645', dte: 7, bid: 6.85, ask: 7.35,
    mid: 7.10, midActivo: 637.11, sale: 7.35, saleActivo: 636.02,
    pnl: 30, pnlPct: 3, stop: 4.97, stopPct: 30, stopActivo: 652.40, stopUsd: -238,
    seDio: 'no', trader: null,
  },
];

// Pool para señales "en vivo" que aparecen cada pocos segundos
export const MIDASK_LIVE_POOL: Omit<SignalRow, 'id' | 'hora'>[] = [
  {
    ticker: 'QQQ', color: '#5A9FD4', tipo: 'PUT', strike: '$672', vol: 164, oi: 890,
    delta: 0.36, theta: '-0.18 (11%)', estado: 'ok',
    estadoTxt: 'ya negociaba al MID al avisar · pon la venta al ASK',
    contrato: '.QQQ261220P672', dte: 7, bid: 3.42, ask: 3.78, mid: 3.60,
    midActivo: 674.20, sale: 3.78, saleActivo: 673.42, pnl: 36, pnlPct: 5,
    stop: 2.52, stopPct: 30, stopActivo: 682.60, stopUsd: -108, seDio: 'si', trader: 'Wil',
  },
  {
    ticker: 'TSLA', color: '#E82127', tipo: 'CALL', strike: '$420', vol: 1204, oi: 3120,
    delta: 0.27, theta: '-0.24 (8%)', estado: 'ok',
    estadoTxt: 'ya negociaba al MID al avisar · pon la venta al ASK',
    contrato: '.TSLA261121C420', dte: 8, bid: 9.85, ask: 10.45, mid: 10.15,
    midActivo: 416.30, sale: 10.45, saleActivo: 415.10, pnl: 30, pnlPct: 3,
    stop: 7.11, stopPct: 30, stopActivo: 425.90, stopUsd: -304, seDio: 'no', trader: 'Meli',
  },
  {
    ticker: 'GOOG', color: '#34A853', tipo: 'PUT', strike: '$295', vol: 402, oi: 1510,
    delta: 0.31, theta: '-0.09 (9%)', estado: 'ok',
    estadoTxt: 'ya negociaba al MID al avisar · pon la venta al ASK',
    contrato: '.GOOG261219P295', dte: 6, bid: 2.62, ask: 2.94, mid: 2.78,
    midActivo: 299.60, sale: 2.94, saleActivo: 298.88, pnl: 32, pnlPct: 6,
    stop: 1.95, stopPct: 30, stopActivo: 305.20, stopUsd: -83, seDio: 'si', trader: 'Wil',
  },
];

/* --------------------------- Análisis Multisesión --------------------------- */

export type MuroRow = {
  ticker: string;
  nombre: string;
  banderas: string[];
  logo: string;
  precio: number;
  chg: number;
  chgTxt: string;
  iv: number;
  sigma: number;
  max: number;
  min: number;
  cw: number | null;
  pw: number | null;
  iman: number | null;
  mp: number | null;
  gex: string;
  dp: number;
  dpC: number; dpCp: number;
  dpP: number; dpPp: number;
  pre: number;
  preC: number; preCp: number;
  preP: number; prePp: number;
};

export type Sector = { key: string; label: string; rows: MuroRow[] };

export const MUROS_SECTORS: Sector[] = [
  {
    key: 'M', label: 'ÍNDICES Y ETF',
    rows: [
      { ticker: 'SPY', nombre: 'SPDR S&P 500', banderas: ['🇺🇸', '9'], logo: '#0F172A', precio: 756.08, chg: 0.23, chgTxt: '+$1.73 sobre el cierre de ayer', iv: 23.96, sigma: 5.25, max: 756.08, min: 756.08, cw: 754, pw: 749, iman: 749, mp: 758, gex: '—', dp: 652.0e6, dpC: 322.4e6, dpCp: 49, dpP: 332.2e6, dpPp: 51, pre: 139.8e6, preC: 69.9e6, preCp: 50, preP: 65.0e6, prePp: 50 },
      { ticker: 'VIX', nombre: 'Volatility', banderas: ['🇺🇸', '2'], logo: '#1F2937', precio: 19.50, chg: 1.21, chgTxt: '+$0.23', iv: 96.53, sigma: 12.03, max: 0, min: 0, cw: null, pw: null, iman: null, mp: null, gex: '—', dp: 647.3e6, dpC: 322.8e6, dpCp: 50, dpP: 324.5e6, dpPp: 50, pre: 154.4e6, preC: 89.8e6, preCp: 58, preP: 64.6e6, prePp: 42 },
      { ticker: 'QQQ', nombre: 'Invesco QQQ', banderas: ['🇺🇸', '2'], logo: '#4695EB', precio: 668.50, chg: 0.24, chgTxt: '+$1.63 sobre el cierre de hoy', iv: 23.22, sigma: 8.10, max: 668.50, min: 668.50, cw: 680, pw: 674, iman: 678, mp: 666, gex: '—', dp: 647.3e6, dpC: 322.8e6, dpCp: 50, dpP: 324.5e6, dpPp: 50, pre: 154.4e6, preC: 89.8e6, preCp: 58, preP: 64.6e6, prePp: 42 },
      { ticker: 'EWZ', nombre: 'Brasil', banderas: ['🇧🇷', '2'], logo: '#1E7A46', precio: 32.22, chg: -0.09, chgTxt: 'so_00,01 sobre el cierre de hoy', iv: 75.75, sigma: 6.49, max: 32.22, min: 32.22, cw: 33, pw: 31.5, iman: 32.5, mp: 32, gex: '—', dp: 120e3, dpC: 85e3, dpCp: 71, dpP: 35e3, dpPp: 29, pre: 346e3, preC: 178e3, preCp: 51, preP: 168e3, prePp: 49 },
    ],
  },
  {
    key: 'T', label: 'TECNOLOGÍA DE LA INFORMACIÓN',
    rows: [
      { ticker: 'NVDA', nombre: 'Nvidia', banderas: ['🇺🇸', '8'], logo: '#76B900', precio: 166.58, chg: 2.29, chgTxt: '+$3.73 sobre el cierre de hoy', iv: 132.12, sigma: 6.35, max: 168.38, min: 166.58, cw: 165, pw: 160, iman: 165, mp: 157.5, gex: '—', dp: 178.3e6, dpC: 111.9e6, dpCp: 63, dpP: 66.4e6, dpPp: 37, pre: 160.3e6, preC: 87.7e6, preCp: 55, preP: 71.4e6, prePp: 45 },
      { ticker: 'AAPL', nombre: 'Apple', banderas: ['🇺🇸', '8'], logo: '#E5E7EB', precio: 356.15, chg: 0.35, chgTxt: '+$1.24 sobre el cierre de hoy', iv: 26.76, sigma: 5.57, max: 358.15, min: 356.15, cw: 357.5, pw: 355, iman: 355, mp: 355, gex: '—', dp: 51.7e6, dpC: 16.0e6, dpCp: 31, dpP: 35.7e6, dpPp: 69, pre: 27.3e6, preC: 8.6e6, preCp: 31, preP: 18.7e6, prePp: 69 },
      { ticker: 'MSFT', nombre: 'Microsoft', banderas: ['🇺🇸', '8'], logo: '#00A4EF', precio: 512.77, chg: -2.12, chgTxt: '-$11.11 sobre el cierre de hoy', iv: 53.96, sigma: 8.02, max: 517.27, min: 512.77, cw: 525, pw: 520, iman: 525, mp: 525, gex: '—', dp: 29.6e6, dpC: 4.5e6, dpCp: 15, dpP: 25.0e6, dpPp: 85, pre: 27.0e6, preC: 4.2e6, preCp: 16, preP: 22.7e6, prePp: 84 },
      { ticker: 'PLTR', nombre: 'Palantir', banderas: ['🇺🇸', '8'], logo: '#131316', precio: 170.60, chg: 1.14, chgTxt: '+$2.61 sobre el cierre de hoy', iv: 76.70, sigma: 4.01, max: 170.60, min: 170.40, cw: 170, pw: 165, iman: 165, mp: 165, gex: '—', dp: 16.2e6, dpC: 11.4e6, dpCp: 71, dpP: 4.8e6, dpPp: 29, pre: 21.6e6, preC: 17.7e6, preCp: 82, preP: 3.9e6, prePp: 18 },
      { ticker: 'INTC', nombre: 'Intel', banderas: ['🇺🇸', '8'], logo: '#0068B5', precio: 60.60, chg: 1.58, chgTxt: '+$0.94 sobre el cierre de hoy', iv: 117.12, sigma: 1.94, max: 60.60, min: 60.60, cw: 60, pw: 58, iman: 60, mp: 59, gex: '—', dp: 12.6e6, dpC: 10.0e6, dpCp: 79, dpP: 2.6e6, dpPp: 21, pre: 12.6e6, preC: 12.0e6, preCp: 95, preP: 0.6e6, prePp: 5 },
    ],
  },
  {
    key: 'C', label: 'SERVICIOS DE COMUNICACIÓN',
    rows: [
      { ticker: 'GOOG', nombre: 'Alphabet', banderas: ['🇺🇸', '5'], logo: '#34A853', precio: 296.45, chg: 1.33, chgTxt: '+$3.91 sobre el cierre de hoy', iv: 26.43, sigma: 4.92, max: 296.45, min: 296.45, cw: 295, pw: 290, iman: 290, mp: 290, gex: '—', dp: 6.3e6, dpC: 3.0e6, dpCp: 48, dpP: 3.3e6, dpPp: 52, pre: 9.0e6, preC: 6.6e6, preCp: 73, preP: 2.4e6, prePp: 27 },
      { ticker: 'META', nombre: 'Meta', banderas: ['🇺🇸', '5'], logo: '#0081FB', precio: 623.79, chg: -2.79, chgTxt: '-$17.90 sobre el cierre de hoy', iv: 39.91, sigma: 11.22, max: 632.79, min: 623.79, cw: 645, pw: 635, iman: 642.5, mp: 625, gex: '—', dp: 141.3e6, dpC: 138.7e6, dpCp: 98, dpP: 2.7e6, dpPp: 2, pre: 27.6e6, preC: 26.1e6, preCp: 94, preP: 1.5e6, prePp: 6 },
    ],
  },
  {
    key: 'D', label: 'CONSUMO DISCRECIONAL',
    rows: [
      { ticker: 'AMZN', nombre: 'Amazon', banderas: ['🇺🇸', '5'], logo: '#FF9900', precio: 264.40, chg: -1.14, chgTxt: '-$3.04 sobre el cierre de hoy', iv: 30.25, sigma: 4.78, max: 267.83, min: 263.42, cw: 270, pw: 260, iman: 267.5, mp: 265, gex: '—', dp: 18.4e6, dpC: 11.2e6, dpCp: 61, dpP: 7.2e6, dpPp: 39, pre: 6.1e6, preC: 4.0e6, preCp: 65, preP: 2.1e6, prePp: 35 },
      { ticker: 'TSLA', nombre: 'Tesla', banderas: ['🇺🇸', '5'], logo: '#E82127', precio: 416.16, chg: 0.76, chgTxt: '+$3.14 sobre el cierre de hoy', iv: 58.34, sigma: 7.42, max: 418.22, min: 413.90, cw: 420, pw: 405, iman: 415, mp: 412, gex: '—', dp: 24.7e6, dpC: 13.1e6, dpCp: 53, dpP: 11.6e6, dpPp: 47, pre: 9.8e6, preC: 5.2e6, preCp: 53, preP: 4.6e6, prePp: 47 },
    ],
  },
];

/* --------------------------------- Terminal --------------------------------- */

export const TERMINAL_TICKERBAR = [
  { ticker: 'QQQ', precio: 674.26, chg: -0.82 },
  { ticker: 'SPX', precio: 7136.26, chg: -2.65 },
  { ticker: 'VIX', precio: 19.30, chg: 0.0 },
  { ticker: 'NVDA', precio: 161.04, chg: -1.11 },
  { ticker: 'MSFT', precio: 522.46, chg: -0.22 },
  { ticker: 'AMZN', precio: 264.40, chg: -1.14 },
  { ticker: 'PLTR', precio: 165.40, chg: -1.54 },
  { ticker: 'TSLA', precio: 416.16, chg: 0.76 },
  { ticker: 'META', precio: 637.03, chg: -2.73 },
  { ticker: 'AAPL', precio: 355.40, chg: -0.34 },
  { ticker: 'GOOG', precio: 299.78, chg: -0.40 },
  { ticker: 'INTC', precio: 60.60, chg: 1.58 },
];

export const WATCHLIST = [
  { ticker: 'VIX', nombre: 'CBOE MARKET VOLATILITY MKT VOLATILITY', precio: 19.30, chg: 0.0, chgAbs: 0.0, logo: '#1F2937' },
  { ticker: 'SPY', nombre: 'SPDR S&P 500 ETF Trust', precio: 749.51, chg: -0.64, chgAbs: -4.86, logo: '#0F172A' },
  { ticker: 'QQQ', nombre: 'Invesco QQQ Trust, Series 1', precio: 674.26, chg: -0.83, chgAbs: -5.63, logo: '#4695EB' },
  { ticker: 'NVDA', nombre: 'Nvidia Corp', precio: 161.04, chg: -1.11, chgAbs: -1.81, logo: '#76B900' },
  { ticker: 'MSFT', nombre: 'Microsoft Corp', precio: 522.46, chg: -0.27, chgAbs: -1.42, logo: '#00A4EF' },
  { ticker: 'AMZN', nombre: 'Amazon Com Inc', precio: 264.40, chg: -1.14, chgAbs: -3.04, logo: '#FF9900', selected: true },
  { ticker: 'PLTR', nombre: 'Palantir Technologies Inc. Class A Common St', precio: 165.40, chg: -1.54, chgAbs: -2.59, logo: '#131316' },
  { ticker: 'SPCX', nombre: 'Space Exploration Technologies Corp. Class Common St', precio: 135.26, chg: -2.06, chgAbs: -2.85, logo: '#3B82F6' },
];

export const GEX_EXPIRIES = ['Nov 16', 'Nov 18', 'Nov 20', 'Nov 23', 'Nov 25', 'Nov 27', 'Dec 4', 'Dec 11'];
export const GEX_STRIKES = [270, 267.5, 265, 262.5, 260, 257.5, 255];

// Matriz GEX coherente (Net GEX -$6.5M · imán 267.50 · CW 270 · PW 260)
export const GEX_MATRIX: { v: number; chip?: 'iman' | 'cw' | 'pw' }[][] = (() => {
  const rnd = mulberry32(41);
  const rows: { v: number; chip?: 'iman' | 'cw' | 'pw' }[][] = [];
  for (let s = 0; s < GEX_STRIKES.length; s++) {
    const row: { v: number; chip?: 'iman' | 'cw' | 'pw' }[] = [];
    for (let e = 0; e < GEX_EXPIRIES.length; e++) {
      let v = (rnd() - 0.62) * 2.4e6;
      if (e === 0) v *= 1.6;
      row.push({ v });
    }
    rows.push(row);
  }
  // anclas visibles en la captura
  rows[0][0] = { v: -6.9e3 };
  rows[0][1] = { v: -1.2e3 };
  rows[0][2] = { v: 66.4e6 };
  rows[0][3] = { v: 66.9e3 };
  rows[0][4] = { v: -1.1e3 };
  rows[0][5] = { v: 6.9e3, chip: 'cw' };
  rows[0][6] = { v: 34.4e3, chip: 'cw' };
  rows[0][7] = { v: 3.14e6 };
  rows[1][0] = { v: 1.2e6, chip: 'iman' };
  rows[1][2] = { v: -2.1e6 };
  rows[2][0] = { v: -6.4e3 };
  rows[2][2] = { v: 38.8e6 };
  rows[2][3] = { v: 245e3 };
  rows[2][5] = { v: 1.9e6 };
  rows[3][1] = { v: -3.3e6 };
  rows[3][2] = { v: -12.8e6 };
  rows[3][3] = { v: -3.7e6 };
  rows[4][5] = { v: 55.3e6 };
  rows[4][6] = { v: 880.1e3, chip: 'pw' };
  rows[5][1] = { v: -1.2e6 };
  rows[5][2] = { v: -9.0e6 };
  rows[6][2] = { v: 606.5e3 };
  rows[6][6] = { v: 880.1e3, chip: 'pw' };
  return rows;
})();

export const GEX_META = { net: -6.5e6, iman: 267.5, cw: 270, pw: 260, notional: 878.5e6, oi: 32.8e3, volume: 90.2e3 };

export const LADDER_STRIKES = [310, 305, 302.5, 300, 297.5, 295, 292.5, 290, 287.5, 285, 282.5, 280, 277.5, 275];

export const GEX_LADDER: { strike: number; call: number; put: number; oi: number }[] = (() => {
  const rnd = mulberry32(7);
  return LADDER_STRIKES.map((strike) => {
    const call = (rnd() ** 2.2) * 7e6;
    const put = -(rnd() ** 2.4) * 2.2e6;
    const oi = Math.round((rnd() ** 1.6) * 610e3 + 800);
    return { strike, call, put, oi };
  });
})();

export const GEX_LADDER_META = { net: -8.2e6, notional: 878.5e6, flip: 265.19 };

export const LEG_STRIKES = [270, 267.5, 265, 262.5, 260, 257.5, 255];
export const LEG_BARS: { strike: number; a: number; b: number; c: number; d: number }[] = (() => {
  const rnd = mulberry32(23);
  return LEG_STRIKES.map((strike) => ({
    strike,
    a: (rnd() * 0.9 + 0.1) * 1,
    b: rnd() * 0.55,
    c: rnd() * 0.38,
    d: rnd() * 0.3,
  }));
})();

export const TERMINAL_META = {
  singleLegPct: 92.5,
  singleLeg: 670.8e3,
  multiLeg: 47.0e3,
  netCall: -66.2e3,
  netPut: -82.3e3,
  net: -148.5e3,
};

// Serie intradía AMZN (precio) y premium neto acumulado
export const INTRADAY_N = 79;
export const AMZN_PRICE = seriesFromWaypoints(
  [[0, 267.9], [0.12, 265.6], [0.25, 264.1], [0.4, 265.3], [0.52, 263.6], [0.66, 263.2], [0.78, 262.7], [0.88, 266.1], [1, 264.4]],
  INTRADAY_N,
  0.35,
  99
);
export const NET_PREMIUM = seriesFromWaypoints(
  [[0, -12e3], [0.18, -38e3], [0.34, -62e3], [0.5, -96e3], [0.62, -121e3], [0.76, -158e3], [0.9, -121e3], [1, -148.5e3]],
  INTRADAY_N,
  9e3,
  131
);
export const CALL_PREMIUM = seriesFromWaypoints(
  [[0, 8e3], [0.2, -14e3], [0.4, -38e3], [0.6, -52e3], [0.8, -48e3], [1, -66.2e3]],
  INTRADAY_N,
  6e3,
  317
);
export const PUT_PREMIUM = seriesFromWaypoints(
  [[0, -6e3], [0.2, 22e3], [0.4, 41e3], [0.6, 63e3], [0.8, 74e3], [1, 82.3e3]],
  INTRADAY_N,
  6e3,
  503
);

export const X_LABELS = ['09:30', '10:48', '12:06', '13:23', '14:41', '15:59'];

export const SEEN_LOGOS: Record<string, string> = {
  SPY: '#0F172A', QQQ: '#4695EB', NVDA: '#76B900', MSFT: '#00A4EF', AMZN: '#FF9900',
  PLTR: '#131316', TSLA: '#E82127', META: '#0081FB', AAPL: '#E5E7EB', GOOG: '#34A853',
  INTC: '#0068B5', VIX: '#1F2937', MU: '#2E7DD1', AMD: '#D64072', EWZ: '#1E7A46', SPCX: '#3B82F6',
};
