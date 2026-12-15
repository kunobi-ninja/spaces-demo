import * as React from 'react'
import * as kunobi from 'kunobi'
import { Shell } from './Shell'
import { STORE } from './party'
import { StoreProvider } from './store'
import type { Edit } from './store'
import type { Party, StoreStatus } from './party'


type W = Record<string, any>

/** The page on the live store. */
export function BabyShower({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const data = kunobi.useStore(STORE) as never
  const status = (kunobi.useStoreStatus(STORE) ?? {}) as StoreStatus & { roles?: string[] }
  const edit = React.useCallback<Edit>((change) => kunobi.edit(STORE, change as never) as never, [])
  // `requestRole` opens the link's unlock dialog; Kunobi builds without link roles do not have it.
  const requestRole = (kunobi as { requestRole?: (role: string) => unknown }).requestRole
  const value = React.useMemo(() => ({ data, status, edit }), [data, status, edit])
  return (
    <StoreProvider value={value}>
      <Shell party={party} w={w} locale={locale} requestRole={requestRole} />
    </StoreProvider>
  )
}
