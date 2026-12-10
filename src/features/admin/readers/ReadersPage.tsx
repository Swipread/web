import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { ApiError, getErrorMessage } from '../../../api/problem'
import type { Schema } from '../../../api/types'
import { formatActionDate, formatCount, formatMemberSince } from '../../../lib/format'
import { frenchSpacing } from '../../../lib/typography'
import { Button } from '../../../ui/controls/Button'
import { ConfirmDialog } from '../../../ui/controls/ConfirmDialog'
import { EmptyState } from '../../../ui/feedback/EmptyState'
import { ErrorState } from '../../../ui/feedback/ErrorState'
import { LoadingState } from '../../../ui/feedback/LoadingState'
import { PageHeader } from '../../../ui/layout/PageHeader'
import { TextField } from '../../../ui/controls/TextField'
import { useToast } from '../../../ui/feedback/toastContext'
import { useMe } from '../../auth/useAuth'
import { removeAccount, useDeleteReader, useReaders, useSetReaderRole } from './useReaders'
import table from '../AdminTable.module.css'
import styles from './ReadersPage.module.css'

type Account = Schema<'AdminUserResponse'> & { id: string }

const hasId = (account: Schema<'AdminUserResponse'>): account is Account => account.id !== undefined
const nameOf = (account: Account) => account.displayName || account.email || ''

const SEARCH_DELAY = 300

/** The search sent to the API once typing pauses, so each keystroke does not fire a request. */
function useSettled(value: string) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value.trim()), SEARCH_DELAY)
    return () => clearTimeout(timer)
  }, [value])
  return settled
}

type Pending = { kind: 'role' | 'delete'; account: Account }

export function ReadersPage() {
  const [search, setSearch] = useState('')
  const query = useSettled(search)
  const readers = useReaders(query)
  const me = useMe()
  const [pending, setPending] = useState<Pending | null>(null)

  const accounts = readers.data?.pages.flatMap((page) => page.items ?? []).filter(hasId) ?? []

  return (
    <>
      <PageHeader title="Lecteurs" subtitle="Tous les comptes, du plus récent au plus ancien" />
      <div className={styles.page}>
        <TextField
          className={styles.search}
          label="Rechercher un compte"
          type="search"
          placeholder="Email ou nom affiché"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {readers.isPending ? (
          <LoadingState label="Chargement des comptes…" />
        ) : readers.isError && !readers.isFetchNextPageError ? (
          <ErrorState
            message={getErrorMessage(readers.error)}
            onRetry={() => void readers.refetch()}
            retrying={readers.isRefetching}
          />
        ) : accounts.length === 0 ? (
          <EmptyState
            title={query ? frenchSpacing(`Aucun compte ne correspond à « ${query} »`) : 'Aucun compte'}
            description={query ? "Cherchez une autre partie de l'email ou du nom." : undefined}
          />
        ) : (
          <div className={readers.isPlaceholderData ? styles.stale : undefined} aria-busy={readers.isPlaceholderData}>
            <div className={table.scroller} role="region" aria-label="Liste des comptes" tabIndex={0}>
              <table className={`${table.table} ${styles.table}`}>
                <thead>
                  <tr>
                    <th scope="col">Compte</th>
                    <th scope="col">Rôle</th>
                    <th scope="col">Activité</th>
                    <th scope="col">
                      <span className={table.srOnly}>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account) => (
                    <AccountRow
                      key={account.id}
                      account={account}
                      own={account.id === me.data?.id}
                      onRole={() => setPending({ kind: 'role', account })}
                      onDelete={() => setPending({ kind: 'delete', account })}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            {readers.isFetchNextPageError && (
              <p role="alert" className={table.formError}>
                {getErrorMessage(readers.error)}
              </p>
            )}
            {readers.hasNextPage && (
              <div className={styles.more}>
                <Button
                  variant="secondary"
                  onClick={() => void readers.fetchNextPage()}
                  loading={readers.isFetchingNextPage}
                >
                  Charger plus
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
      <RoleDialog account={pending?.kind === 'role' ? pending.account : null} onClose={() => setPending(null)} />
      <DeleteDialog account={pending?.kind === 'delete' ? pending.account : null} onClose={() => setPending(null)} />
    </>
  )
}

type RowProps = { account: Account; own: boolean; onRole: () => void; onDelete: () => void }

function AccountRow({ account, own, onRole, onDelete }: RowProps) {
  const name = nameOf(account)
  const admin = account.role === 'ADMIN'
  const opened = account.openedArticles ?? 0
  return (
    <tr>
      <th scope="row">
        <span className={styles.account}>
          <span className={table.name}>
            {account.displayName || account.email}
            {own && <span className={styles.you}>{'\u00a0(vous)'}</span>}
          </span>
          {account.displayName && (
            <span className={styles.email} title={account.email}>
              {account.email}
            </span>
          )}
          <span className={styles.meta}>{formatMemberSince(account.createdAt)}</span>
        </span>
      </th>
      <td className={styles.role}>
        <span className={styles.roleName}>{admin ? 'Administrateur' : 'Lecteur'}</span>
        {!account.emailVerified && <span className={`${styles.meta} ${table.muted}`}>Email non vérifié</span>}
      </td>
      <td className={styles.activity}>
        <span>{formatActionDate('Actif', account.lastActiveAt) ?? 'Jamais actif'}</span>
        <span className={`${styles.meta} ${table.muted}`}>
          {`${formatCount(opened)}\u00a0article${opened > 1 ? 's' : ''} ouvert${opened > 1 ? 's' : ''}`}
        </span>
      </td>
      <td className={styles.rowActions}>
        {own ? (
          // The API refuses one's own role change and deletion (409): the profile is where to leave.
          <span className={table.muted}>Votre compte</span>
        ) : (
          <div className={table.actions}>
            <button
              type="button"
              className={table.action}
              aria-label={admin ? `Retirer l'accès admin de ${name}` : `Nommer ${name} administrateur`}
              onClick={onRole}
            >
              {admin ? "Retirer l'accès admin" : 'Nommer administrateur'}
            </button>
            <button
              type="button"
              className={`${table.action} ${table.danger}`}
              aria-label={`Supprimer le compte de ${name}`}
              onClick={onDelete}
            >
              Supprimer
            </button>
          </div>
        )}
      </td>
    </tr>
  )
}

/** An account removed meanwhile (404): it leaves the list and the dialog closes. */
function useGone(onClose: () => void) {
  const queryClient = useQueryClient()
  const toast = useToast()
  return (error: Error, account: Account) => {
    if (!(error instanceof ApiError) || error.status !== 404) return false
    removeAccount(queryClient, account.id)
    onClose()
    toast.show("Ce compte n'existe plus")
    return true
  }
}

function RoleDialog({ account, onClose }: { account: Account | null; onClose: () => void }) {
  const setRole = useSetReaderRole()
  const toast = useToast()
  const gone = useGone(() => close())
  const promote = account?.role !== 'ADMIN'
  const name = account ? nameOf(account) : ''

  function close() {
    setRole.reset()
    onClose()
  }

  const confirm = () => {
    if (!account) return
    setRole.mutate(
      { id: account.id, role: promote ? 'ADMIN' : 'READER' },
      {
        onSuccess: () => {
          close()
          toast.show(frenchSpacing(`Rôle de « ${name} » : ${promote ? 'administrateur' : 'lecteur'}`))
        },
        onError: (error) => void gone(error, account),
      },
    )
  }

  return (
    <ConfirmDialog
      open={account !== null}
      title={frenchSpacing(promote ? `Nommer « ${name} » administrateur ?` : `Retirer l'accès admin de « ${name} » ?`)}
      confirmLabel={promote ? 'Nommer administrateur' : "Retirer l'accès"}
      pending={setRole.isPending}
      error={setRole.isError ? getErrorMessage(setRole.error) : null}
      onConfirm={confirm}
      onCancel={close}
    >
      <p>
        {promote
          ? 'Ce compte pourra gérer les sources, les thèmes et les comptes, et sera retiré des chiffres du tableau de bord.'
          : "Ce compte redevient lecteur et perd l'accès à l'administration."}{' '}
        Le changement s'applique dès sa prochaine action.
      </p>
    </ConfirmDialog>
  )
}

function DeleteDialog({ account, onClose }: { account: Account | null; onClose: () => void }) {
  const deleteReader = useDeleteReader()
  const toast = useToast()
  const gone = useGone(() => close())

  function close() {
    deleteReader.reset()
    onClose()
  }

  const confirm = () => {
    if (!account) return
    deleteReader.mutate(account.id, {
      onSuccess: () => {
        close()
        toast.show('Compte supprimé')
      },
      onError: (error) => void gone(error, account),
    })
  }

  return (
    <ConfirmDialog
      open={account !== null}
      title={frenchSpacing(`Supprimer le compte de « ${account ? nameOf(account) : ''} » ?`)}
      confirmLabel="Supprimer le compte"
      danger
      pending={deleteReader.isPending}
      error={deleteReader.isError ? getErrorMessage(deleteReader.error) : null}
      onConfirm={confirm}
      onCancel={close}
    >
      <p>
        Le compte est effacé avec ses centres d'intérêt, ses sauvegardes et son historique. Un mail prévient la
        personne. Cette action est irréversible.
      </p>
    </ConfirmDialog>
  )
}
