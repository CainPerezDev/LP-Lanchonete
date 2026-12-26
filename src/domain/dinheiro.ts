const formato = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const reais = (centavos: number) => formato.format(centavos / 100)

/** Lê "50", "50,00" ou "R$ 1.050,50" e devolve centavos. */
export function lerReais(texto: string): number | null {
  const limpo = texto.replace(/[R$\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
  if (!/^\d+(\.\d{0,2})?$/.test(limpo)) return null
  return Math.round(Number(limpo) * 100)
}
