import * as THREE from 'three'
import { LOJA } from '../config/loja'
import { grao, pintar, sorteio } from './texturas'

/** Altura da página. A largura acompanha a tela, para o site caber inteiro e sem corte. */
const A = 2.8
const ERVA = '#12402f', MOSTARDA = '#f5b82e', KETCHUP = '#d7372b', PAPEL = '#eef3e2', TINTA = '#0c2219'
const FOV = 28

const capa = (proporcao: number) => {
  const alt = Math.round(1000 / proporcao)
  return pintar(1000, alt, (c) => {
    const k = Math.min(1, alt / 1250), H = alt / k
    c.fillStyle = KETCHUP; c.fillRect(0, 0, 1000, alt)
    c.translate(500, 0); c.scale(k, k)
    c.save(); c.translate(0, H * 0.62)
    for (let i = 0; i < 36; i++) { c.rotate(Math.PI / 18); c.fillStyle = i % 2 ? '#c62d22' : KETCHUP; c.beginPath(); c.moveTo(0, 0); c.lineTo(-H * 0.11, -H * 1.3); c.lineTo(H * 0.11, -H * 1.3); c.fill() }
    // lanche estilizado, como em letreiro pintado
    c.fillStyle = TINTA; c.beginPath(); c.ellipse(0, 215, 330, 40, 0, 0, 7); c.fill()
    c.fillStyle = '#e39a35'; c.beginPath(); c.ellipse(0, -40, 300, 215, 0, Math.PI, 0); c.fill()
    c.fillStyle = '#fff1cc'; const r = sorteio(4)
    for (let i = 0; i < 26; i++) { c.save(); c.translate((r() - 0.5) * 380, -85 - r() * 115); c.rotate(r() * 3); c.beginPath(); c.ellipse(0, 0, 13, 7, 0, 0, 7); c.fill(); c.restore() }
    c.fillStyle = '#6da92b'; c.beginPath(); c.moveTo(-325, -40)
    for (let i = 0; i <= 13; i++) c.quadraticCurveTo(-325 + i * 50 - 25, i % 2 ? -10 : 52, -325 + i * 50, 5)
    c.lineTo(325, -40); c.fill()
    c.fillStyle = MOSTARDA; c.beginPath(); c.moveTo(-310, 20); c.lineTo(310, 20); c.lineTo(180, 62); c.lineTo(60, 28); c.lineTo(-80, 80); c.lineTo(-220, 30); c.fill()
    c.fillStyle = '#4b2413'; c.beginPath(); c.roundRect(-315, 42, 630, 82, 40); c.fill()
    c.fillStyle = '#e39a35'; c.beginPath(); c.roundRect(-300, 130, 600, 84, [12, 12, 60, 60]); c.fill()
    c.restore()
    c.textAlign = 'center'; c.fillStyle = MOSTARDA; c.font = '200px Shrikhand'
    c.shadowColor = 'rgba(70,8,4,.5)'; c.shadowBlur = 14; c.shadowOffsetY = 7
    const [a, b = ''] = LOJA.nome.split(' ')
    c.save(); c.translate(0, H * 0.22); c.rotate(-0.07); c.fillText(a, 0, 0, 860); c.fillText(b, 0, 185, 860); c.restore()
    c.fillStyle = PAPEL; c.font = '62px Shrikhand'; c.fillText(`${LOJA.cidade}, ${LOJA.uf}`, 0, H - 105)
    c.shadowColor = 'transparent'; c.strokeStyle = MOSTARDA; c.lineWidth = 12; c.beginPath(); c.roundRect(-500 / k + 44, 44, 1000 / k - 88, H - 88, 34); c.stroke()
  })
}

/** Folha de guarda: o nome da loja repetido, como papel de embrulho. */
const guarda = (proporcao: number) => {
  const alt = Math.round(900 / proporcao)
  return pintar(900, alt, (c) => {
    c.fillStyle = '#0f3728'; c.fillRect(0, 0, 900, alt); c.fillStyle = '#1c5540'; c.font = '58px Shrikhand'
    c.rotate(-0.3)
    for (let y = -40, n = 0; y < alt + 420; y += 118, n++) for (let x = -900 + (n % 2) * 210; x < 1000; x += 430) c.fillText(LOJA.nome, x, y)
  })
}

const recorte = (tela: HTMLCanvasElement, repete: number, inicio: number) => {
  const t = new THREE.CanvasTexture(tela); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16
  t.wrapS = THREE.RepeatWrapping; t.repeat.x = repete; t.offset.x = inicio
  return t
}
/** Sem luz nem correção de cor: na chegada, a folha tem que ser igual à página de verdade. */
const impresso = (map: THREE.Texture, side: THREE.Side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ map, side, toneMapped: false })

/** Folha flexível presa na dobra: o ângulo cresce ao longo dela enquanto vira. */
class Folha {
  readonly grupo = new THREE.Group()
  private geo = new THREE.PlaneGeometry(1, 1, 36, 1)
  private faces: THREE.MeshBasicMaterial[]
  constructor(private larg: number, frente: THREE.Texture, verso: THREE.Texture) {
    this.faces = [impresso(frente), impresso(verso, THREE.BackSide)]
    for (const f of this.faces) { const m = new THREE.Mesh(this.geo, f); m.castShadow = f.side === THREE.FrontSide; this.grupo.add(m) }
    this.virar(0)
  }
  virar(t: number) {
    const p = this.geo.attributes.position, n = 37, passo = this.larg / 36
    const base = t * Math.PI, curva = -Math.sin(t * Math.PI) * 1.25
    let x = 0, y = 0
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 2; j++) p.setXYZ(j * n + i, x, y, ((j ? 1 : -1) * A) / 2)
      const a = base + curva * (i / 36 - 0.15)
      x += Math.cos(a) * passo; y += Math.max(-0.02, Math.sin(a)) * passo
    }
    this.grupo.position.y = 0.0765 - 0.004 * t
    this.faces.forEach((f) => f.color.setScalar(1 - 0.5 * Math.sin(t * Math.PI)))
    p.needsUpdate = true; this.geo.computeVertexNormals(); this.geo.computeBoundingSphere()
  }
}

const suave = (t: number) => { t = THREE.MathUtils.clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10) }

/** O cardápio chega à mesa, abre, e dentro dele está o site. No último quadro a página enche a tela. */
export class Cardapio3D {
  readonly cena = new THREE.Scene()
  static readonly DURACAO = 4.3
  private livro = new THREE.Group()
  private dobra = new THREE.Group()
  private folha: Folha | null = null
  private sombra = new THREE.ShadowMaterial({ opacity: 0.4 })
  private L = 2
  private centro = 1
  constructor(ambiente: THREE.Texture) {
    this.cena.background = new THREE.Color(ERVA); this.cena.environment = ambiente; this.cena.environmentIntensity = 0.42
    const formica = pintar(1024, 1024, (c) => {
      c.fillStyle = '#e0a21f'; c.fillRect(0, 0, 1024, 1024); const r = sorteio(2)
      for (let i = 0; i < 5200; i++) { c.fillStyle = r() > 0.5 ? 'rgba(255,240,190,.5)' : 'rgba(120,64,6,.32)'; c.beginPath(); c.ellipse(r() * 1024, r() * 1024, 1 + r() * 4, 1 + r() * 2, r() * 3, 0, 7); c.fill() }
    })
    formica.wrapS = formica.wrapT = THREE.RepeatWrapping; formica.repeat.set(7, 7)
    const mesa = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: formica, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.5 }))
    mesa.receiveShadow = true
    const sol = new THREE.DirectionalLight('#fff0d2', 2.3); sol.position.set(-3.5, 6, -2.5); sol.castShadow = true
    sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, far: 20 })
    sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02; sol.shadow.radius = 5
    this.cena.add(mesa, sol)
  }

  /** `site` é o retrato da primeira tela. Tela larga usa as duas páginas; celular, só a da direita. */
  montar(site: HTMLCanvasElement) {
    const prop = site.width / site.height, duas = prop >= 1
    const L = (this.L = duas ? (A * prop) / 2 : A * prop); this.centro = duas ? 0 : L / 2
    const couro = grao(256, 6, 3000, 3); couro.repeat.set(3, 4)
    const lado = new THREE.MeshPhysicalMaterial({ color: '#a8261c', roughness: 0.5, bumpMap: couro, bumpScale: 0.6 })
    const face = new THREE.MeshPhysicalMaterial({ map: capa(L / A), roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, bumpMap: couro, bumpScale: 0.5 })
    const caixa = (h: number) => new THREE.BoxGeometry(L + 0.05, h, A + 0.1)
    const fundo = new THREE.Mesh(caixa(0.04), lado); fundo.position.set(L / 2 + 0.025, 0.02, 0)
    const bloco = new THREE.Mesh(new THREE.BoxGeometry(L, 0.03, A), new THREE.MeshStandardMaterial({ color: '#e9e2cb' })); bloco.position.set(L / 2, 0.055, 0)
    const plano = () => new THREE.PlaneGeometry(L, A).rotateX(-Math.PI / 2)
    const direita = new THREE.Mesh(plano(), impresso(duas ? recorte(site, 0.5, 0.5) : recorte(site, 1, 0))); direita.position.set(L / 2, 0.0725, 0)
    const veu = new THREE.Mesh(plano(), this.sombra); veu.position.set(L / 2, 0.0745, 0); veu.receiveShadow = true
    const frente = new THREE.Mesh(caixa(0.035), [lado, lado, face, lado, lado, lado]); frente.position.set(L / 2 + 0.025, 0, 0)
    this.dobra.position.y = 0.115; this.dobra.add(frente)
    for (const m of [fundo, bloco, frente]) m.castShadow = m.receiveShadow = true
    const papel = guarda(L / A), verso = papel.clone(); verso.wrapS = THREE.RepeatWrapping; verso.repeat.x = -1; verso.offset.x = 1
    this.folha = new Folha(L, papel, duas ? recorte(site, -0.5, 0.5) : verso)
    this.livro.add(fundo, bloco, direita, veu, this.dobra, this.folha.grupo); this.cena.add(this.livro)
  }

  /** t em segundos; antes de `montar` só existe a mesa. */
  atualizar(t: number, camera: THREE.PerspectiveCamera) {
    const chega = THREE.MathUtils.clamp(t / 0.95, 0, 1), desliza = 1 - (1 - chega) ** 3
    const cai = chega < 0.72 ? 1 - (chega / 0.72) ** 2 : 0.05 * Math.sin(((chega - 0.72) / 0.28) * Math.PI)
    this.livro.position.set(2.6 * (1 - desliza), 2.6 * cai, -4.6 * (1 - desliza))
    this.livro.rotation.set(0.35 * cai, 0.85 * (1 - desliza), -0.22 * cai)
    const abre = suave((t - 0.95) / 1.35)
    this.dobra.rotation.z = abre * Math.PI
    this.dobra.position.y = 0.115 - 0.09 * suave((t - 1.7) / 0.5)
    this.folha?.virar(suave((t - 1.35) / 1.45))
    const mergulho = suave((t - 2.35) / (Cardapio3D.DURACAO - 2.4))
    this.sombra.opacity = 0.4 * (1 - mergulho)
    const x = THREE.MathUtils.lerp(this.L / 2, this.centro, abre)
    const cheia = A / 2 / Math.tan((FOV / 2) * (Math.PI / 180)) + 0.0725
    const d = THREE.MathUtils.lerp(cheia * 1.62, cheia, mergulho), inclina = 0.56 * (1 - Math.max(abre * 0.4, mergulho))
    camera.position.set(x, d * Math.cos(inclina), d * Math.sin(inclina))
    camera.up.set(0, 0, -1); camera.lookAt(x, 0, 0)
  }
}
