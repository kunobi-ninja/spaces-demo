import * as React from 'react'
import * as kunobi from 'kunobi'
import { Shell } from './Shell'
import { StoreProvider } from './store'
import { STORE } from './party'
import type { Data, Edit, Party, StoreStatus } from './party'

type W = Record<string, any>

/** The page on the live store: guests get the invitation, the parents the Organizer too. */
export function GenderReveal({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const data = kunobi.useStore(STORE) as Data | undefined
  const status = (kunobi.useStoreStatus(STORE) ?? {}) as StoreStatus
  const edit = React.useCallback<Edit>((change) => kunobi.edit(STORE, change) as never, [])
  // `requestRole` opens the link's unlock dialog; Kunobi builds without link roles do not have it.
  const requestRole = (kunobi as { requestRole?: (role: string) => unknown }).requestRole
  const value = React.useMemo(() => ({ data, status, edit }), [data, status, edit])
  return (
    <StoreProvider value={value}>
      <Shell party={party} w={w} locale={locale} requestRole={requestRole} />
    </StoreProvider>
  )
}
