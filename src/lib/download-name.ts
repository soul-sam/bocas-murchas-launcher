/**
 * Nome do arquivo a salvar, lido do `Content-Disposition` da API.
 *
 * Prefere `filename*=UTF-8''...` (nome de verdade, com acento); cai pro
 * `filename="..."` e, sem nenhum, pro `fallback`. Barra vira `_`: o nome não
 * escolhe pasta.
 */
export function filenameFromDisposition(header: string | null | undefined, fallback: string): string {
  let name: string | null = null
  if (header) {
    const star = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(header)
    if (star) {
      try {
        name = decodeURIComponent(star[1].trim())
      } catch {
        name = null
      }
    }
    if (!name) {
      const plain = /filename\s*=\s*"([^"]*)"/i.exec(header) ?? /filename\s*=\s*([^;]+)/i.exec(header)
      if (plain) name = plain[1].trim()
    }
  }
  const clean = (name ?? '').replace(/[\\/]/g, '_').trim()
  return clean || fallback
}
