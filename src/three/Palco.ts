import * as THREE from 'three'
import { EXTRAS, INGREDIENTES, LANCHES, type Quantidades } from '../config/loja'
import { montarCamadas } from '../domain/lanche'
import { criarVapor, estudio, separacao } from './acabamento'
import { criarExtra } from './acompanhamentos'
import { Cardapio3D } from './Cardapio3D'
import { criarPeca, definirDetalhe } from './ingredientes'
import { Lanche3D } from './Lanche3D'

export type Miniaturas = Record<string, string>
export interface Area { x: number; y: number; l: number; a: number }
/** Posição da rolagem traduzida em cena. O lanche cabe dentro de `area` (px), que nunca inclui texto. */
export interface Quadro { visivel: boolean; explosao: number; indice: number; foco: number; area: Area | null; /** Altura em px onde o 3D some, para não descer sobre a legenda. */ corte: number | null }
const PARADO: Quadro = { visivel: true, explosao: 0, indice: 0, foco: 0, area: null, corte: null }

export class Palco {
  readonly tela = document.createElement('canvas')
  aoRolar: () => Quadro = () => PARADO
  readonly calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
  private r: THREE.WebGLRenderer
  private cena = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60)
  private lanche = new Lanche3D()
  private chao: THREE.Mesh
  private vapor = criarVapor()
  private corte: number | null = null
  private livro: Cardapio3D | null
  private modo: 'abertura' | 'pagina' | 'montador' = 'abertura'
  private tAbertura = -1
  private fimAbertura: (() => void) | null = null
  private antes = 0
  private giro = 0.4
  private vGiro = 0
  private inclina = 0.2
  private arrastando = false
  private alturaCam = 0.8
  private camDist = 8
  private l = 1
  private a = 1
  private dpr: number
  private lentos = 0
  private observador = new ResizeObserver(() => this.medir())
  private camadasPagina = montarCamadas(LANCHES[0].receita)

  constructor() {
    const toque = matchMedia('(pointer: coarse)').matches
    const fraco = toque && (navigator.hardwareConcurrency ?? 8) <= 4
    definirDetalhe(fraco ? 0.55 : toque ? 0.75 : 1)
    this.r = new THREE.WebGLRenderer({ canvas: this.tela, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.dpr = Math.min(devicePixelRatio, fraco ? 1.25 : toque ? 1.75 : 2)
    this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 1.14
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap
    const ambiente = estudio(this.r)
    this.livro = new Cardapio3D(ambiente)
    this.cena.environment = ambiente; this.cena.environmentIntensity = 0.62
    const sol = new THREE.DirectionalLight('#ffedd0', 2.5); sol.position.set(-3, 6.5, 4.5); sol.castShadow = true
    sol.shadow.mapSize.setScalar(fraco ? 1024 : 2048)
    Object.assign(sol.shadow.camera, { left: -2.2, right: 2.2, top: 4.5, bottom: -3, near: 1, far: 18 })
    sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03; sol.shadow.radius = 4
    const contra = new THREE.DirectionalLight('#ffdcae', 1); contra.position.set(4, 3, -5)
    this.chao = new THREE.Mesh(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.36 }))
    this.chao.receiveShadow = true
    this.vapor.malha.visible = !this.calmo
    this.cena.add(sol, contra, this.chao, this.lanche.raiz, this.vapor.malha)
    this.tela.addEventListener('webglcontextlost', (e) => e.preventDefault())
    this.r.setAnimationLoop((t) => this.quadro(t))
  }

  montarEm(lugar: HTMLElement) {
    this.observador.disconnect(); lugar.appendChild(this.tela); this.observador.observe(lugar); this.medir()
  }
  private medir() {
    const p = this.tela.parentElement
    if (!p || !p.clientWidth || !p.clientHeight) return
    this.l = p.clientWidth; this.a = p.clientHeight; this.r.setPixelRatio(this.dpr); this.r.setSize(this.l, this.a)
    this.desenhar()
  }

  /** Fotografa lanches, porções e ingredientes com o mesmo motor da página. */
  async gerarMiniaturas(progresso: (p: number) => void): Promise<Miniaturas> {
    const saida: Miniaturas = {}
    const avulso = new THREE.Group(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 40)
    const foto = (id: string, alvo: THREE.Object3D, tam: number, alturaVista: number) => {
      this.lanche.raiz.visible = false; this.cena.add(alvo); alvo.updateMatrixWorld(true)
      const cx = new THREE.Box3().setFromObject(alvo), c = cx.getCenter(new THREE.Vector3()), t = cx.getSize(new THREE.Vector3())
      const d = (Math.max(t.y * 1.12, Math.max(t.x, t.z) * 1.16) / 2) / Math.tan((12 * Math.PI) / 180) + t.z / 2
      this.chao.position.y = cx.min.y
      cam.position.set(c.x, c.y + d * Math.sin(alturaVista), d * Math.cos(alturaVista)); cam.lookAt(c)
      this.r.setPixelRatio(1); this.r.setSize(tam, tam, false); this.r.render(this.cena, cam)
      saida[id] = this.tela.toDataURL('image/webp', 0.9)
      this.cena.remove(alvo); this.lanche.raiz.visible = true; this.chao.position.y = 0
      this.medir()
    }
    const soltos = (f: () => void) => () => { separacao.value = 1; f(); separacao.value = 0 }
    const tarefas: (() => void)[] = [
      ...LANCHES.map((l) => () => { const x = new Lanche3D(); x.definirCamadas(montarCamadas(l.receita), 'direto'); x.raiz.rotation.y = 0.5; foto(l.id, x.raiz, 640, 0.2) }),
      ...EXTRAS.map((e) => soltos(() => { const g = criarExtra(e); g.rotation.y = e.modelo === 'batata' ? -0.35 : 0; foto(e.id, g, 320, e.modelo === 'aneis' ? 0.5 : 0.2) })),
      ...INGREDIENTES.map((i) => soltos(() => { avulso.clear(); avulso.add(criarPeca(i.id).grupo); foto(`ingrediente:${i.id}`, avulso, 160, 0.62) })),
    ]
    for (let i = 0; i < tarefas.length; i++) {
      tarefas[i](); progresso((i + 1) / tarefas.length)
      await new Promise((ok) => setTimeout(ok))
    }
    return saida
  }

  /** Monta o cardápio com o site dentro. Devolve o retrato, igual ao último quadro da abertura. */
  prepararAbertura(retratar: (lanche: HTMLCanvasElement, l: number, a: number, dpr: number) => HTMLCanvasElement) {
    this.lanche.definirCamadas(this.camadasPagina, 'direto')
    const q = this.aoRolar()
    this.lanche.raiz.rotation.y = this.giro; this.enquadrar(q, 100)
    this.camera.up.set(0, 1, 0); this.camera.aspect = this.l / this.a; this.camera.updateProjectionMatrix()
    this.r.render(this.cena, this.camera)
    const retrato = retratar(this.tela, this.l, this.a, this.dpr)
    this.livro?.montar(retrato); this.desenhar()
    return retrato
  }
  abrirCardapio() { this.tAbertura = 0; return new Promise<void>((ok) => { this.fimAbertura = ok }) }
  entrarNaPagina(comQueda: boolean) {
    this.livro = null; this.fimAbertura = null; this.modo = 'pagina'; this.camera.up.set(0, 1, 0)
    this.lanche.definirCamadas(this.camadasPagina, comQueda && !this.calmo ? 'cascata' : 'direto')
  }
  entrarNoMontador(q: Quantidades) {
    this.modo = 'montador'; this.giro = 0.4; this.inclina = 0.2; this.lanche.explosao = 0
    this.lanche.definirCamadas(montarCamadas(q), this.calmo ? 'direto' : 'cascata')
  }
  mudarLanche(q: Quantidades) { this.lanche.definirCamadas(montarCamadas(q), this.calmo ? 'direto' : 'animar') }
  sairDoMontador() { this.modo = 'pagina'; this.lanche.definirCamadas(this.camadasPagina, 'direto') }

  arrastar(dx: number, dy: number) {
    this.arrastando = true; this.vGiro = dx * 0.6
    this.giro += dx * 0.01; this.inclina = THREE.MathUtils.clamp(this.inclina + dy * 0.005, -0.05, 1.1)
  }
  soltar() { this.arrastando = false }

  private quadro(agora: number) {
    const bruto = (agora - this.antes) / 1000; this.antes = agora
    const dt = Math.min(0.05, Math.max(0.001, bruto))
    if (this.modo === 'abertura') {
      if (this.tAbertura >= 0) {
        this.tAbertura += Math.min(bruto, 0.4)
        if (this.tAbertura >= Cardapio3D.DURACAO) { this.fimAbertura?.(); this.fimAbertura = null }
      }
      this.desenhar(); return
    }
    let q = PARADO
    if (this.modo === 'pagina') { q = this.aoRolar(); if (!q.visivel) return }
    this.ajustarQualidade(bruto)
    if (!this.arrastando) {
      this.vGiro *= Math.exp(-dt * 3)
      this.giro += (this.vGiro + (this.calmo ? 0 : 0.16)) * dt
      if (this.modo === 'pagina') this.inclina += (0.2 - this.inclina) * dt * 3
    }
    this.lanche.explosao = q.explosao; separacao.value = Math.min(1, q.explosao * 2.5)
    const v = this.vapor.material.uniforms
    v.t.value += dt; v.forca.value += (Math.max(0, 1 - q.explosao * 5) * 0.34 - v.forca.value) * dt * 1.5
    this.lanche.raiz.rotation.y = this.giro
    this.lanche.atualizar(dt)
    this.enquadrar(q, dt)
    this.desenhar()
  }

  private enquadrar(q: Quadro, dt: number) {
    const tan = Math.tan((14 * Math.PI) / 180)
    const alto = this.modo === 'montador' ? Math.max(1.9, this.lanche.altura + 0.5) : 2.1
    const area = q.area ?? { x: 8, y: 20, l: this.l - 16, a: this.a - 56 }
    // 2.8 = diâmetro com alface e bacon girando; +0.7 porque a frente do lanche fica mais perto da câmera
    const dist = (Math.max(2.8 / Math.max(80, area.l), alto / Math.max(80, area.a)) * this.a) / (2 * tan) + 0.7
    const i = Math.floor(q.indice), f = q.indice - i
    const camada = THREE.MathUtils.lerp(this.lanche.alturaDe(i), this.lanche.alturaDe(i + 1), f)
    const alvoY = THREE.MathUtils.lerp(this.lanche.altura / 2, camada, q.foco)
    const k = 1 - Math.exp(-dt * 9)
    this.alturaCam += (alvoY - this.alturaCam) * k; this.camDist += (dist - this.camDist) * k
    const inc = this.inclina + q.foco * 0.12
    this.camera.position.set(0, this.alturaCam + this.camDist * Math.sin(inc), this.camDist * Math.cos(inc))
    this.camera.lookAt(0, this.alturaCam, 0)
    this.camera.setViewOffset(this.l, this.a, this.l / 2 - area.x - area.l / 2, this.a / 2 - area.y - area.a / 2, this.l, this.a)
    this.chao.visible = q.explosao < 0.35
    this.vapor.malha.position.set(0, this.lanche.altura + 0.62, -0.35)
    if (q.corte !== this.corte) {
      this.corte = q.corte
      this.tela.style.maskImage = q.corte === null ? '' : `linear-gradient(#000 ${q.corte - 56}px, transparent ${q.corte}px)`
    }
  }

  private desenhar() {
    this.camera.aspect = this.l / this.a
    if (this.modo === 'abertura' && this.livro) {
      this.camera.clearViewOffset(); this.camera.updateProjectionMatrix()
      this.livro.atualizar(Math.max(0, this.tAbertura), this.camera)
      this.r.render(this.livro.cena, this.camera)
    } else { this.camera.updateProjectionMatrix(); this.r.render(this.cena, this.camera) }
  }

  /** Se o aparelho não acompanha, reduz a resolução em vez de travar. */
  private ajustarQualidade(dt: number) {
    if (dt > 0.25) return
    this.lentos = dt > 0.034 ? this.lentos + 1 : Math.max(0, this.lentos - 1)
    if (this.lentos > 45 && this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.78); this.lentos = 0; this.medir() }
  }
}

export function criarPalco(): Palco | null {
  try { return new Palco() } catch (e) { console.warn('3D indisponível; o site segue sem ele.', e); return null }
}
