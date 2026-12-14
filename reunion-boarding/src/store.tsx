import * as React from 'react'
import type { ReunionBoardingVotesStore } from '../types/reunion-boarding-votes.store'
import type { StoreStatus } from './party'

/*
 * The votes store as the views read it: its data, its status and a way to change it. App.tsx fills
 * it from the live `reunion-boarding-votes` LiveStore; nothing below App reads Kunobi directly, so a
 * review page can hand the same views sample data.
 */

export type EditResult = { status?: string; reason?: string } | undefined
export interface StoreValue {
  data: ReunionBoardingVotesStore | undefined
  status: StoreStatus
  edit: (fn: (draft: ReunionBoardingVotesStore) => void) => Promise<EditResult>
}

const Ctx = React.createContext<StoreValue>({ data: undefined, status: {}, edit: async () => undefined })

export const StoreProvider = ({ value, children }: { value: StoreValue; children: React.ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>

export const useVotes = () => React.useContext(Ctx)
