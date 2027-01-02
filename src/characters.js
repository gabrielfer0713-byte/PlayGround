/**
 * characters.js — Roster, power metadata and ability annotations.
 *
 * Every playable hero maps its five powers to the same five action slots
 * (p1..p4 + ult) so input, HUD buttons and cooldown UI work unchanged across
 * characters. Each power carries its own icon, localized name/description,
 * cooldown, accent colour and action duration.
 *
 * Roster rule: Flash is the default unlocked hero, Superman joins him as the
 * second selectable hero, and every other slot is visibly locked.
 */

export const POWER_IDS = ['p1', 'p2', 'p3', 'p4', 'ult'];
export const POWER_KEY_HINTS = { p1: 'J', p2: 'K', p3: 'L', p4: 'I', ult: 'U' };
export const DEFAULT_CHARACTER = 'flash';

export const CHARACTER_LIST = [
  {
    id: 'flash',
    locked: false,
    avatar: 'face-flash',
    accent: '#ffd23f',
    accentRgb: '255, 210, 63',
    nameKey: 'char.flash.name',
    roleKey: 'char.flash.role',
    bioKey: 'char.flash.bio',
    noteKey: 'char.flash.note',
    hintDesktop: 'hint.desktop',
    hintTouch: 'hint.touch',
    jump: {
      icon: 'i-jump', nameKey: 'jump.name', shortKey: 'jump.short', descKey: 'jump.desc',
      accent: '#d8e7ff', accentRgb: '216, 231, 255',
    },
    powers: {
      p1: { icon: 'i-fist', nameKey: 'power.1.name', shortKey: 'power.1.short', descKey: 'power.1.desc', cooldown: 1.65, duration: 1.04, accent: '#ffb84d', accentRgb: '255, 184, 77' },
      p2: { icon: 'i-bolt', nameKey: 'power.2.name', shortKey: 'power.2.short', descKey: 'power.2.desc', cooldown: 1.9, duration: 0.84, accent: '#ffe45c', accentRgb: '255, 228, 92' },
      p3: { icon: 'i-tornado', nameKey: 'power.3.name', shortKey: 'power.3.short', descKey: 'power.3.desc', cooldown: 7.2, duration: 2.6, accent: '#5ee0ff', accentRgb: '94, 224, 255' },
      p4: { icon: 'i-vibrate', nameKey: 'power.4.name', shortKey: 'power.4.short', descKey: 'power.4.desc', cooldown: 13.5, duration: 7.0, accent: '#8ff5d2', accentRgb: '143, 245, 210' },
      ult: { icon: 'i-clock', nameKey: 'ultimate.name', shortKey: 'ultimate.short', descKey: 'ultimate.desc', cooldown: 27.0, duration: 0.66, accent: '#b9a8ff', accentRgb: '185, 168, 255' },
    },
  },
  {
    id: 'superman',
    locked: false,
    avatar: 'face-superman',
    accent: '#5b9bff',
    accentRgb: '91, 155, 255',
    nameKey: 'char.superman.name',
    roleKey: 'char.superman.role',
    bioKey: 'char.superman.bio',
    noteKey: 'char.superman.note',
    hintDesktop: 'hint.desktop.sm',
    hintTouch: 'hint.touch.sm',
    flightTipKey: 'sm.flightTip',
    jump: {
      icon: 'i-flight', nameKey: 'sm.jump.name', shortKey: 'sm.jump.short', descKey: 'sm.jump.desc',
      accent: '#8fc9ff', accentRgb: '143, 201, 255',
    },
    powers: {
      p1: { icon: 'i-fist', nameKey: 'sm.1.name', shortKey: 'sm.1.short', descKey: 'sm.1.desc', cooldown: 0.9, duration: 0.62, accent: '#ff8a55', accentRgb: '255, 138, 85' },
      p2: { icon: 'i-eyes', nameKey: 'sm.2.name', shortKey: 'sm.2.short', descKey: 'sm.2.desc', cooldown: 3.2, duration: 1.2, accent: '#ff4a3f', accentRgb: '255, 74, 63' },
      p3: { icon: 'i-breath', nameKey: 'sm.3.name', shortKey: 'sm.3.short', descKey: 'sm.3.desc', cooldown: 7.5, duration: 1.35, accent: '#93e6ff', accentRgb: '147, 230, 255' },
      p4: { icon: 'i-superpunch', nameKey: 'sm.4.name', shortKey: 'sm.4.short', descKey: 'sm.4.desc', cooldown: 6.5, duration: 1.0, accent: '#ffc24d', accentRgb: '255, 194, 77' },
      ult: { icon: 'i-megalaser', nameKey: 'sm.ult.name', shortKey: 'sm.ult.short', descKey: 'sm.ult.desc', cooldown: 22.0, duration: 2.45, accent: '#ff3d2e', accentRgb: '255, 61, 46' },
    },
  },
  {
    id: 'locked-1',
    locked: true,
    avatar: 'face-locked',
    accent: '#6f86b8',
    accentRgb: '111, 134, 184',
    nameKey: 'char.locked.name',
    roleKey: 'char.locked.role',
    bioKey: 'char.locked.bio',
    noteKey: 'char.locked.note',
  },
  {
    id: 'locked-2',
    locked: true,
    avatar: 'face-locked',
    accent: '#6f86b8',
    accentRgb: '111, 134, 184',
    nameKey: 'char.locked.name',
    roleKey: 'char.locked.role',
    bioKey: 'char.locked.bio',
    noteKey: 'char.locked.note',
  },
  {
    id: 'locked-3',
    locked: true,
    avatar: 'face-locked',
    accent: '#6f86b8',
    accentRgb: '111, 134, 184',
    nameKey: 'char.locked.name',
    roleKey: 'char.locked.role',
    bioKey: 'char.locked.bio',
    noteKey: 'char.locked.note',
  },
];

export const CHARACTERS = Object.fromEntries(CHARACTER_LIST.map((c) => [c.id, c]));

export function getCharacter(id) {
  return CHARACTERS[id] ?? CHARACTERS[DEFAULT_CHARACTER];
}

/** Cooldown table for the player's power state machine (p1..p4 + ult). */
export function powerCooldowns(characterId) {
  const c = getCharacter(characterId);
  const out = {};
  for (const id of POWER_IDS) out[id] = c.powers?.[id]?.cooldown ?? 1;
  return out;
}
