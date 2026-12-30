import * as React from 'react'
import { isFresh } from './round.ts'

/*
 * Whether a stage change shown now was seen as it happened (see `isFresh` in round.ts): not while the page is
 * hidden, nor in the first moment after it comes back on screen, when what it shows may have waited unseen.
 */
export function useFresh(): () => boolean {
  // When the page last came back on screen; 0 when it opened on screen.
  const since = React.useRef(0)
  React.useEffect(() => {
    const on = () => {
      if (document.visibilityState === 'visible') since.current = Date.now()
    }
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  return () => typeof document === 'undefined' || isFresh(document.visibilityState === 'visible', since.current, Date.now())
}
