/**
 * Whether the page is shown to visitors on the web (a kunobi.live link or a demo session) rather
 * than in its owner's Kunobi. There a page leaves out what only its owner can act on, such as where
 * its data file is. Kunobi says so as `kunobi.web`; an older host says nothing, which reads as the app.
 *
 *   {!onWeb() && <p>{w.changeTitle} …</p>}
 */
import * as kunobi from 'kunobi'

export const onWeb = (): boolean => (kunobi as { web?: unknown }).web === true
