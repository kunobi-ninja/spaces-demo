import * as React from 'react'
import type { BabyShowerGuessesStore } from '../types/baby-shower-guesses.store'
import type { StoreStatus } from './party'

/*
 * The guesses store as the views read it: its data, its status and a way to change it. App.tsx
 * fills it from the live `baby-shower-guesses` LiveStore; nothing below reads Kunobi directly, so a
 * review page can hand the same views sample data.
 */

export type Edit = (change: (draft: BabyShowerGuessesStore) => void) => Promise<{ status?: string; reason?: string } | undefined>
export interface StoreValue { data: BabyShowerGuessesStore | undefined; status: StoreStatus & { roles?: string[] }; edit: Edit }

const Ctx = React.createContext<StoreValue>({ data: undefined, status: {}, edit: async () => undefined })

export const StoreProvider = ({ value, children }: { value: StoreValue; children: React.ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>

export const useGuesses = () => React.useContext(Ctx)
