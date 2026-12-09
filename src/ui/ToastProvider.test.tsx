import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useToast } from './toastContext'
import { ToastProvider } from './ToastProvider'

function Trigger() {
  const toast = useToast()
  return <button onClick={() => toast.show('Lien copié')}>Copier</button>
}

function UndoTrigger({ onUndo }: { onUndo: () => void }) {
  const toast = useToast()
  return (
    <button onClick={() => toast.show('Article retiré de votre fil', { action: { label: 'Annuler', onClick: onUndo } })}>
      Retirer
    </button>
  )
}

describe('ToastProvider', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('announces a message and hides it after a few seconds', () => {
    vi.useFakeTimers()
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )
    const region = screen.getByRole('status', { name: 'Notifications' })

    act(() => screen.getByRole('button', { name: 'Copier' }).click())
    expect(region).toHaveTextContent('Lien copié')

    act(() => vi.advanceTimersByTime(4_000))
    expect(region).toBeEmptyDOMElement()
  })

  it('offers one action, which closes the toast, for five seconds', () => {
    vi.useFakeTimers()
    const onUndo = vi.fn()
    render(
      <ToastProvider>
        <UndoTrigger onUndo={onUndo} />
      </ToastProvider>,
    )
    const region = screen.getByRole('status', { name: 'Notifications' })

    act(() => screen.getByRole('button', { name: 'Retirer' }).click())
    act(() => vi.advanceTimersByTime(4_500))
    act(() => screen.getByRole('button', { name: 'Annuler' }).click())
    expect(onUndo).toHaveBeenCalledOnce()
    expect(region).toBeEmptyDOMElement()

    act(() => screen.getByRole('button', { name: 'Retirer' }).click())
    act(() => vi.advanceTimersByTime(5_000))
    expect(region).toBeEmptyDOMElement()
  })
})
