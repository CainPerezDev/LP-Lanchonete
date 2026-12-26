import * as THREE from 'three'
import type { Camada } from '../domain/lanche'
import { criarPeca } from './ingredientes'

interface Viva { grupo: THREE.Group; altura: number; y: number; vy: number; espera: number; escala: number; giro: number }
interface Saindo { grupo: THREE.Group; v: THREE.Vector3; w: THREE.Vector3; t: number }

/** O lanche como pilha de peças vivas: cada uma tem mola própria, entra caindo e sai voando. */
export class Lanche3D {
  readonly raiz = new THREE.Group()
  altura = 1
  /** 0 = montado; 1 = todas as peças separadas no ar. */
  explosao = 0
  private vivas = new Map<string, Viva>()
  private saindo: Saindo[] = []
  private ordem: string[] = []
  private lado = 1

  definirCamadas(camadas: Camada[], modo: 'animar' | 'cascata' | 'direto' = 'animar') {
    const novas = new Set(camadas.map((c) => c.chave))
    for (const [chave, p] of this.vivas) if (!novas.has(chave)) {
      this.vivas.delete(chave)
      if (modo !== 'animar') { this.raiz.remove(p.grupo); continue }
      this.lado *= -1
      this.saindo.push({ grupo: p.grupo, t: 0, v: new THREE.Vector3(this.lado * 4.2, 2.6, 1.2), w: new THREE.Vector3(1.5, 2, -this.lado * 4) })
    }
    if (modo !== 'animar') { for (const s of this.saindo) this.raiz.remove(s.grupo); this.saindo = [] }
    this.ordem = camadas.map((c) => c.chave)
    const alvos = this.alvos(camadas)
    camadas.forEach((c, i) => {
      const atual = this.vivas.get(c.chave)
      if (atual && modo !== 'cascata') { if (modo === 'direto') { atual.y = alvos[i]; atual.vy = 0 } return }
      const p = atual ?? { ...criarPeca(c.tipo), y: 0, vy: 0, espera: 0, escala: 1, giro: 0 }
      p.giro = c.tipo.startsWith('pao') ? 0 : Number(c.chave.split('-')[1]) * 1.1
      if (!atual) { this.vivas.set(c.chave, p); this.raiz.add(p.grupo) }
      if (modo === 'direto') p.y = alvos[i]
      else { p.y = alvos[i] + (modo === 'cascata' ? 4.2 : 2.3); p.vy = 0; p.espera = modo === 'cascata' ? i * 0.12 : 0.1; p.escala = modo === 'cascata' ? 1 : 0.55; p.grupo.visible = false }
    })
    if (modo === 'direto') this.atualizar(0)
  }

  private alvos(camadas?: Camada[]) {
    const n = this.ordem.length, alvos: number[] = []
    let y = 0
    this.ordem.forEach((k, i) => {
      alvos.push(y + this.explosao * 0.5 * i)
      const altura = this.vivas.get(k)?.altura ?? (camadas ? criarPeca(camadas[i].tipo).altura : 0)
      y += altura
    })
    this.altura = y + this.explosao * 0.5 * (n - 1)
    return alvos
  }

  /** Altura do centro da peça na posição i, para a câmera seguir. */
  alturaDe(i: number) {
    const p = this.vivas.get(this.ordem[Math.max(0, Math.min(this.ordem.length - 1, i))])
    return p ? p.y + p.altura / 2 : 0
  }

  atualizar(dt: number) {
    const alvos = this.alvos()
    this.ordem.forEach((k, i) => {
      const p = this.vivas.get(k)!
      if (p.espera > 0) p.espera -= dt
      if (p.espera <= 0) {
        p.grupo.visible = true
        for (let passo = 0; passo < 4; passo++) {
          const h = dt / 4
          p.vy += ((alvos[i] - p.y) * 190 - p.vy * 17) * h
          p.y += p.vy * h
        }
        const piso = alvos[i] - 0.06
        if (p.y < piso && this.explosao < 0.01) { p.y = piso; p.vy *= -0.25 }
        p.escala += (1 - p.escala) * Math.min(1, dt * 12)
      }
      p.grupo.position.y = p.y
      p.grupo.rotation.y = p.giro + this.explosao * (i % 2 ? 0.35 : -0.25)
      p.grupo.scale.setScalar(p.escala)
    })
    this.saindo = this.saindo.filter((s) => {
      s.t += dt; s.v.y -= 5 * dt
      s.grupo.position.addScaledVector(s.v, dt)
      s.grupo.rotation.x += s.w.x * dt; s.grupo.rotation.y += s.w.y * dt; s.grupo.rotation.z += s.w.z * dt
      s.grupo.scale.setScalar(Math.max(0.001, 1 - Math.max(0, s.t - 0.25) / 0.6))
      if (s.t < 0.85) return true
      this.raiz.remove(s.grupo); return false
    })
  }
}
