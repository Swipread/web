import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { tracker } from '../features/tracking/tracker'
import { session } from '../lib/session'
import { MockIntersectionObserver } from './intersectionObserver'
import { server } from './server'

// findBy* and waitFor give up after 1 s by default, too short on a busy CI runner.
configure({ asyncUtilTimeout: 5_000 })

// Browser APIs missing from jsdom.
vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
// Charts measure their frame: every observed element reports a 600px width.
vi.stubGlobal(
  'ResizeObserver',
  class {
    private readonly callback: ResizeObserverCallback
    constructor(callback: ResizeObserverCallback) {
      this.callback = callback
    }
    observe(target: Element) {
      this.callback([{ target, contentRect: { width: 600 } } as ResizeObserverEntry], this as unknown as ResizeObserver)
    }
    unobserve() {}
    disconnect() {}
  },
)
Element.prototype.scrollIntoView = function scrollIntoView() {}
// Modal dialogs: only the open state and the close event matter in tests.
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement, returnValue?: string) {
  if (!this.open) return
  this.open = false
  if (returnValue !== undefined) this.returnValue = returnValue
  this.dispatchEvent(new Event('close'))
}

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' })
})

afterEach(() => {
  cleanup()
  server.resetHandlers()
  tracker.clear()
  session.clear()
  localStorage.clear()
  sessionStorage.clear()
})

afterAll(() => {
  server.close()
})
