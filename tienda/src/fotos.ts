// The products' photos, by the file name a product's `foto` holds. To add one, put the photo in
// `fotos/` and add a line here: the page imports each photo, so the product's link carries it.
// The sample photos are drawings made for this template; replace them with your own.
import bolso from '../fotos/bolso.jpg'
import buzo from '../fotos/buzo.jpg'
import caja from '../fotos/caja.jpg'
import gorro from '../fotos/gorro.jpg'
import remera from '../fotos/remera.jpg'
import taza from '../fotos/taza.jpg'
import vela from '../fotos/vela.jpg'

export const FOTOS: Record<string, string> = {
  'bolso.jpg': bolso,
  'buzo.jpg': buzo,
  'caja.jpg': caja,
  'gorro.jpg': gorro,
  'remera.jpg': remera,
  'taza.jpg': taza,
  'vela.jpg': vela,
}
