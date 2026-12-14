import * as React from 'react'
import type { Data, Edit, StoreStatus } from './party'

/*
 * The votes store as the views read it: its data, its status and a way to change it. App.tsx fills
 * it from the live `gender-reveal-votes` LiveStore; nothing below reads Kunobi directly, so a review
 * page can hand the same views sample data.
 */

export interface StoreValue { data: Data | undefined; status: StoreStatus; edit: Edit }

const Ctx = React.createContext<StoreValue>({ data: undefined, status: {}, edit: async () => undefined })

export const StoreProvider = ({ value, children }: { value: StoreValue; children: React.ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>

export const useVotes = () => React.useContext(Ctx)
