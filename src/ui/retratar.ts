/**
 * Desenha a primeira tela do site em um canvas, lendo posição, letra e cor do próprio HTML.
 * É isso que vai impresso dentro do cardápio, então mudar o texto da página muda o cardápio junto.
 */
export function retratarSite(lanche: HTMLCanvasElement, l: number, a: number, dpr: number) {
  const tela = document.createElement('canvas')
  tela.width = Math.round(l * dpr); tela.height = Math.round(a * dpr)
  const c = tela.getContext('2d')!
  c.scale(dpr, dpr)
  c.fillStyle = getComputedStyle(document.body).backgroundColor; c.fillRect(0, 0, l, a)
  c.drawImage(lanche, 0, 0, l, a)
  for (const raiz of document.querySelectorAll<HTMLElement>('.heroi, .topo')) {
    for (const el of [raiz, ...raiz.querySelectorAll<HTMLElement>('*')]) {
      const e = getComputedStyle(el), r = el.getBoundingClientRect()
      if (!r.width || e.visibility === 'hidden') continue
      if (e.backgroundColor !== 'rgba(0, 0, 0, 0)') {
        c.fillStyle = e.backgroundColor; c.beginPath()
        c.roundRect(r.left, r.top, r.width, r.height, Math.min(parseFloat(e.borderTopLeftRadius) || 0, r.height / 2)); c.fill()
      }
      for (const no of el.childNodes) if (no.nodeType === Node.TEXT_NODE && no.textContent!.trim()) escrever(c, no as Text, e)
    }
  }
  return tela
}

function escrever(c: CanvasRenderingContext2D, no: Text, e: CSSStyleDeclaration) {
  c.font = `${e.fontStyle} ${e.fontWeight} ${e.fontSize} ${e.fontFamily}`
  c.letterSpacing = e.letterSpacing === 'normal' ? '0px' : e.letterSpacing
  c.fillStyle = e.color; c.textBaseline = 'alphabetic'; c.textAlign = 'left'
  // separa em linhas do jeito que o navegador quebrou
  const linhas: { texto: string; x: number; y: number }[] = [], faixa = document.createRange()
  for (const m of no.data.matchAll(/\S+\s*/g)) {
    faixa.setStart(no, m.index); faixa.setEnd(no, m.index + m[0].trimEnd().length)
    const r = faixa.getClientRects()[0]
    if (!r) continue
    const ultima = linhas.at(-1)
    if (ultima && Math.abs(ultima.y - r.top) < 2) ultima.texto += m[0]
    else linhas.push({ texto: m[0], x: r.left, y: r.top })
  }
  const sobe = c.measureText('A').fontBoundingBoxAscent
  // o navegador devolve cada sombra como "rgba(...) x y borrão"
  const sombras = [...e.textShadow.matchAll(/(rgba?\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px/g)].reverse()
  for (const { texto, x, y } of linhas) {
    const escala = c.getTransform().a
    for (const [, cor, sx, sy, borrao] of sombras) {
      c.save(); c.shadowColor = cor; c.shadowOffsetX = +sx * escala; c.shadowOffsetY = +sy * escala; c.shadowBlur = +borrao * escala
      c.fillText(texto.trimEnd(), x, y + sobe); c.restore()
    }
    c.fillText(texto.trimEnd(), x, y + sobe)
  }
}
