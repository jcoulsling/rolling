// UI kit for Chongqing Roll: the drawn icons, the stage data the screens need, and the small bits of markup they share.
// Art direction: the city's own wayfinding. White enamel station signs, a route line in the stage's colour, and floor numbers.
import { lay } from './shorts.js';
import { STAGES, buildStage } from './levels.js';

// ---------- icons. Solid shapes on a 48 grid. Strokes painted with var(--cut,#0b2126) carve into the shape.
const S = (d, w = 5, x = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const F = d => `<path d="${d}" fill="currentColor"/>`;
const X = (d, w = 3) => `<path d="${d}" fill="none" stroke="var(--cut,#0b2126)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const wrap = (b, c = '') => `<svg class="i ${c}" viewBox="0 0 48 48" aria-hidden="true">${b}</svg>`;
const P = {
  hat: F('M10 30c-1-12 4-22 14-22s15 10 14 22c4 1 7 2.500 7 4.500 0 3.500-10 5.500-21 5.500S3 38 3 34.500c0-2 3-3.500 7-4.500zm1.500-3.500C15 28.500 19 29 24 29s9-.5 12.500-2.500l-.2-3.500C33 24.800 29 25.400 24 25.400S15 24.800 11.700 23z'),
  brolly: F('M24 3a2 2 0 0 1 2 2v1.600C37 7.600 45 15.500 45.500 26c-2-2.500-6-3.500-9.500-1-2.500-2.800-7-3.300-10-.9V38a7 7 0 0 1-14 0h4a3 3 0 0 0 6 0V24.100c-3-2.400-7.500-1.900-10 .9-3.500-2.500-7.500-1.500-9.500 1C3 15.500 11 7.600 22 6.600V5a2 2 0 0 1 2-2z'),
  sun: '<circle cx="24" cy="24" r="10" fill="currentColor"/>' + S('M24 3.500v6M24 38.500v6M3.500 24h6M38.500 24h6M9.500 9.500l4.200 4.200M34.300 34.300l4.200 4.200M38.500 9.500l-4.200 4.200M13.700 34.300l-4.200 4.200', 4.600),
  phone: F('M15 2h18a4 4 0 0 1 4 4v36a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z') + X('M16 9h16v24H16zM22 39.500h4', 3.400),
  calm: S('M3 17c5-6 10-6 15 0s10 6 15 0 8-6 12-2M3 32c5-6 10-6 15 0s10 6 15 0 8-6 12-2', 5),
  big: F('M2 40L14 8h6l12 32h-7l-2.600-7.500H11.600L9 40zM13.600 26.500h6.800L17 16.500zM31 40l7.500-20h4L48 40h-5l-1.300-4h-5.200L35 40z'),
  eye: F('M24 9c11 0 19 9 22 15-3 6-11 15-22 15S5 30 2 24C5 18 13 9 24 9zm0 6a9 9 0 1 0 0 18 9 9 0 0 0 0-18z') + '<circle cx="24" cy="24" r="4.500" fill="currentColor"/>',
  pen: F('M34 4.500l9.500 9.500-4.800 4.800-9.500-9.500zM26.500 12l9.500 9.500L17 40.500 5 43l2.500-12z'),
  rub: F('M28 6.500c1.500-1.500 3.800-1.500 5.300 0L42 15.200c1.500 1.500 1.500 3.800 0 5.300L27.500 35 13.500 21zM11 23.500L25 37.500l-3.500 3.500H12l-6-6c-1.500-1.500-1.500-3.800 0-5.300zM26 41h18v4H26z'),
  hill: F('M2 41L17 14c1-1.800 3.200-1.800 4.200 0l7 12.500 3-4.700c1-1.500 3-1.500 4 0L46 41z') + X('M14 27l3.500-2.500 3.500 3 3.500-2.500', 2.800),
  cube: F('M24 3l18 9.500-18 9.500L6 12.500zM4 16l18 9.500V45L4 35.500zM44 16v19.500L26 45V25.500z'),
  move: F('M24 2l7 8h-4.500v11.500H38V17l8 7-8 7v-4.500H26.500V38H31l-7 8-7-8h4.500V26.500H10V31l-8-7 8-7v4.500h11.500V10H17z'),
  undo: F('M19 5v9h9c9 0 15 6 15 14.500S37 43 28 43H12v-6h15.500c5.500 0 9-3.500 9-8.500s-3.500-8.500-9-8.500H19v9L4 17z'),
  bin: F('M18 4h12l2 4h10v5H6V8h10zM9 16h30l-2.500 27c-.1 1.200-1 2-2.200 2H13.700c-1.200 0-2.100-.8-2.200-2z') + X('M19 22l1 17M29 22l-1 17', 3),
  share: F('M24 2l10 11h-7v17h-6V13h-7zM7 21h10v6h-4v13h22V27h-4v-6h10v25H7z'),
  pal: F('M24 4c12 0 21 8 21 18 0 7-5 10-10 10h-5c-3 0-4 2-3 5s0 7-4 7C11 44 3 35 3 24S12 4 24 4z') + '<circle cx="14" cy="17" r="3.500" fill="var(--cut,#0b2126)"/><circle cx="25" cy="12" r="3.500" fill="var(--cut,#0b2126)"/><circle cx="35" cy="19" r="3.500" fill="var(--cut,#0b2126)"/><circle cx="11.500" cy="28" r="3.500" fill="var(--cut,#0b2126)"/>',
  pad: F('M3 32h42v6H3zM7 40h5v6H7zM36 40h5v6h-5zM24 4l10 12h-6v12h-8V16h-6z'),
  gap: F('M2 26h14v18H2zM32 26h14v18H32z') + S('M11 19C16 6 32 6 37 19', 4.600) + F('M30 17l13-2-5 9z'),
  loop: S('M3 42h20a15 15 0 1 0-2 0h24', 6),
  crate: F('M4 6h40v36H4z') + X('M11 13h26v22H11zM11 13l26 22', 3.400),
  wall: F('M3 8h42v32H3z') + X('M3 18.700h42M3 29.300h42M17 8v10.700M32 8v10.700M10 18.700v10.600M24.500 18.700v10.600M39 18.700v10.600M17 29.300V40M32 29.300V40', 2.600),
  shop: F('M24 3c5.500 0 9.500 4 9.500 9.500V15H41l3 27.500c.1 1.200-.8 2.500-2 2.500H6c-1.200 0-2.100-1.300-2-2.500L7 15h7.500v-2.500C14.500 7 18.500 3 24 3zm0 4.500c-3 0-5 2-5 5V15h10v-2.500c0-3-2-5-5-5zM16.500 19a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zm15 0a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z'),
  chip: `<g transform="scale(.1875)"><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24ZM60.4,71.72,77.47,88.79a63.66,63.66,0,0,0-13,31.21H40.37A87.6,87.6,0,0,1,60.4,71.72ZM40.37,136H64.52a63.66,63.66,0,0,0,13,31.21L60.4,184.28A87.6,87.6,0,0,1,40.37,136ZM120,215.63a87.6,87.6,0,0,1-48.28-20l17.07-17.07A63.66,63.66,0,0,0,120,191.48Zm0-151.11a63.66,63.66,0,0,0-31.21,13L71.72,60.4a87.6,87.6,0,0,1,48.28-20ZM215.63,120H191.48a63.66,63.66,0,0,0-12.95-31.21L195.6,71.72A87.6,87.6,0,0,1,215.63,120ZM136,40.37a87.6,87.6,0,0,1,48.28,20L167.21,77.47a63.66,63.66,0,0,0-31.21-13Zm0,175.26V191.48a63.66,63.66,0,0,0,31.21-12.95l17.07,17.07A87.6,87.6,0,0,1,136,215.63Zm59.6-31.35-17.07-17.07A63.66,63.66,0,0,0,191.48,136h24.15A87.6,87.6,0,0,1,195.6,184.28Z" fill="currentColor"/></g>`, // Phosphor, MIT
  gift: F('M17 4c3.500 0 5.800 3 7 6 1.200-3 3.500-6 7-6a5.500 5.500 0 0 1 4.500 9H43c1.100 0 2 .9 2 2v7H27v-7h-6v7H3v-7c0-1.100.9-2 2-2h7.500A5.500 5.500 0 0 1 17 4zM5.500 25H21v19H7.500c-1.100 0-2-.9-2-2zM27 25h15.500v17c0 1.100-.9 2-2 2H27z'),
  swd: F('M19 4h10v22h9L24 44 10 26h9z'),
  skate: F('M3.500 15c1.500-1 3-.6 4 .8L10.500 20h27l3-4.200c1-1.400 2.500-1.800 4-.8s1.700 2.600.8 4L41 24.800c-.6.8-1.500 1.200-2.500 1.200h-29c-1 0-1.900-.4-2.500-1.200L2.700 19c-.9-1.400-.7-3 .8-4zM14 28.500a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm20 0a5 5 0 1 1 0 10 5 5 0 0 1 0-10z'),
  open: F('M33 3c6 0 11 5 11 11v6h-5v-6a6 6 0 0 0-12 0v7h4c2 0 3.500 1.500 3.500 3.500V42c0 2-1.500 3.500-3.500 3.500H7.500C5.500 45.500 4 44 4 42V24.500C4 22.500 5.500 21 7.500 21H22v-7c0-6 5-11 11-11zM19.200 30a3.500 3.500 0 0 0-1.700 6.500V40h3.500v-3.500a3.500 3.500 0 0 0-1.800-6.500z'),
  // a curled body cutting the air
  1: F('M29 9a15 15 0 1 1-6.500 28.500L4 38.500l12.500-5.200L2 30l13-3L6 20l10.500.8A15 15 0 0 1 29 9z') + X('M29 24.500a2.300 2.300 0 1 1-2.200 2.900c-.8-4 2-6.900 5.200-6.400 4 .6 6 4 5.200 7.600-1 4.400-5 6.500-9 5.900', 3.1),
  // a tail hooked round a rail
  2: S('M27 45c8-6 14-15 13-25.500C39 8.500 28 2 17.500 5 7 8 3.500 19 8.500 27c4.500 7 15 8 20 2 4-5 2.500-12-3-14.500', 6.4) + '<circle cx="19.500" cy="18.500" r="4.600" fill="currentColor"/>',
  // an anvil: the heavy one
  3: F('M3 13.500h9.500V10H45v8.500c-7.500 0-12.500 3-14 8.500-.7 2.600.5 5 3 6.500H37V41H12v-7.500h3.500c3-1.600 3.800-4 3-6.500-.3-1-.9-1.900-1.700-2.700C10.500 24 4.500 20.500 3 13.500z') + X('M17 16.500h21', 2.600),
  // a body pushing outward at both corners
  9: '<circle cx="24" cy="24" r="9.500" fill="currentColor"/>' + F('M27 4h17v17l-5.700-5.700-4.300 4.300-5.600-5.600 4.300-4.300zM21 44H4V27l5.700 5.700 4.300-4.300 5.600 5.600-4.300 4.300z'),
  hand: F('M20 5a4 4 0 0 1 8 0v15l9.500 2.200c3 .7 4.800 3 4.400 6l-1.600 10.600c-.4 2.900-2.600 5.200-5.900 5.200H23c-2 0-3.800-.8-5.200-2.300L7.500 30.600c-1.400-1.500-1-3.600.6-4.600 1.600-1 3.600-.8 5 .4L20 32z'),
  // an open mouth, the tongue thrown at a ring
  tongue: '<circle cx="36" cy="12" r="7.400" fill="none" stroke="currentColor" stroke-width="4.600"/>' + F('M2.500 24.500C10 18.500 20 20.500 23 27c.6 1.300-.2 2.400-1.500 2.700L13 32l10 5.600c1.200.7 1.500 2 .6 3C18 46.500 9 47.500 2.500 44.500z') + '<circle cx="10" cy="26.500" r="2.300" fill="var(--cut,#0b2126)"/>' + S('M15 32.800C27 34 32.500 28 33.300 20.500', 4.400),
  // thrown up off a springy road
  4: F('M22.400 3.700a2.200 2.200 0 0 1 3.200 0l14.200 15.500c1.300 1.400.300 3.700-1.600 3.700H31v8.200c0 1.200-1 2.200-2.200 2.200h-9.600c-1.200 0-2.200-1-2.200-2.200v-8.200H9.800c-1.900 0-2.900-2.300-1.600-3.700z') + S('M4.500 35.500C12 46 36 46 43.500 35.500', 5),
  // a bubble riding on water
  5: '<circle cx="24" cy="19" r="13.500" fill="none" stroke="currentColor" stroke-width="4.600"/>' + S('M17 18.500a7.500 7.500 0 0 1 6-6.300', 3.400) + S('M3 41c3.500-3.600 7-3.600 10.500 0s7 3.600 10.500 0 7-3.600 10.500 0 7 3.600 10.500 0', 4.600),
  // a feather
  6: F('M42.500 4.500C25 5 11 14 9.500 31.500l-5 9.500c-1 2.200 2 3.800 3.200 1.700l4.800-8C28 36 41.500 25 42.500 4.500z') + X('M12 35C17 25.500 23 19 32 13.500M20.500 23.800l.6-7M27.500 25l-7-.9M34 18l-6.400-1', 2.700),
  // a ball coming apart into slices
  7: F('M22 7.200v33.600A17 17 0 0 1 22 7.200zM26 7.100c1.300.1 2.600.4 3.800.8v32.200c-1.200.4-2.500.7-3.800.8zM33.600 9.700c.9.500 1.700 1.100 2.500 1.800v25c-.8.7-1.600 1.300-2.500 1.800zM39.600 15.500c.5 1 .9 2 1.200 3v11c-.3 1-.7 2-1.200 3zM44 20.500h1.600v7H44z'),
  // pufferfish: blow up, go flat, and the three upgrades
  up: F('M24 9.500l2.500-6 2 6.400 5.200-4.100-.4 6.600 6.500-1.300-3.100 5.700 6.500 1.500-5.200 4L44.500 25l-6.300 2.200 4.300 5-6.600.3 2 6.300-6.200-2.400-.9 6.600-5-4.300-3.800 5.500-2-6.300-5.900 3.200.5-6.600-6.600.6 3.200-5.800-6.300-2 5.400-3.900-5-4.300 6.600-1.100-2.500-6.100 6.400 1.800-.1-6.600 5.300 4z') + '<circle cx="18.500" cy="21" r="3" fill="var(--cut,#0b2126)"/><circle cx="29.500" cy="21" r="3" fill="var(--cut,#0b2126)"/>' + '<circle cx="24" cy="29" r="2.700" fill="none" stroke="var(--cut,#0b2126)" stroke-width="2.400"/>',
  down: F('M4.500 24c7-6.500 21-7.600 30.500-1.400l7.600-4.700c1.300-.8 2.500.3 2 1.600L42.800 24l1.800 4.500c.5 1.300-.7 2.400-2 1.600L35 25.400C25.500 31.600 11.500 30.500 4.500 24z') + '<circle cx="13" cy="22.700" r="1.900" fill="var(--cut,#0b2126)"/>' + S('M24 3.500v8.200M19.500 8l4.500 4.700L28.500 8M24 44.500v-8.200M19.500 40l4.500-4.700 4.500 4.700', 3.600),
  11: F('M3 38C18 36 30 28 38 13l-6 1.600c-2 .5-3-1.600-1.500-2.900L42 3.500c1-.7 2.300-.1 2.500 1.100L46 18.500c.2 2-2.200 2.600-3 .9l-2-4.400C33 31 20 40 3.500 41.500 1.500 41.600 1.300 38.300 3 38z') + S('M4 27c6-1 11-3.300 15-7M6 17c3-.7 5.500-2 8-4', 3.600),
  12: '', 13: F('M16 24c5-6.500 14-7 21-2.200l6-3.800c1.300-.8 2.500.3 2 1.600L43.500 24l1.500 4.400c.5 1.300-.7 2.400-2 1.600l-6-3.800c-7 4.800-16 4.300-21-2.200z') + '<circle cx="22.500" cy="22.800" r="1.800" fill="var(--cut,#0b2126)"/>' + S('M3 24h7M6 15h12M6 33h12', 3.600),
  // small marks
  nug: '<path d="M9 31l4-13 11-7 12 4 6 12-5 11-14 5-11-4z" fill="#f2b01e"/><path d="M13 18l11-7 3 11-9 5zM27 22l9-7 6 12-9 3z" fill="#ffd968"/><path d="M18 27l9-5 6 8-3 8-7 5-11-4z" fill="#d98d12"/>',
  chil: '<path d="M33 13c5.500 12-4 29-28 30.500C17 38 18 27 21.500 18 24 11.500 31 9 33 13z" fill="#ff4a33"/><path d="M27.500 11.500C28 6 31 3.500 36.500 3M22 15.500c2-5 9-7 12.500-1.500" fill="none" stroke="#57c24e" stroke-width="4.500" stroke-linecap="round"/>',
  lan: F('M17 8h14v3.500c7 1.700 11 6.700 11 12s-4 10.300-11 12V39H17v-3.500C10 33.800 6 28.800 6 23.500s4-10.300 11-12zM22 3h4v5h-4zM22.200 39h3.600v7h-3.600z') + X('M18.500 14.500c-3 5.500-3 12.500 0 18M29.500 14.500c3 5.500 3 12.500 0 18', 2.600),
  flag: F('M10 4h5v40h-5zM17 7c8-4 14 4 24 0v19c-10 4-16-4-24 0z'), clock: F('M20 2h8v5h-8z') + '<circle cx="24" cy="27" r="17" fill="currentColor"/>' + X('M24 16.500V27l6 4.500', 4),
  heart: F('M24 42C10 32 4 25 4 16.500 4 10 9 6 14 6c4.500 0 8 2.500 10 6 2-3.500 5.500-6 10-6 5 0 10 4 10 10.500C44 25 38 32 24 42z'),
  lock: '<path d="M15 22v-6.500a9 9 0 0 1 18 0V22" fill="none" stroke="currentColor" stroke-width="5"/>' + F('M9 21h30v22H9z'),
  pause: F('M13 9h7v30h-7zM28 9h7v30h-7z'), back: S('M29 9L14 24l15 15', 5.500), fwd: S('M19 9l15 15-15 15', 5.500), mic: F('M24 3a7.500 7.500 0 0 1 7.500 7.500v12a7.500 7.500 0 0 1-15 0v-12A7.500 7.500 0 0 1 24 3z') + S('M10 22c0 8 6 14 14 14s14-6 14-14M24 37v7', 4.200),
  snd: F('M5 17h9l12-10v34L14 31H5z') + S('M33 17c3.500 4 3.500 10 0 14M39 11c7 7.500 7 18.500 0 26', 4), mute: F('M5 17h9l12-10v34L14 31H5z') + S('M33 18l11 12M44 18L33 30', 4),
};
P[12] = P.up;
// button marks: each one has to make sense to somebody who cannot read the word beside it
Object.assign(P, {
  arr: F('M24 4l17 19H31v21H17V23H7z'),
  play: F('M12 6.500c0-2.300 2.500-3.700 4.500-2.500l25 17.300c2 1.300 2 4.100 0 5.400l-25 17.300c-2 1.300-4.500-.100-4.500-2.500z'),
  again: S('M39.500 27A16 16 0 1 1 35 12.500', 6) + F('M41.500 4v15.500H26z'),
  skip: F('M5 9.500c0-2 2.200-3 3.700-1.800L24 20V9.500c0-2 2.200-3 3.700-1.800L43 22c1.200 1 1.200 3 0 4L27.700 40.300C26.200 41.500 24 40.500 24 38.500V28L8.700 40.300C7.200 41.500 5 40.500 5 38.500z'),
  home: F('M22 4.800a3 3 0 0 1 4 0L45 22.500c1.500 1.400.500 3.500-1.400 3.500H40v15.500c0 1.400-1.100 2.500-2.500 2.500H29V31H19v13h-8.500C9.100 44 8 42.900 8 41.500V26H4.400C2.500 26 1.500 23.900 3 22.500z'),
  x: S('M10 10l28 28M38 10L10 38', 8), yes: S('M7 25l12 12L42 11', 8), plus: S('M24 8v32M8 24h32', 7),
  grid: F('M5 5h17v17H5zM26 5h17v17H26zM5 26h17v17H5zM26 26h17v17H26z'),
  robot: F('M22 3h4v7h12c2.800 0 5 2.200 5 5v22c0 2.800-2.200 5-5 5H10c-2.800 0-5-2.200-5-5V15c0-2.800 2.200-5 5-5h12zM0 20h3.500v12H0zM44.500 20H48v12h-3.500z') + '<circle cx="16" cy="22.500" r="4.400" fill="var(--cut,#0b2126)"/><circle cx="32" cy="22.500" r="4.400" fill="var(--cut,#0b2126)"/>' + X('M15 34h18', 4),
  two: '<circle cx="14" cy="13" r="8" fill="currentColor"/><circle cx="34" cy="13" r="8" fill="currentColor"/>' + F('M1 42c0-12 5-18 13-18 4 0 7 1.500 9 4-1.500 3.500-2 8-2 14zM24.500 42c0-12 3.500-18 9.500-18 8 0 13 6 13 18z'),
  globe: '<circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" stroke-width="4.600"/><ellipse cx="24" cy="24" rx="8.500" ry="19" fill="none" stroke="currentColor" stroke-width="4"/>' + S('M6 18h36M6 30h36', 4),
  inf: S('M24 24c-4-6-7-9-12-9a9 9 0 0 0 0 18c5 0 8-3 12-9s7-9 12-9a9 9 0 0 1 0 18c-5 0-8-3-12-9z', 6.400),
  map: F('M3 11l13-6v32L3 43zM18.500 5l12 6v32l-12-6zM33 11l12-6v32l-12 6z'),
  gear: F('M20.500 3h7l1.300 6 3.600 1.500L37.600 7l4.900 4.900-3.400 5.300 1.500 3.600 6 1.300v7l-6 1.300-1.500 3.600 3.400 5.200-4.900 5-5.300-3.400-3.500 1.500-1.300 6h-7l-1.300-6-3.600-1.500-5.200 3.400-5-5L8.900 34l-1.500-3.600-6-1.300v-7l6-1.300 1.500-3.600-3.500-5.300L10.400 7l5.200 3.500L19.200 9z') + '<circle cx="24" cy="25.500" r="7" fill="var(--cut,#0b2126)"/>',
  note: F('M18 8l24-5v28a7 6 0 1 1-5-5.700V13l-14 3v22a7 6 0 1 1-5-5.700z'), buzz: F('M17 5h14c1.700 0 3 1.300 3 3v32c0 1.700-1.300 3-3 3H17c-1.700 0-3-1.300-3-3V8c0-1.700 1.300-3 3-3z') + X('M20 37h8', 3.500) + S('M8 16v16M40 16v16M2.500 20v8M45.500 20v8', 4),
  shake: S('M4 24l6-9 7 20 7-26 7 26 7-20 6 9', 5), steer: '<circle cx="24" cy="24" r="17.500" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="24" cy="24" r="5.500" fill="currentColor"/>' + S('M7 21h12M29 21h12M24 29v12', 5), ghost: F('M24 4c10 0 16 7 16 17v23l-6-5-5 5-5-5-5 5-5-5-6 5V21C8 11 14 4 24 4z') + '<circle cx="18" cy="20" r="3.600" fill="var(--cut,#0b2126)"/><circle cx="30" cy="20" r="3.600" fill="var(--cut,#0b2126)"/>',
  medal: F('M12 2h9l5 13h-9zM36 2h-9l-5 13h9z') + '<circle cx="24" cy="30" r="15" fill="currentColor"/>' + X('M24 22l2.600 5.200 5.700.8-4.100 4 1 5.700-5.200-2.700-5.200 2.700 1-5.700-4.100-4 5.700-.8z', 2.600),
  bolt: F('M28 2L8 27h13l-3 19 22-27H26z'), info: '<circle cx="24" cy="10" r="5" fill="currentColor"/>' + S('M18 22h7v18M17 40h15', 6),
  cup: F('M12 4h24v4h8v6c0 7-4 11.500-9.500 12.500C32.500 30 30 32 27 33v5h8v6H13v-6h8v-5c-3-1-5.500-3-7.500-6.500C8 25.500 4 21 4 14V8h8zM8.500 12v2c0 3.500 1.200 6 3.700 7.300C12 19 12 15 12 12zM39.500 12H36c0 3 0 7-.2 9.300 2.500-1.300 3.700-3.800 3.700-7.300z'),
  dice: F('M10 5h28c2.800 0 5 2.200 5 5v28c0 2.800-2.200 5-5 5H10c-2.800 0-5-2.200-5-5V10c0-2.800 2.200-5 5-5z') + [[15, 15], [33, 15], [24, 24], [15, 33], [33, 33]].map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="3.800" fill="var(--cut,#0b2126)"/>`).join(''),
});
export const icon = (k, c) => wrap(P[k], c);

// ---------- per power paint: d = deep field behind it, o = what sits on top of the full colour
export const PAINT = { 8: ['#806000', '#0b2126'], 1: ['#8c1f16', '#fff'], 2: ['#92480c', '#0b2126'], 3: ['#465563', '#0b2126'], 9: ['#8f2457', '#0b2126'], up: ['#7d3c06', '#0b2126'], down: ['#0d5a80', '#0b2126'], tongue: ['#a01f3c', '#fff'], 4: ['#0e6136', '#0b2126'], 5: ['#0c4f8a', '#fff'], 6: ['#37349a', '#fff'], 7: ['#64248c', '#fff'], 11: ['#92480c', '#0b2126'], 12: ['#8f2457', '#fff'], 13: ['#0d5a80', '#0b2126'] };
// each stage is a line
export const LINE = ['#f0522f', '#f0a01e', '#17a267', '#e2467a', '#2f86d6', '#9a5ae8', '#d9a11e', '#19a7d8'], ELINE = '#17a2a8';

// ---------- the road's real shape, start to finish: distance across, height up
const prof = {};
export function route(i, w = 340, h = 84, make) {
  if (!prof[i]) { const t = make ? make() : typeof i === 'string' ? lay(+i.slice(1)) : buildStage(i), L = t.lanes[0], n = L.length, pts = []; for (let k = 0; k < n; k += 3) pts.push([L[k].s, L[k].p.y]); const near = p => { let b = 0, d = 1e9; for (let k = 0; k < n; k += 2) { const q = L[k].p.distanceToSquared(p); if (q < d) { d = q; b = k; } } return [L[b].s, L[b].p.y]; };
    const a0 = t.piece ? t.piece.from : 0, a1 = t.piece ? t.piece.to : L[n - 1].s; prof[i] = { pts: pts.filter(q => q[0] >= a0 && q[0] <= a1).map(q => [q[0] - a0, q[1]]), len: a1 - a0, lan: t.items.filter(o => o.kind === 'lantern').map(o => near(o.p)).map(q => [q[0] - a0, q[1]]), cps: t.cps.slice(1).filter(c => !c.lane).map(c => [L[c.i].s - a0, L[c.i].p.y]) }; }
  const p = prof[i], ys = p.pts.map(q => q[1]), lo = Math.min(...ys), hi = Math.max(...ys), m = 7, X = s => (m + s / p.len * (w - 2 * m)).toFixed(1), Y = y => (h - m - (y - lo) / Math.max(30, hi - lo) * (h - 2 * m)).toFixed(1);
  const d = 'M' + p.pts.map(q => X(q[0]) + ' ' + Y(q[1])).join('L'), end = p.pts[p.pts.length - 1];
  return { len: Math.round(p.len), climb: Math.round(end[1] - p.pts[0][1]), n: p.lan.length, svg: got => `<svg class="prof" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="cas" d="${d}"/><path class="lin" d="${d}"/>${p.cps.map(c => `<circle class="cp" cx="${X(c[0])}" cy="${Y(c[1])}" r="2.600"/>`).join('')}<circle class="st" cx="${X(0)}" cy="${Y(p.pts[0][1])}" r="5"/><circle class="st" cx="${X(end[0])}" cy="${Y(end[1])}" r="5"/>${p.lan.map((c, k) => `<g class="ln${got && got.includes(k) ? ' got' : ''}" transform="translate(${X(c[0])} ${Math.max(9, Y(c[1]) - 11)})"><path d="M0-6.500L6.500 0 0 6.500-6.500 0z"/></g>`).join('')}</svg>` };
}

// a white enamel station sign: the one solid button on any screen
// a picture from the game: f = who (c or p), r = road, b = arena, m = the kind of game
export const pic = (k, c = '') => `<span class="pic ${c} t-${k}"></span>`;
export const sign = (label, name = '', zh = '', ic = 'play') => `<span class="si">${icon(ic)}</span><span class="sg"><small>${label}</small><b>${name}</b>${zh ? `<i lang="zh">${zh}</i>` : ''}</span><span class="ln"></span>`;
// what a stage has paid out so far. Three marks: finished, all lanterns, under the star time
export function marks(i, save, tot = 3) { const s = STAGES[i], b = [save.best[s.id + save.ch]].filter(Boolean); return [(save.stars[s.id] || 0) > 0, (save.lan[s.id] || []).length >= tot, b.length ? medalOf(i, Math.min(...b)) : 0]; }
// medal times: gold, silver (the star time) and bronze. 3, 2, 1, or 0 for none
export const MEDAL = ['', 'Bronze', 'Silver', 'Gold'], goalOf = (i, m) => STAGES[i].par * [0, 1.3, 1, .87][m], medalOf = (i, t) => t <= goalOf(i, 3) ? 3 : t <= goalOf(i, 2) ? 2 : t <= goalOf(i, 1) ? 1 : 0;

// the face of the speedometer, on a 132 grid
export function gauge() { const at = (v, r) => { const a = (v / 160 * 270 - 135) * Math.PI / 180; return (66 + Math.sin(a) * r).toFixed(1) + ' ' + (66 - Math.cos(a) * r).toFixed(1); }; let lo = '', hi = '', n = ''; for (let v = 0; v <= 160; v += 5) { if (v % 20) lo += `M${at(v, 58)}L${at(v, v % 10 ? 54 : 51)}`; else hi += `M${at(v, 58)}L${at(v, 48)}`; if (v % 40 === 0) { const [x, y] = at(v, 36).split(' '); n += `<text x="${x}" y="${+y + 6}">${v}</text>`; } } return `<svg viewBox="0 0 132 132" aria-hidden="true"><circle class="rim" cx="66" cy="66" r="63"/><circle class="face" cx="66" cy="66" r="63"/><path class="hot" d="M${at(130, 55)}A55 55 0 0 1 ${at(160, 55)}"/><path class="tk" d="${lo}"/><path class="tm" d="${hi}"/>${n}<text class="un" x="66" y="112">km/h</text></svg>`; }

// how to play, without words: the finger and what it does. On a computer the keys take the place of the finger.
export const hows = (ch, mode, mouse) => { const p = ch === 'p', L = ch === 'g' ? [['go', 'Keep swiping', 'W'], mode === 'bowl' ? ['out', 'He does the rest', ''] : ['auto', 'He does the rest', '']] : [['go', 'Go', 'W'], ['tap', p ? (mode === 'bowl' ? 'Puff up' : 'Flat or round') : 'Jump', '\u2423'], mode === 'bowl' ? ['out', 'Push them out', ''] : ['bk', p ? 'Stop' : 'Stop or duck', 'S']]; return `<div class="hows">${L.map(([k, w, key]) => `<div class="hw ${k}"><span class="hp">${k === 'auto' ? `<i class="rd"></i>${pic('fg', 'run')}${icon('flag', 'fl')}` : k === 'out' ? `<i class="ring"></i>${pic('fp', 'o1')}${pic(ch === 'g' ? 'fg' : 'fhw'.includes(ch) ? 'f' + ch : 'fc', 'o2')}` : mouse ? `<kbd${key === '\u2423' ? ' class="w"' : ''}>${key === '\u2423' ? 'Space' : key}</kbd>${icon(k === 'tap' ? (p ? 'up' : 4) : 'arr', 'ar')}` : `<i class="tr"></i>${icon('hand', 'hand')}`}</span><small>${w}</small></div>`).join('')}</div>`; };

// the coach's three moves, drawn
export const coach = (k, ch) => k === 'slash' ? `<div class="st slash"><i class="cut"></i>${icon('hand', 'hand')}</div><p>${ch === 'g' ? 'Swipe to go' : ch === 'p' ? 'Slash, slash, slash' : 'Slash to go'}</p>` : k === 'tap' ? `<div class="st tap"><u></u>${icon('hand', 'hand')}</div><p>${ch === 'p' ? 'Tap to puff up or go flat' : 'Tap to jump'}</p>` : k === 'steer' || k === 'steerl' ? `<div class="st slash side${k === 'steerl' ? ' left' : ''}"><i class="cut"></i>${icon('hand', 'hand')}</div><p>Slash sideways to turn</p>` : k === 'duck' ? `<div class="st slash duck"><i class="cut"></i>${icon('hand', 'hand')}</div><p>Swipe back to ${ch === 'h' || ch === 'w' ? 'lift it' : 'duck'}</p>` : `<div class="st wear"><b class="ball"></b><div class="pt"><s></s><b>${icon(1)}</b></div></div><p>Touch a power to wear it</p>`;
