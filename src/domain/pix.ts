export function crc16(texto: string) {
  let crc = 0xffff
  for (const c of texto) {
    crc ^= c.charCodeAt(0) << 8
    for (let i = 0; i < 8; i++) crc = ((crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff)
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

const campo = (id: string, valor: string) => id + String(valor.length).padStart(2, '0') + valor
const ascii = (t: string, max: number) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '').slice(0, max).trim()

/** Código "copia e cola" do Pix (padrão BR Code do Banco Central), com valor fixo. */
export function gerarPix(p: { chave: string; nome: string; cidade: string; centavos: number; txid: string }) {
  const corpo = campo('00', '01')
    + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', p.chave))
    + campo('52', '0000') + campo('53', '986')
    + campo('54', (p.centavos / 100).toFixed(2))
    + campo('58', 'BR') + campo('59', ascii(p.nome, 25)) + campo('60', ascii(p.cidade, 15))
    + campo('62', campo('05', p.txid.replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***'))
    + '6304'
  return corpo + crc16(corpo)
}
