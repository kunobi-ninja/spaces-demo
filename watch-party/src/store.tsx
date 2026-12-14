import * as React from 'react'
import type { WatchPartyPicksStore } from '../types/watch-party-picks.store'
import type { StoreStatus } from './party'

/*
 * The picks store as the views read it: its data, its status and a way to change it. App.tsx fills
 * it from the live `watch-party-picks` LiveStore; nothing below App reads Kunobi directly, so a
 * review page can hand the same views sample data.
 */

export type EditResult = { status?: string; reason?: string } | undefined
export interface StoreValue {
  data: WatchPartyPicksStore | undefined
  status: StoreStatus & { roles?: string[] }
  edit: (fn: (draft: WatchPartyPicksStore) => void) => Promise<EditResult>
}

const Ctx = React.createContext<StoreValue>({ data: undefined, status: {}, edit: async () => undefined })

export const StoreProvider = ({ value, children }: { value: StoreValue; children: React.ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>

export const usePicks = () => React.useContext(Ctx)
