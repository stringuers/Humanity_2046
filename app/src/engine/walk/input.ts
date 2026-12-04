export interface InputSnapshot {
  right: number; forward: number; lookX: number; lookY: number
  running: boolean; suspended: boolean; interactionRequested: boolean; resetRequested: boolean
}
export interface InputActions {
  getState: () => Readonly<InputSnapshot>
  consumeFrame: () => InputSnapshot
  setKey: (code: string, pressed: boolean) => boolean
  setMovement: (right: number, forward: number, running?: boolean) => void
  addLook: (x: number, y: number) => void
  suspend: (reason: string, suspended: boolean) => void
  requestInteraction: () => void
  requestReset: () => void
  clear: () => void
}
const movementCodes = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'])
const axis = (n: number) => Number.isFinite(n) ? Math.max(-1, Math.min(1, n)) : 0

/** Imperative action state; high-frequency input never requires a React render. */
export function createInputActions(): InputActions {
  const keys = new Set<string>(), reasons = new Set<string>()
  let touchRight = 0, touchForward = 0, touchRunning = false
  const state: InputSnapshot = { right: 0, forward: 0, lookX: 0, lookY: 0, running: false, suspended: false, interactionRequested: false, resetRequested: false }
  const movement = () => {
    state.right = axis(touchRight + Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')))
    state.forward = axis(touchForward + Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')))
    state.running = touchRunning || keys.has('ShiftLeft') || keys.has('ShiftRight')
  }
  const clear = () => {
    keys.clear(); touchRight = 0; touchForward = 0; touchRunning = false
    state.right = 0; state.forward = 0; state.lookX = 0; state.lookY = 0; state.running = false
    state.interactionRequested = false; state.resetRequested = false
  }
  return {
    getState: () => state,
    consumeFrame() {
      const snapshot = { ...state }
      state.lookX = 0; state.lookY = 0; state.interactionRequested = false; state.resetRequested = false
      return snapshot
    },
    setKey(code, pressed) {
      if (!movementCodes.has(code)) return false
      if (state.suspended) return true
      if (pressed) keys.add(code); else keys.delete(code)
      movement(); return true
    },
    setMovement(right, forward, running = false) {
      if (state.suspended) return
      touchRight = axis(right); touchForward = axis(forward); touchRunning = running
      movement()
    },
    addLook(x, y) {
      if (state.suspended) return
      if (Number.isFinite(x)) state.lookX = Math.max(-2000, Math.min(2000, state.lookX + x))
      if (Number.isFinite(y)) state.lookY = Math.max(-2000, Math.min(2000, state.lookY + y))
    },
    suspend(reason, suspended) {
      if (suspended) { reasons.add(reason); clear() }
      else reasons.delete(reason)
      state.suspended = reasons.size > 0
    },
    requestInteraction() { if (!state.suspended) state.interactionRequested = true },
    requestReset() { if (!state.suspended) state.resetRequested = true },
    clear,
  }
}

/** Optional DOM adapter. The caller owns pointer/touch capture and camera orientation. */
export function bindKeyboardInput(actions: InputActions, target: Window, document: Document): () => void {
  const typing = (element: EventTarget | null) => element instanceof Element && !!element.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]')
  const focus = () => actions.suspend('typing', typing(document.activeElement))
  const keydown = (event: KeyboardEvent) => {
    if (typing(event.target) || event.altKey || event.ctrlKey || event.metaKey) return
    if (actions.setKey(event.code, true)) event.preventDefault()
    else if (!event.repeat && event.code === 'KeyE') actions.requestInteraction()
    else if (!event.repeat && event.code === 'KeyR') actions.requestReset()
  }
  const keyup = (event: KeyboardEvent) => { actions.setKey(event.code, false) }
  const blur = () => actions.suspend('blur', true)
  const windowFocus = () => actions.suspend('blur', false)
  const visibility = () => actions.suspend('hidden', document.hidden)
  target.addEventListener('keydown', keydown); target.addEventListener('keyup', keyup)
  target.addEventListener('blur', blur); target.addEventListener('focus', windowFocus)
  document.addEventListener('focusin', focus); document.addEventListener('focusout', focus)
  document.addEventListener('visibilitychange', visibility)
  focus(); visibility()
  return () => {
    target.removeEventListener('keydown', keydown); target.removeEventListener('keyup', keyup)
    target.removeEventListener('blur', blur); target.removeEventListener('focus', windowFocus)
    document.removeEventListener('focusin', focus); document.removeEventListener('focusout', focus)
    document.removeEventListener('visibilitychange', visibility)
    actions.clear()
    for (const reason of ['blur', 'hidden', 'typing']) actions.suspend(reason, false)
  }
}
