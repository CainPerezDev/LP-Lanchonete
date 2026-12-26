import * as THREE from 'three'
import type { Extra } from '../config/loja'
import { LOJA } from '../config/loja'
import { grao, pintar, sorteio } from './texturas'

const mat = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p)
function malha(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true
  return o
}
const torno = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 64)

function batata() {
  const g = new THREE.Group(), r = sorteio(8)
  const caixa = new THREE.BoxGeometry(1.5, 1.15, 0.7, 1, 1, 1), p = caixa.attributes.position
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { p.setX(i, p.getX(i) * 0.72); p.setZ(i, p.getZ(i) * 0.72) }
  caixa.computeVertexNormals()
  const frente = pintar(512, 400, (c) => {
    c.fillStyle = '#d7372b'; c.fillRect(0, 0, 512, 400)
    c.fillStyle = '#f5b82e'; c.textAlign = 'center'; c.font = '96px Shrikhand'
    const [a, b] = LOJA.nome.split(' '); c.fillText(a, 256, 190); if (b) c.fillText(b, 256, 282, 440)
  })
  const liso = mat({ color: '#c92f24', roughness: 0.55 }), impresso = mat({ map: frente, roughness: 0.5 })
  const m = new THREE.Mesh(caixa, [liso, liso, mat({ color: '#7a1812' }), liso, impresso, impresso])
  m.position.y = 0.575; m.castShadow = true; g.add(m)
  for (let i = 0; i < 64; i++) {
    const h = 0.8 + r() * 0.75, x = (r() - 0.5) * 1.3, z = (r() - 0.5) * 0.52
    const f = malha(new THREE.BoxGeometry(0.105, h, 0.105), mat({ color: new THREE.Color('#f6c352').lerp(new THREE.Color('#d98a22'), r() * 0.7), roughness: 0.55, clearcoat: 0.25 }), x, 0.95 + r() * 0.3, z)
    f.rotation.set(z * 0.5 + (r() - 0.5) * 0.25, r() * 3, -x * 0.35 + (r() - 0.5) * 0.3)
    g.add(f)
  }
  return g
}

function aneis() {
  const g = new THREE.Group(), r = sorteio(12)
  const relevo = grao(256, 6, 1600, 6); relevo.repeat.set(6, 2)
  const m = mat({ color: '#d98c2b', roughness: 0.75, bumpMap: relevo, bumpScale: 3 })
  const lugares = [[-0.55, 0.16, 0.2, 0], [0.55, 0.16, 0.15, 0], [0, 0.16, -0.45, 0], [-0.05, 0.42, 0.1, 0.15], [0.35, 0.66, -0.12, -0.3], [-0.42, 0.62, -0.1, 0.4], [0.02, 0.98, 0.05, 0.12]]
  for (const [x, y, z, t] of lugares) {
    const geo = new THREE.TorusGeometry(0.42 + r() * 0.08, 0.15, 24, 72).rotateX(Math.PI / 2), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) * 13, b = p.getY(i) * 13, c = p.getZ(i) * 13
      const k = 1 + 0.018 * (Math.sin(a + b * 1.7) + Math.sin(c * 1.4 - b) + Math.sin(a * 2.3 + c * 2.1))
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * (k * 1.1), p.getZ(i) * k)
    }
    geo.computeVertexNormals()
    const o = malha(geo, m, x, y, z); o.rotation.set(t, r() * 3, t * 0.7); g.add(o)
  }
  return g
}

function lata(e: Extra) {
  const rotulo = pintar(1024, 640, (c) => {
    c.fillStyle = e.cor!; c.fillRect(0, 0, 1024, 640)
    c.fillStyle = 'rgba(255,255,255,.95)'; c.font = '150px Shrikhand'; c.textAlign = 'center'
    const nome = e.id === 'cola' ? 'Cola' : e.nome
    for (const x of [256, 768]) { c.save(); c.translate(x, 350); c.rotate(-0.14); c.fillText(nome, 0, 0, 440); c.restore() }
    c.fillStyle = '#f5b82e'; c.fillRect(0, 480, 1024, 34)
  })
  const g = new THREE.Group(), metal = mat({ color: '#dfe3e6', metalness: 1, roughness: 0.25 })
  const corpo = malha(new THREE.CylinderGeometry(0.52, 0.52, 1.5, 64, 1, true), mat({ map: rotulo, metalness: 0.45, roughness: 0.3, clearcoat: 0.6 }), 0, 0.92)
  corpo.rotation.y = Math.PI / 2 + 0.35
  g.add(corpo, malha(torno([[0, 0.06], [0.36, 0.06], [0.4, 0], [0.43, 0.02], [0.52, 0.17]]), metal),
    malha(torno([[0.52, 1.67], [0.43, 1.82], [0.44, 1.86], [0.41, 1.86], [0.39, 1.8], [0, 1.8]]), metal))
  const aba = malha(new THREE.TorusGeometry(0.1, 0.025, 10, 30).rotateX(Math.PI / 2), metal, 0.08, 1.83, 0); g.add(aba)
  return g
}

function copo(e: Extra, shake: boolean) {
  const g = new THREE.Group()
  const vidro = mat({ color: '#ffffff', transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })
  const nivel = shake ? 1.62 : 1.45
  g.add(malha(torno([[0, 0.05], [0.38, 0.05], [0.38 + 0.17 * (nivel / 1.7), nivel], [0, nivel]]), mat({ color: e.cor!, roughness: shake ? 0.5 : 0.25, clearcoat: 0.5 })))
  const v = malha(torno([[0, 0], [0.42, 0], [0.6, 1.75], [0.57, 1.75]]), vidro); v.castShadow = false; v.renderOrder = 2; g.add(v)
  if (shake) {
    const creme = mat({ color: '#fff8ec', roughness: 0.45, clearcoat: 0.2 })
    const camadas: [number, number, number][] = [[0.42, 0.14, 1.68], [0.32, 0.13, 1.86], [0.2, 0.11, 2.02], [0.09, 0.09, 2.15]]
    for (const [R, t, y] of camadas) { const o = malha(new THREE.TorusGeometry(R, t, 18, 48).rotateX(Math.PI / 2), creme, 0, y); o.rotation.z = 0.09; g.add(o) }
    g.add(malha(new THREE.SphereGeometry(0.3, 24, 16), creme, 0, 1.8), malha(new THREE.SphereGeometry(0.12, 24, 18), mat({ color: '#c4141f', roughness: 0.15, clearcoat: 1 }), 0, 2.3))
  } else {
    const r = sorteio(3)
    for (let i = 0; i < 5; i++) { const o = malha(new THREE.BoxGeometry(0.26, 0.26, 0.26), mat({ color: '#fff3dc', transparent: true, opacity: 0.7, roughness: 0.1 }), (r() - 0.5) * 0.55, 1.46, (r() - 0.5) * 0.55); o.rotation.set(r() * 3, r() * 3, r()); g.add(o) }
    const fatia = malha(new THREE.CylinderGeometry(0.33, 0.33, 0.07, 40), [mat({ color: '#f58a0c', roughness: 0.5 }), mat({ color: '#ffb23d', roughness: 0.3, clearcoat: 0.6 }), mat({ color: '#ffb23d', roughness: 0.3, clearcoat: 0.6 })] as unknown as THREE.Material, 0.55, 1.75, 0.1)
    fatia.rotation.set(Math.PI / 2, 0, 0.3); g.add(fatia)
  }
  const canudo = malha(new THREE.CylinderGeometry(0.045, 0.045, 1.6, 16), mat({ color: '#d7372b', roughness: 0.4 }), -0.22, 1.85, 0.05)
  canudo.rotation.z = 0.2; g.add(canudo)
  return g
}

export function criarExtra(e: Extra) {
  if (e.modelo === 'batata') return batata()
  if (e.modelo === 'aneis') return aneis()
  if (e.modelo === 'lata') return lata(e)
  return copo(e, e.modelo === 'milkshake')
}
