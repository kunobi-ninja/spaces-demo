import * as React from 'react'
import * as kunobi from 'kunobi'
import { useAvisoPedidos } from './aviso'
import { Panel } from './Panel'
import { Shop } from './Shop'
import { useCatalogo, useVendedor } from './datos'

/*
 * One page, two sides. Customers on the link get the shop. The seller also gets a bar with
 * Orders, Products, Sales, Customers, Promos, Visits and My shop: in Kunobi, and on the link once
 * they unlock the Editor role with the password set in Get link. While the seller has the page open,
 * a new order shows (and chimes, if they turned the sound on) whatever section they are in.
 */

type W = Record<string, any>
interface Props {
  w: W
  locale: string
  traducir: (d: any) => any
}

const SECCIONES = ['tienda', 'pedidos', 'productos', 'ventas', 'clientes', 'promos', 'visitas', 'ajustes'] as const

/** The colour the seller picked, or the theme's; text on it is whichever of black or white reads. */
function acento(color: string): React.CSSProperties {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return {}
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
  const luz = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return { '--td-acento': color, '--td-sobre-acento': luz > 0.6 ? 'black' : 'white' } as React.CSSProperties
}

export function TiendaApp({ w, locale, traducir }: Props) {
  const { crudo, tienda, hoy, productos, categorias, costos, ajustes, cargando, cerrado, estado } = useCatalogo(traducir)
  const vendedor = useVendedor()
  const aviso = useAvisoPedidos(vendedor)
  const [seccion, setSeccion] = React.useState<(typeof SECCIONES)[number]>('tienda')
  const actual = vendedor ? seccion : 'tienda'
  const dinero = React.useMemo(() => {
    const f = new Intl.NumberFormat(locale, { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
    return (n: number) => f.format(Math.round(n))
  }, [locale])

  // `requestRole` opens the link's unlock dialog; hosts without link roles do not have it.
  const requestRole = (kunobi as any).requestRole as ((role: string) => unknown) | undefined
  const desbloquear = estado.roles && !vendedor && requestRole ? () => void requestRole('editor') : undefined

  return (
    <div className="td" style={acento(tienda.color)}>
      <style>{CSS}</style>
      {vendedor && (
        <nav className="td-barra-vendedor" aria-label={w.panel.sections}>
          <div className="td-wrap">
            {SECCIONES.map((s) => (
              <button key={s} className={actual === s ? 'on' : ''} aria-current={actual === s ? 'page' : undefined} onClick={() => setSeccion(s)}>
                {w.panel.tabs[s]}
              </button>
            ))}
          </div>
        </nav>
      )}
      {vendedor && aviso.nuevo && (
        <div className="td-toast" role="status">
          <span>{w.panel.newOrder({ number: aviso.nuevo.numero, name: aviso.nuevo.nombre || w.panel.noName })}</span>
          {actual !== 'pedidos' && (
            <button
              className="td-btn td-btn-acento"
              onClick={() => {
                setSeccion('pedidos')
                aviso.cerrar()
              }}
            >
              {w.panel.seeOrder}
            </button>
          )}
          <button className="td-x" onClick={aviso.cerrar} aria-label={w.close}>
            ×
          </button>
        </div>
      )}
      {cargando ? (
        <div className="td-centro" aria-busy="true">
          <p>{w.loading}</p>
        </div>
      ) : actual === 'tienda' ? (
        <Shop w={w} dinero={dinero} locale={locale} tienda={tienda} productos={productos} categorias={categorias} vendedor={vendedor} cerrado={cerrado} onDesbloquear={desbloquear} />
      ) : (
        <Panel
          w={w}
          dinero={dinero}
          locale={locale}
          tienda={tienda}
          crudo={crudo}
          hoy={hoy}
          aviso={aviso}
          productos={productos}
          categorias={categorias}
          costos={costos}
          ajustes={ajustes}
          seccion={actual === 'ajustes' ? 'tienda' : actual}
        />
      )}
    </div>
  )
}

const CSS = `
.td {
  --td-acento: hsl(var(--primary));
  --td-sobre-acento: hsl(var(--primary-foreground));
  --td-suave: color-mix(in srgb, var(--td-acento) 12%, hsl(var(--card)));
  --td-borde: hsl(var(--border));
  --td-tenue: hsl(var(--muted-foreground));
  --td-radio: 18px;
  min-height: 100vh; background: hsl(var(--background)); color: hsl(var(--foreground));
  font-family: 'Figtree', system-ui, sans-serif; line-height: 1.45; -webkit-font-smoothing: antialiased;
}
.td *, .td *::before, .td *::after { box-sizing: border-box; }
/* Base rules under :where() weigh nothing, so every component class below wins over them. */
:where(.td) :where(h1, h2, h3) { margin: 0; font-weight: 800; letter-spacing: -0.02em; line-height: 1.1; }
:where(.td) :where(p) { margin: 0; }
:where(.td) :where(button) { font: inherit; color: inherit; cursor: pointer; }
:where(.td) :where(button:disabled) { cursor: not-allowed; }
:where(.td) :where(input, select, textarea) { font: inherit; font-size: 15px; color: hsl(var(--foreground)); background: hsl(var(--card)); }
@media (max-width: 760px) { :where(.td) :where(input, select, textarea) { font-size: 16px; } }
.td :focus-visible { outline: 2.5px solid var(--td-acento); outline-offset: 2px; }
.td-wrap { max-width: 1160px; margin: 0 auto; padding: 0 20px; }
.td-centro { min-height: 60vh; display: grid; place-content: center; justify-items: center; gap: 14px; color: var(--td-tenue); text-align: center; padding: 24px; }

.td-marca { display: inline-grid; place-items: center; flex: none; border-radius: 50%; background: var(--td-acento); color: var(--td-sobre-acento); font-weight: 800; letter-spacing: .02em; }
.td-btn { border: 0; border-radius: 999px; padding: 12px 20px; min-height: 44px; font-weight: 700; font-size: 15px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; text-decoration: none; transition: transform .12s ease, filter .12s; }
.td-btn:active:not(:disabled) { transform: scale(.97); }
.td-btn:disabled { opacity: .45; }
.td-btn-acento { background: var(--td-acento); color: var(--td-sobre-acento); }
.td-btn-acento:hover:not(:disabled) { filter: brightness(1.06); }
.td-btn-tinta { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.td-btn-linea { background: hsl(var(--card)); color: hsl(var(--foreground)); border: 1.5px solid var(--td-borde); }
.td-btn-wa { background: hsl(var(--success)); color: hsl(var(--success-foreground)); }
.td-ancho { width: 100%; }
.td-link { background: none; border: 0; padding: 4px 0; text-decoration: underline; color: var(--td-tenue); font-size: 13px; }
.td-peligro { color: hsl(var(--destructive)); }
.td-card { background: hsl(var(--card)); border: 1px solid var(--td-borde); border-radius: var(--td-radio); }
.td-chip { display: inline-flex; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; }
.td-chip-nuevo { background: var(--td-acento); color: var(--td-sobre-acento); }
.td-chip-pocas { background: hsl(var(--foreground)); color: hsl(var(--background)); }
.td-chip-agotado { background: hsl(var(--muted)); color: var(--td-tenue); }
.td-precio { font-weight: 800; font-size: 18px; font-variant-numeric: tabular-nums; }
.td-precio-grande { font-size: 30px; }
.td-foto { display: block; width: 100%; height: 100%; object-fit: cover; }
.td-sinfoto { display: grid; place-content: center; justify-items: center; gap: 6px; background: var(--td-suave); color: color-mix(in srgb, var(--td-acento) 70%, hsl(var(--foreground))); }
.td-sinfoto small { font-size: 12px; font-weight: 700; }
.td-mini { width: 64px; height: 64px; border-radius: 12px; overflow: hidden; flex: none; }
.td-mini svg { width: 50%; }
.td-mini small { display: none; }

.td-barra-vendedor { position: sticky; top: 0; z-index: 30; background: hsl(var(--foreground)); color: hsl(var(--background)); }
.td-barra-vendedor .td-wrap { display: flex; gap: 4px; padding-top: 8px; padding-bottom: 8px; overflow-x: auto; }
.td-barra-vendedor button { border: 0; background: transparent; color: inherit; border-radius: 999px; padding: 8px 14px; min-height: 38px; font-weight: 700; font-size: 14px; white-space: nowrap; opacity: .75; }
.td-barra-vendedor button.on { background: hsl(var(--background)); color: hsl(var(--foreground)); opacity: 1; }

.td-top { position: sticky; top: 0; z-index: 20; background: color-mix(in srgb, hsl(var(--background)) 90%, transparent); backdrop-filter: blur(12px); border-bottom: 1px solid var(--td-borde); }
.td-barra-vendedor ~ .td-tienda .td-top { top: 54px; }
.td-top .td-wrap { display: flex; align-items: center; gap: 16px; height: 68px; }
.td-logo { display: inline-flex; align-items: center; gap: 10px; background: none; border: 0; padding: 0; font-weight: 800; font-size: 18px; letter-spacing: -0.01em; white-space: nowrap; }
.td-buscar { flex: 1; max-width: 380px; margin-left: auto; display: flex; align-items: center; gap: 8px; border: 1.5px solid var(--td-borde); background: hsl(var(--card)); border-radius: 999px; padding: 0 14px; height: 44px; color: var(--td-tenue); }
.td-buscar input { border: 0; outline: none; width: 100%; background: none; }
.td-carrito-btn { position: relative; }
.td-n { background: hsl(var(--card)); color: hsl(var(--foreground)); border-radius: 999px; min-width: 22px; height: 22px; padding: 0 6px; display: grid; place-items: center; font-size: 12px; }

.td-hero { position: relative; overflow: hidden; margin-top: 20px; border-radius: 28px; background: var(--td-suave); display: grid; grid-template-columns: 1.2fr 1fr; align-items: center; gap: 20px; padding: 40px; min-height: 360px; }
.td-formas { position: absolute; inset: 0; width: 100%; height: 100%; }
.td-hero-txt { position: relative; display: grid; gap: 16px; justify-items: start; }
.td-hero h1 { font-size: clamp(36px, 6vw, 64px); }
.td-hero p { font-size: 18px; color: var(--td-tenue); max-width: 30ch; }
.td-acciones { display: flex; gap: 10px; flex-wrap: wrap; }
.td-hero-foto { position: relative; justify-self: center; width: min(100%, 340px); aspect-ratio: 1; padding: 0; border: 0; border-radius: 24px; overflow: hidden; background: hsl(var(--card)); box-shadow: 0 30px 60px -30px hsl(var(--foreground) / .45); transform: rotate(2deg); }
.td-hero-precio { position: absolute; left: 12px; right: 12px; bottom: 12px; display: flex; justify-content: space-between; align-items: center; gap: 8px; background: hsl(var(--card)); border-radius: 14px; padding: 10px 14px; text-align: left; }
.td-hero-precio small { font-size: 13px; color: var(--td-tenue); font-weight: 600; }
.td-ventajas { list-style: none; padding: 0; margin: 14px 0 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.td-ventajas li { background: hsl(var(--card)); border: 1px solid var(--td-borde); border-radius: 16px; padding: 12px 14px; font-size: 13px; color: var(--td-tenue); }
.td-ventajas b { display: block; color: hsl(var(--foreground)); font-size: 14px; }

.td-lista { margin-top: 40px; scroll-margin-top: 130px; }
.td-tit { display: flex; justify-content: space-between; align-items: end; gap: 12px; margin-bottom: 14px; }
.td-tit h2 { font-size: 28px; }
.td-tit select { border: 1.5px solid var(--td-borde); border-radius: 999px; padding: 8px 12px; min-height: 40px; }
.td-cats { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 6px; margin-bottom: 16px; scrollbar-width: none; }
.td-cats button { border: 1.5px solid var(--td-borde); background: hsl(var(--card)); border-radius: 999px; padding: 8px 16px; min-height: 40px; font-weight: 700; font-size: 14px; white-space: nowrap; }
.td-cats button.on { background: hsl(var(--foreground)); color: hsl(var(--background)); border-color: transparent; }
.td-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.td-prod { display: grid; grid-template-rows: 1fr auto; overflow: hidden; }
.td-prod-abrir { display: grid; align-content: start; gap: 4px; text-align: left; background: none; border: 0; padding: 0 0 4px; }
.td-prod-ph { position: relative; display: block; aspect-ratio: 1; overflow: hidden; margin-bottom: 8px; }
.td-prod-ph .td-foto { transition: transform .3s ease; }
.td-prod:hover .td-prod-ph .td-foto { transform: scale(1.03); }
.td-prod-ph .td-chip { position: absolute; left: 10px; top: 10px; }
.td-prod-nombre, .td-prod .td-precio, .td-prod-ops { padding: 0 14px; }
.td-prod-nombre { font-weight: 700; font-size: 15px; line-height: 1.3; }
.td-prod-ops { font-size: 12px; color: var(--td-tenue); }
.td-prod-add { margin: 8px 14px 14px; }
.td-agotado .td-foto { filter: grayscale(.8); opacity: .6; }
.td-vacio { padding: 36px 16px; text-align: center; color: var(--td-tenue); }
.td-ver-todo { margin: 18px auto 0; display: flex; }

.td-como { margin: 56px 0 0; }
.td-como h2 { font-size: 24px; margin-bottom: 14px; }
.td-como ol { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.td-como li { display: flex; gap: 12px; align-items: center; background: hsl(var(--card)); border: 1px solid var(--td-borde); border-radius: 16px; padding: 14px 16px; font-size: 14px; }
.td-como li span { flex: none; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; background: var(--td-acento); color: var(--td-sobre-acento); font-weight: 800; }
.td-pie { margin-top: 56px; padding: 28px 0 96px; border-top: 1px solid var(--td-borde); color: var(--td-tenue); font-size: 14px; }
.td-pie .td-wrap { display: flex; gap: 16px 24px; align-items: center; flex-wrap: wrap; }
.td-pie .td-logo { color: hsl(var(--foreground)); font-size: 16px; }
.td-acceso { margin-left: auto; background: none; border: 0; text-decoration: underline; font-size: 13px; color: var(--td-tenue); }
.td-flotante { position: fixed; z-index: 25; left: 50%; bottom: calc(16px + env(safe-area-inset-bottom)); transform: translateX(-50%); box-shadow: 0 14px 30px -12px hsl(var(--foreground) / .5); padding: 14px 22px; white-space: nowrap; }

.td-velo { position: fixed; inset: 0; z-index: 40; background: hsl(var(--foreground) / .45); }
.td-modal { position: fixed; z-index: 41; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(920px, 94vw); max-height: 90vh; overflow: auto; display: grid; grid-template-columns: 1fr 1fr; }
.td-modal-foto { position: relative; aspect-ratio: 1; overflow: hidden; border-radius: var(--td-radio) 0 0 var(--td-radio); }
.td-modal-foto .td-chip { position: absolute; left: 14px; top: 14px; }
.td-modal-info { padding: 28px; display: grid; gap: 14px; align-content: start; }
.td-modal-info h2 { font-size: 28px; padding-right: 36px; }
.td-desc { color: var(--td-tenue); font-size: 15px; }
.td-x { border: 0; background: none; font-size: 28px; line-height: 1; min-width: 44px; min-height: 44px; color: var(--td-tenue); }
.td-cerrar { position: absolute; right: 8px; top: 8px; z-index: 2; background: hsl(var(--card)); border-radius: 50%; }
.td-elegir { border: 0; padding: 0; margin: 0; display: grid; gap: 8px; }
.td-elegir legend { font-weight: 700; font-size: 14px; margin-bottom: 8px; padding: 0; }
.td-elegir legend b { font-weight: 600; color: var(--td-tenue); }
.td-elegir > div { display: flex; flex-wrap: wrap; gap: 8px; }
.td-elegir button { min-width: 48px; min-height: 44px; padding: 8px 14px; border-radius: 12px; border: 1.5px solid var(--td-borde); background: hsl(var(--card)); font-weight: 700; }
.td-elegir button.on { border-color: var(--td-acento); background: var(--td-suave); box-shadow: inset 0 0 0 1px var(--td-acento); }
.td-elegir button:disabled { text-decoration: line-through; opacity: .45; }
.td-elegir button.td-tachado { text-decoration: line-through; opacity: .55; }
.td-cant { display: inline-flex; align-items: center; border: 1.5px solid var(--td-borde); border-radius: 999px; justify-self: start; }
.td-cant button { border: 0; background: none; width: 40px; height: 40px; font-weight: 800; font-size: 18px; }
.td-cant span { min-width: 24px; text-align: center; font-weight: 800; }
.td-cant-grande button { width: 48px; height: 48px; }
.td-agregado { display: grid; gap: 10px; padding: 12px; border-radius: 14px; background: var(--td-suave); font-weight: 700; }
.td-dos { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }

.td-lateral { position: fixed; z-index: 41; top: 0; right: 0; bottom: 0; width: min(440px, 100%); background: hsl(var(--background)); display: grid; grid-template-rows: auto 1fr auto; box-shadow: -20px 0 50px -30px hsl(var(--foreground) / .6); }
.td-cab { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px 14px 22px; border-bottom: 1px solid var(--td-borde); }
.td-cab h3 { font-size: 20px; }
.td-cuerpo { overflow: auto; padding: 16px 22px; display: grid; gap: 12px; align-content: start; }
.td-pie-lat { padding: 16px 22px calc(20px + env(safe-area-inset-bottom)); border-top: 1px solid var(--td-borde); display: grid; gap: 10px; background: hsl(var(--card)); }
.td-linea { display: grid; grid-template-columns: 64px 1fr auto; gap: 12px; align-items: center; background: hsl(var(--card)); border: 1px solid var(--td-borde); border-radius: 16px; padding: 10px; }
.td-linea > div { display: grid; gap: 4px; }
.td-linea b { font-size: 14px; }
.td-linea small { font-size: 12px; color: var(--td-tenue); }
.td-linea-fin { justify-items: end; text-align: right; }
.td-linea-sin { opacity: .8; }
.td-linea small.td-alerta { color: hsl(var(--destructive)); }
.td-total { display: flex; justify-content: space-between; align-items: baseline; font-size: 15px; }
.td-total b { font-size: 24px; font-variant-numeric: tabular-nums; }
.td-nota { font-size: 12px; color: var(--td-tenue); }
.td-campo { display: grid; gap: 6px; font-size: 13px; font-weight: 700; color: var(--td-tenue); }
.td-campo input, .td-campo select, .td-campo textarea { border: 1.5px solid var(--td-borde); border-radius: 12px; padding: 10px 12px; min-height: 44px; outline: none; font-weight: 400; }
.td-campo input:focus, .td-campo select:focus, .td-campo textarea:focus { border-color: var(--td-acento); }
.td-campo small { font-weight: 400; font-size: 12px; }
.td-opciones { border: 0; padding: 0; margin: 0; display: grid; gap: 8px; }
.td-opciones legend { font-size: 13px; font-weight: 700; color: var(--td-tenue); margin-bottom: 6px; padding: 0; }
.td-opciones label { display: flex; gap: 10px; align-items: start; border: 1.5px solid var(--td-borde); border-radius: 14px; padding: 12px; background: hsl(var(--card)); cursor: pointer; }
.td-opciones label.on { border-color: var(--td-acento); background: var(--td-suave); }
.td-opciones input { margin-top: 3px; accent-color: var(--td-acento); }
.td-opciones span { display: grid; gap: 2px; font-size: 14px; }
.td-opciones small { color: var(--td-tenue); font-size: 12px; }
.td-opciones select { border: 1.5px solid var(--td-borde); border-radius: 12px; padding: 10px 12px; min-height: 44px; width: 100%; }
.td-mio .td-chip { justify-self: start; }
.td-error { color: hsl(var(--destructive)); font-weight: 700; font-size: 14px; }
.td-ok { display: grid; gap: 14px; justify-items: center; text-align: center; padding: 16px 0; color: var(--td-tenue); }
.td-check { width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; background: var(--td-acento); color: var(--td-sobre-acento); font-size: 32px; font-weight: 800; }
.td-msg { width: 100%; margin: 0; text-align: left; white-space: pre-wrap; font-size: 13px; line-height: 1.5; color: hsl(var(--foreground)); background: hsl(var(--card)); border: 1.5px dashed var(--td-borde); border-radius: 14px; padding: 12px; }
.td-transferir { width: 100%; display: grid; gap: 6px; text-align: left; background: var(--td-suave); border-radius: 14px; padding: 14px; color: hsl(var(--foreground)); font-size: 14px; }
.td-transferir code { font-size: 15px; font-weight: 700; }
.td-transferir small { color: var(--td-tenue); }
.td-aviso { background: var(--td-suave); border-radius: 14px; padding: 12px 14px; font-size: 14px; color: hsl(var(--foreground)); }
.td-aviso-accion { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.td-tenue { color: var(--td-tenue); }
.td-alerta { color: hsl(var(--destructive)); font-weight: 700; font-size: 13px; }

.td-panel { padding: 24px 0 80px; }
.td-panel .td-wrap { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
.td-panel-cab h1 { font-size: 30px; }
.td-panel-cab p { color: var(--td-tenue); margin-top: 6px; max-width: 60ch; }
.td-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
.td-kpi { padding: 16px 18px; display: grid; gap: 2px; }
.td-kpi span { font-size: 13px; font-weight: 700; color: var(--td-tenue); }
.td-kpi b { font-size: 26px; font-variant-numeric: tabular-nums; }
.td-kpi small { font-size: 12px; color: var(--td-tenue); }
.td-filtros { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; }
.td-filtros button { border: 1.5px solid var(--td-borde); background: hsl(var(--card)); border-radius: 999px; padding: 6px 12px; min-height: 36px; font-weight: 700; font-size: 13px; white-space: nowrap; color: var(--td-tenue); }
.td-filtros button.on { background: hsl(var(--foreground)); color: hsl(var(--background)); border-color: transparent; }
.td-pedidos { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px; }
.td-pedido { padding: 16px; display: grid; gap: 10px; align-content: start; border-left-width: 5px; }
.td-pedido header { display: flex; justify-content: space-between; gap: 10px; align-items: start; }
.td-pedido header small { display: block; color: var(--td-tenue); font-size: 12px; }
.td-pedido ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; font-size: 14px; }
.td-pedido li { display: flex; justify-content: space-between; gap: 10px; }
.td-pedido li small { color: var(--td-tenue); }
.td-pedido li small.td-alerta { color: hsl(var(--destructive)); }
.td-cambio { display: grid; gap: 8px; padding: 10px 12px; border-radius: 12px; border: 1px dashed hsl(var(--destructive)); }
.td-cambio p { margin: 0; }
.td-cambio > small { color: var(--td-tenue); font-size: 12px; }
.td-pedido footer { display: flex; justify-content: space-between; gap: 10px; font-size: 13px; color: var(--td-tenue); border-top: 1px solid var(--td-borde); padding-top: 10px; }
.td-pedido footer b { font-size: 18px; color: hsl(var(--foreground)); }
.td-e-nuevo { border-left-color: var(--td-acento); }
.td-e-pagado, .td-e-enviado, .td-e-entregado { border-left-color: hsl(var(--success)); }
.td-e-cancelado { opacity: .6; }
.td-estado { border: 1.5px solid var(--td-borde); border-radius: 999px; padding: 6px 10px; min-height: 36px; font-weight: 700; font-size: 13px; }
.td-productos { display: grid; gap: 10px; }
.td-producto { padding: 10px; }
.td-producto.td-oculto .td-producto-fila { opacity: .6; }
.td-producto-fila { display: grid; grid-template-columns: 64px 1fr auto auto; gap: 12px; align-items: center; }
.td-producto-info { display: grid; gap: 2px; min-width: 0; }
.td-producto-info small { color: var(--td-tenue); }
.td-editor { display: grid; gap: 14px; padding: 16px 6px 6px; }
.td-grupo { border: 1px solid var(--td-borde); border-radius: 14px; padding: 12px 14px; margin: 0; display: grid; gap: 10px; }
.td-grupo legend { font-weight: 800; padding: 0 4px; }
.td-grupo > small { color: var(--td-tenue); }
.td-sinstock { display: grid; gap: 8px; font-size: 13px; font-weight: 700; color: var(--td-tenue); }
.td-sugerido { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 14px; }
.td-interruptor { display: flex; gap: 12px; align-items: start; cursor: pointer; }
.td-interruptor input { width: 20px; height: 20px; margin-top: 2px; accent-color: var(--td-acento); flex: none; }
.td-interruptor span { display: grid; gap: 2px; }
.td-interruptor small { color: var(--td-tenue); font-size: 12px; }
.td-bloque { padding: 18px 20px; display: grid; gap: 12px; align-content: start; }
.td-bloque h3 { font-size: 17px; }
.td-form { gap: 14px; }
.td-categorias { display: grid; gap: 8px; }
.td-categoria { display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: end; }
.td-agregar-cat { display: flex; gap: 8px; }
.td-agregar-cat input { flex: 1; border: 1.5px solid var(--td-borde); border-radius: 12px; padding: 10px 12px; min-height: 44px; }
.td-color { display: flex; gap: 12px; align-items: center; }
.td-color input { width: 56px; height: 40px; padding: 2px; border-radius: 10px; }
.td-pasos { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.td-pasos li { display: flex; gap: 10px; align-items: center; font-weight: 600; }
.td-pasos li span { width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--td-borde); display: grid; place-items: center; font-size: 13px; flex: none; }
.td-pasos li.td-hecho { color: var(--td-tenue); text-decoration: line-through; }
.td-pasos li.td-hecho span { background: var(--td-acento); border-color: var(--td-acento); color: var(--td-sobre-acento); }
.td-dos-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.td-barras { display: grid; gap: 8px; }
.td-barra { display: grid; grid-template-columns: 120px 1fr auto; gap: 10px; align-items: center; font-size: 13px; }
.td-barra > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.td-barra-t { height: 12px; border-radius: 999px; background: hsl(var(--muted)); overflow: hidden; }
.td-barra-t span { display: block; height: 100%; border-radius: 999px; background: var(--td-acento); }

.td-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.td-antes { font-weight: 600; font-size: .8em; color: var(--td-tenue); margin-right: 6px; }
.td-precio-chico { font-weight: 800; font-variant-numeric: tabular-nums; }
.td-precio-linea { font-weight: 700; font-size: 14px; font-variant-numeric: tabular-nums; }
.td-quedan { font-size: 12px; font-weight: 800; color: color-mix(in srgb, var(--td-acento) 65%, hsl(var(--foreground))); }
.td-prod .td-quedan { padding: 0 14px; }
.td-horario { margin-top: 14px; display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: baseline; padding: 12px 16px; border-radius: 14px; background: hsl(var(--muted)); font-size: 14px; }
.td-horario span { color: var(--td-tenue); font-size: 13px; }
.td-horario b::first-letter { text-transform: uppercase; }
.td-promo { margin-top: 14px; display: flex; gap: 12px; align-items: center; padding: 14px 8px 14px 18px; border-radius: 18px; background: var(--td-acento); color: var(--td-sobre-acento); }
.td-promo > div { flex: 1; display: grid; gap: 2px; min-width: 0; }
.td-promo b { font-size: 17px; }
.td-promo p, .td-promo small { font-size: 14px; opacity: .9; }
.td-promo .td-x { color: inherit; }
.td-cuenta { margin: 0; display: grid; gap: 4px; font-size: 13px; color: var(--td-tenue); }
.td-cuenta > div { display: flex; justify-content: space-between; gap: 10px; }
.td-cuenta dt, .td-cuenta dd { margin: 0; }
.td-cuenta dd { font-variant-numeric: tabular-nums; text-align: right; }
.td-mio { padding: 14px; display: grid; gap: 10px; }
.td-mio header { display: flex; justify-content: space-between; gap: 10px; align-items: start; }
.td-mio header small { display: block; color: var(--td-tenue); font-size: 12px; }
.td-pasos-cliente { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.td-pasos-cliente li { display: flex; gap: 10px; align-items: center; font-size: 14px; color: var(--td-tenue); }
.td-pasos-cliente li span { width: 14px; height: 14px; border-radius: 50%; border: 2px solid var(--td-borde); flex: none; }
.td-pasos-cliente li.td-hecho span { background: var(--td-acento); border-color: var(--td-acento); }
.td-pasos-cliente li.td-ahora { color: hsl(var(--foreground)); font-weight: 800; }
.td-pasos-cliente li.td-ahora span { border-color: var(--td-acento); box-shadow: 0 0 0 4px var(--td-suave); background: var(--td-acento); }
.td-toast { position: fixed; z-index: 50; left: 50%; bottom: calc(16px + env(safe-area-inset-bottom)); transform: translateX(-50%); display: flex; gap: 10px; align-items: center; width: min(520px, calc(100% - 24px)); padding: 10px 8px 10px 16px; border-radius: 16px; background: hsl(var(--card)); border: 1px solid var(--td-borde); box-shadow: 0 20px 40px -20px hsl(var(--foreground) / .5); font-weight: 700; }
.td-toast span { flex: 1; }
.td-sonido { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 14px 18px; }
.td-pedido-acciones { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
.td-stock-valores { display: grid; gap: 8px; font-size: 13px; font-weight: 700; color: var(--td-tenue); }
.td-ajuste { display: grid; grid-template-columns: 1fr auto auto; gap: 10px; align-items: end; }
.td-ajuste > b { align-self: center; }
.td-ajuste select, .td-dia select { border: 1.5px solid var(--td-borde); border-radius: 12px; padding: 10px 12px; min-height: 44px; }
.td-ajuste .td-campo { width: 110px; }
.td-fila-zona { display: grid; grid-template-columns: 1fr 140px auto; gap: 10px; align-items: end; }
.td-horarios { display: grid; gap: 8px; }
.td-dia { display: grid; grid-template-columns: 110px 1fr; gap: 6px 12px; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--td-borde); }
.td-dia > b { text-transform: capitalize; grid-row: span 3; align-self: start; padding-top: 10px; }
.td-dia > .td-link, .td-dia > .td-tenue { justify-self: start; }
.td-rango { display: flex; gap: 8px; align-items: center; min-width: 0; }
.td-rango input { flex: 1; min-width: 0; max-width: 160px; border: 1.5px solid var(--td-borde); border-radius: 12px; padding: 8px 6px; min-height: 44px; }
.td-rango .td-x { flex: none; }
.td-rango-fechas { max-width: 420px; }
.td-ranking { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.td-ranking li { display: grid; gap: 2px; padding-bottom: 8px; border-bottom: 1px solid var(--td-borde); }
.td-ranking li > div { display: flex; justify-content: space-between; gap: 10px; font-size: 14px; }
.td-ranking small { color: var(--td-tenue); font-size: 12px; }
.td-clientes { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px; }
.td-cliente { padding: 14px; display: grid; gap: 10px; align-content: space-between; }
.td-cliente > div { display: grid; gap: 2px; }
.td-cliente small { font-size: 12px; color: var(--td-tenue); }
.td-buscar-panel { max-width: 260px; margin-left: 0; }
.td-importar textarea { font-family: ui-monospace, monospace; font-size: 13px; }
.td-importar label.td-btn { cursor: pointer; position: relative; }
.td-vista-previa { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; max-height: 360px; overflow: auto; }
.td-vista-previa li { display: grid; grid-template-columns: 70px 1fr; gap: 2px 10px; padding: 8px 10px; border-radius: 12px; border: 1px solid var(--td-borde); font-size: 13px; }
.td-vista-previa li > :nth-child(n + 3) { grid-column: 2; }
.td-vista-previa li.td-ip-error { border-color: hsl(var(--destructive)); }
.td-ip-nuevo { background: var(--td-suave); }

.td-bloque, .td-grupo, .td-editor, .td-productos, .td-form { grid-template-columns: minmax(0, 1fr); min-width: 0; }
.td-dos { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.td-campo, .td-elegir { min-width: 0; }
.td-campo input, .td-campo select, .td-campo textarea { width: 100%; min-width: 0; }

@media (max-width: 960px) {
  .td-grid { grid-template-columns: repeat(3, 1fr); }
  .td-ventajas { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 760px) {
  .td-wrap { padding: 0 14px; }
  .td-solo-ancho { display: none; }
  .td-top .td-wrap { flex-wrap: wrap; height: auto; padding-top: 10px; padding-bottom: 10px; gap: 10px; }
  .td-logo { flex: 1; }
  .td-buscar { order: 3; max-width: none; flex-basis: 100%; }
  .td-barra-vendedor ~ .td-tienda .td-top { top: 54px; }
  .td-hero { grid-template-columns: 1fr; padding: 26px 22px; min-height: 0; border-radius: 22px; margin-top: 14px; }
  .td-hero p { font-size: 16px; }
  .td-hero-foto { width: min(70%, 240px); }
  .td-hero h1 { font-size: 34px; }
  .td-grid { grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .td-prod-nombre { font-size: 14px; }
  .td-prod-nombre, .td-prod .td-precio, .td-prod-ops { padding: 0 10px; }
  .td-prod .td-precio { font-size: 16px; }
  .td-prod-add { margin: 8px 10px 10px; padding: 10px; font-size: 14px; }
  .td-como ol { grid-template-columns: 1fr; }
  .td-modal { left: 0; right: 0; top: auto; bottom: 0; transform: none; width: 100%; max-height: 92vh; grid-template-columns: 1fr; border-radius: 24px 24px 0 0; }
  .td-modal-foto { border-radius: 24px 24px 0 0; aspect-ratio: 4 / 3; }
  .td-modal-info { padding: 20px 18px calc(24px + env(safe-area-inset-bottom)); }
  .td-producto-fila { grid-template-columns: 56px minmax(0, 1fr) auto; }
  .td-producto-fila > .td-btn { grid-column: 1 / -1; }
  .td-producto-fila .td-mini { width: 56px; height: 56px; }
  .td-dos-col { grid-template-columns: 1fr; }
  .td-barra { grid-template-columns: 90px 1fr auto; }
  .td-pedidos { grid-template-columns: 1fr; }
  .td-clientes { grid-template-columns: 1fr; }
  .td-fila-zona { grid-template-columns: 1fr 110px; }
  .td-fila-zona > .td-link { grid-column: 1 / -1; justify-self: start; }
  .td-dia { grid-template-columns: 1fr; }
  .td-dia > b { grid-row: auto; padding-top: 0; }
  .td-ajuste { grid-template-columns: 1fr 1fr; }
  .td-ajuste > b { grid-column: 1 / -1; }
  .td-ajuste .td-campo { width: auto; }
  .td-top .td-btn-linea { padding: 10px 12px; }
  .td-promo { padding: 12px 6px 12px 14px; }
}
`
