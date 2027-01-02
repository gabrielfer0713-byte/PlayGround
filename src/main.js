/**
 * main.js — Application entry point.
 * Boots the stage, audio, game simulation, HUD and input, then drives the
 * requestAnimationFrame loop. Real dt drives the hero and menus; the frozen
 * world clock is handled inside Game while Time Stop is active.
 */

import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow-condensed/900.css';
import '@fontsource/barlow-condensed/700-italic.css';
import '@fontsource/barlow-condensed/800-italic.css';
import '@fontsource/barlow-condensed/900-italic.css';
import '@fontsource/rajdhani/500.css';
import '@fontsource/rajdhani/600.css';
import '@fontsource/rajdhani/700.css';
import './styles.css';

import { Stage } from './stage.js';
import { AudioEngine } from './audio.js';
import { Game } from './game.js';
import { UI, loadSettings } from './ui.js';
import { InputController } from './input.js';

const canvas = document.getElementById('game-canvas');
const boot = document.getElementById('boot');

function showBootError(err) {
  console.error('[Volt Phantom] fatal boot error', err);
  const loading = boot?.querySelector('.boot-loading');
  if (loading) loading.textContent = 'WEBGL UNAVAILABLE / ERRO AO INICIAR';
  if (boot) boot.classList.remove('boot--hidden');
}

let app = null;

try {
  const settings = loadSettings();

  const stage = new Stage(canvas);
  const audio = new AudioEngine({ musicOn: settings.music });
  const game = new Game({ stage, audio });
  const ui = new UI({ game, stage, audio, settings });
  game.ui = ui;

  const input = new InputController({
    joystickEl: document.getElementById('joystick'),
    knobEl: document.getElementById('joystick-knob'),
    canvasEl: canvas,
    callbacks: {
      onPower: (id) => game.handlePower(id),
      onJumpHeld: (held) => game.setJumpHeld(held),
      onSprintHeld: (held) => game.setSprintHeld(held),
      onFlightHeld: (dir, held) => game.setFlightHeld(dir, held),
      onEscape: () => ui.handleEscape(),
      onCharacterMenu: () => ui.toggleCharacterMenu(),
      onCameraDrag: (dx, dy) => stage.dragCamera(dx, dy),
      onCameraZoom: (dir) => stage.zoomCamera(dir),
    },
  });
  game.input = input;
  input.setEnabled(true);

  // WebAudio must be created/resumed from a user gesture on mobile browsers.
  const unlockAudio = () => audio.unlock();
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio);

  // Pause automatically when the page is hidden so players never return to a
  // dead arena with the match still running.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !game.paused) ui.openSettings();
  });
  window.addEventListener('pagehide', () => {
    try { localStorage.setItem('volt-phantom.best.v1', String(game.best)); } catch { /* ignore */ }
  });

  // Expose live handles for debugging / automated verification.
  window.__volt = { game, stage, ui, audio, input, settings };

  let last = performance.now();
  let freezeBlend = 0;
  let frames = 0;
  let pauseRendered = false;

  const frame = (now) => {
    requestAnimationFrame(frame);
    const rawDt = (now - last) / 1000;
    last = now;
    // Clamp long frames (tab switches, GC pauses) so physics stays stable.
    const dt = Math.min(0.05, Math.max(0, rawDt));

    if (!game.paused) {
      game.update(dt);
      pauseRendered = false;
    }
    ui.update();

    // Time Stop grade: snaps in quickly, then slowly thaws after release.
    const target = game.timeStop.active ? 1 : 0;
    const rate = game.timeStop.active ? 15 : 8;
    freezeBlend += (target - freezeBlend) * (1 - Math.exp(-rate * Math.max(dt, 0.001)));
    if (Math.abs(target - freezeBlend) < 0.0015) freezeBlend = target;

    // While a menu pauses play the 3D canvas is a static backdrop: draw it once
    // on pause entry, then leave the GPU free for the DOM overlay.
    if (!game.paused || !pauseRendered) {
      stage.render(dt, freezeBlend);
      if (game.paused) pauseRendered = true;
    }

    frames += 1;
    // Wait until two frames have been drawn so the first visible frame is real.
    if (frames === 2) {
      boot?.classList.add('boot--hidden');
      document.body.classList.add('ready');
    }
  };
  requestAnimationFrame(frame);

  app = { game, stage, ui, audio, input };
} catch (err) {
  showBootError(err);
}
