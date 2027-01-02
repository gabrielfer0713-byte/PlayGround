// Ponto de entrada: monta áudio, entrada, interface e o núcleo do jogo.
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/barlow-condensed/800.css'
import '@fontsource/barlow-condensed/900.css'
import '@fontsource/rajdhani/500.css'
import '@fontsource/rajdhani/600.css'
import '@fontsource/rajdhani/700.css'
import './styles/base.css'
import './styles/hud.css'
import './styles/screens.css'

import { AudioEngine } from './audio.js'
import { Input } from './game/input.js'
import { Game } from './game/game.js'
import { UIController } from './ui/ui.js'

const canvas = document.getElementById('game-canvas')
const joystickEl = document.getElementById('joystick-zone')
const knobEl = document.getElementById('joystick-knob')
const actionButtons = Array.from(document.querySelectorAll('.act-btn'))

const audio = new AudioEngine()
let game = null
let starting = false

function handleOrientation(o) {
  if (!game) return
  game.setOrientation(o)
  requestAnimationFrame(() => game.resize())
  setTimeout(() => game && game.resize(), 360)
  setTimeout(() => game && game.resize(), 720)
}

const ui = new UIController(audio, {
  start: () => startMission(),
  restart: () => startMission(),
  resume: () => { if (game && game.state === 'paused') game.resume() },
  pause: () => { if (game && game.state === 'playing') game.pause() },
  menu: () => goToMenu(),
  resize: () => { if (game) game.resize() },
  orientation: handleOrientation,
  language: () => {},
  music: (on) => audio.setMusic(on),
})

const input = new Input({
  onPause: () => handleEscape(),
  onOrbit: (dx, dy) => { if (game) game.orbitCamera(dx, dy) },
  joystickEl,
  knobEl,
  canvas,
  buttons: actionButtons,
})

try {
  game = new Game({ canvas, input, audio, ui })
} catch (err) {
  console.error('Falha ao iniciar o renderizador 3D:', err)
  ui.showLoadError('WebGL indisponível neste navegador. Ative a aceleração de hardware ou tente outro navegador.')
}

if (game) {
  // Aplica orientação/idioma/música já carregados antes do primeiro quadro.
  game.setOrientation(ui.orientation)
  audio.setMusic(ui.musicOn)
  input.setEnabled(false)
  if (ui._isTouch()) ui.shell.classList.add('is-touch')
  ui._refreshStaticTexts()
  ui.setState('menu')
  ui._scheduleResize()
  // Dá tempo para o primeiro quadro compor antes de revelar a arena.
  const revealed = performance.now()
  const reveal = () => {
    if (performance.now() - revealed < 650) {
      requestAnimationFrame(reveal)
      return
    }
    requestAnimationFrame(() => {
      ui.finishLoading()
      ui._scheduleResize()
    })
  }
  requestAnimationFrame(reveal)
}

function startMission() {
  if (!game || starting) return
  starting = true
  ui.hideModalsForStart()
  game.startGame()
  ui.setState('playing')
  starting = false
}

function goToMenu() {
  if (!game) return
  ui.hideModalsForStart()
  game.toMenu()
  ui.setState('menu')
}

function handleEscape() {
  if (!game) return
  if (ui.resultVisible) return
  if (ui.settingsMode) {
    if (ui.settingsMode === 'pause') {
      if (game.state === 'paused') game.resume()
    } else {
      ui.closeSettings()
    }
    return
  }
  if (game.state === 'playing') game.pause()
  else if (game.state === 'paused') game.resume()
}

// Pausa automática ao trocar de aba durante a missão.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game && game.state === 'playing') game.pause()
})

window.addEventListener('blur', () => {
  if (game && game.state === 'playing' && !document.hidden) {
    // Não pausa em clique de devtools; apenas limpa entradas presas.
    input.clear()
  }
})

// Evita menu de contexto/zoom por toque longo nos controles.
document.addEventListener('contextmenu', (e) => {
  if (e.target.closest('#shell')) e.preventDefault()
})

// Expõe uma API de depuração leve para testes automatizados e capturas.
window.__volt = {
  get game() { return game },
  ui,
  audio,
  input,
  startMission,
  goToMenu,
  handleEscape,
}
