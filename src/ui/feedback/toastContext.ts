import { createContext, useContext } from 'react'

/** A single action offered by a toast, such as « Annuler ». */
export type ToastAction = { label: string; onClick: () => void }

/** A toast with an action stays a little longer, the time to reach it. */
export const ACTION_TOAST_DURATION_MS = 5_000

export type ToastApi = { show: (message: string, options?: { action?: ToastAction }) => void }

export const ToastContext = createContext<ToastApi | null>(null)

export function useToast() {
  const toast = useContext(ToastContext)
  if (!toast) throw new Error('useToast must be used inside <ToastProvider>')
  return toast
}
