/*
 * Spreadsheets in and out: a catalog pasted or uploaded as CSV (as Excel or Google Sheets save it),
 * and the sales report downloaded as CSV. A cell is only ever text here: nothing is evaluated, and a
 * text cell that a spreadsheet would read as a formula is written with a leading apostrophe.
 */

export const MAX_BYTES = 200_000
export const MAX_FILAS = 300
const MAX_COLUMNAS = 30
const MAX_CELDA = 2000

/** Rows of cells. `;` or `,` or tab, whichever the header line uses most; quotes as in RFC 4180. */
export function leerCSV(texto: string): string[][] {
  const t = texto.replace(/^\uFEFF/, '').slice(0, MAX_BYTES)
  const primera = t.split(/\r?\n/, 1)[0] ?? ''
  const cuenta = (c: string) => primera.split(c).length - 1
  const sep = [';', ',', '\t'].reduce((a, b) => (cuenta(b) > cuenta(a) ? b : a), ',')
  const filas: string[][] = []
  let fila: string[] = []
  let celda = ''
  let comillas = false
  for (let i = 0; i < t.length && filas.length <= MAX_FILAS; i++) {
    const c = t[i]
    if (comillas) {
      if (c === '"' && t[i + 1] === '"') {
        celda += '"'
        i++
      } else if (c === '"') comillas = false
      else if (celda.length < MAX_CELDA) celda += c
    } else if (c === '"' && !celda) comillas = true
    else if (c === sep) {
      if (fila.length < MAX_COLUMNAS) fila.push(celda)
      celda = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++
      if (fila.length < MAX_COLUMNAS) fila.push(celda)
      if (fila.some((x) => x.trim())) filas.push(fila)
      fila = []
      celda = ''
    } else if (celda.length < MAX_CELDA) celda += c
  }
  if (celda || fila.length) {
    fila.push(celda)
    if (fila.some((x) => x.trim())) filas.push(fila)
  }
  return filas.map((f) => f.map((x) => x.trim()))
}

/** A header's name without accents, case or spaces: «Opción 2» → `opcion2`. */
export const clave = (x: string) =>
  x
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')

/**
 * A price as people write it in Argentina: «$ 15.000», «15000», «15.000,50», «15,5». Null when it is
 * not a number at all (a formula, a word).
 */
export function precioDeTexto(x: string): number | null {
  let s = x.replace(/[$\s]|ARS/gi, '')
  if (!s) return null
  if (!/^\d[\d.,]*$/.test(s)) return null
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.')
  else if (/\.\d{1,2}$/.test(s) && !/\.\d{3}/.test(s)) s = s.replace(/,/g, '')
  else s = s.replace(/[.,]/g, '')
  const n = Number(s)
  return Number.isFinite(n) && n >= 0 && n <= 100_000_000 ? Math.round(n * 100) / 100 : null
}

/**
 * A cell for a CSV file. Text is put on one line without control characters, always quoted, and
 * starts with an apostrophe when a spreadsheet would read it as a formula (`=`, `+`, `-`, `@`, also
 * after spaces). Numbers use the reader's decimal mark when cells are split by `;`.
 */
export function celdaCSV(x: string | number, sep = ','): string {
  if (typeof x === 'number') return Number.isFinite(x) ? (sep === ';' ? String(x).replace('.', ',') : String(x)) : ''
  let s = x.replace(/[\r\n\t\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')
  // Spaces or quotes before the trigger still let a spreadsheet read a formula.
  if (/^[\s"']*[=+\-@]/.test(s)) s = `'${s}`
  // Opened with another separator, the cell splits there: no piece may start a formula either.
  s = s.replace(/([,;][\s"']*)(?=[=+\-@])/g, "$1'")
  return `"${s.replace(/"/g, '""')}"`
}
/**
 * A CSV file as Excel opens it in the reader's language: where the decimal mark is a comma (es-AR),
 * Excel splits cells by `;`, so the file does too.
 */
export const separadorPara = (locale: string) => ((1.5).toLocaleString(locale).includes(',') ? ';' : ',')
export const aCSV = (filas: (string | number)[][], sep = ',') => `\uFEFF${filas.map((f) => f.map((x) => celdaCSV(x, sep)).join(sep)).join('\r\n')}\r\n`

/** Downloads `texto` as a file; false where the page may not download (then the caller offers to copy). */
export function descargar(nombre: string, texto: string, tipo = 'text/csv;charset=utf-8') {
  try {
    const url = URL.createObjectURL(new Blob([texto], { type: tipo }))
    const a = document.createElement('a')
    a.href = url
    a.download = nombre
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    return true
  } catch {
    return false
  }
}
