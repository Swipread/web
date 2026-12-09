import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ACTION_TOAST_DURATION_MS, ToastContext, type ToastAction } from './toastContext'
import styles from './Toast.module.css'

const TOAST_DURATION_MS = 4_000

type Toast = { id: number; message: string; action?: ToastAction }

/** Short confirmations ("Lien copié"), announced politely to screen readers, with at most one action (« Annuler »). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null)
  const nextId = useRef(0)

  const show = useCallback((message: string, options?: { action?: ToastAction }) => {
    nextId.current += 1
    setToast({ id: nextId.current, message, action: options?.action })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.action ? ACTION_TOAST_DURATION_MS : TOAST_DURATION_MS)
    return () => clearTimeout(timer)
  }, [toast])

  const api = useMemo(() => ({ show }), [show])

  return (
    <ToastContext value={api}>
      {children}
      <div className={styles.region} role="status" aria-live="polite" aria-label="Notifications">
        {toast && (
          <p key={toast.id} className={`${styles.toast} ${toast.action ? styles.withAction : ''}`}>
            {toast.message}
            {toast.action && (
              <button
                type="button"
                className={styles.action}
                onClick={() => {
                  toast.action?.onClick()
                  setToast(null)
                }}
              >
                {toast.action.label}
              </button>
            )}
          </p>
        )}
      </div>
    </ToastContext>
  )
}
