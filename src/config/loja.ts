/**
 * Tudo que muda de uma loja para outra fica aqui.
 * Dinheiro sempre em centavos (3699 = R$ 36,99).
 * As cores ficam no começo de src/ui/estilos.css.
 */
export const LOJA = {
  /** true mostra os avisos de demonstração. Mude para false ao pôr dados reais. */
  demonstracao: true,
  nome: 'Chapa Dourada',
  cidade: 'Dourados',
  uf: 'MS',
  endereco: 'Av. Marcelino Pires, s/n, Centro',
  horario: 'Terça a domingo, das 18h às 23h30',
  /** Só números: país + DDD + telefone. */
  whatsapp: '5567900000000',
  whatsappVisivel: '(67) 90000-0000',
  pix: { chave: 'pix@chapadourada.example', nome: 'Chapa Dourada', cidade: 'Dourados' },
  /** Ponto de saída das entregas. */
  coordenadas: { lat: -22.2211, lng: -54.8056 },
  frete: { gratisAteKm: 3, porKmCentavos: 250, maximoKm: 12, fatorRuas: 1.3 },
} as const

export type IngredienteId =
  | 'molho' | 'alface' | 'tomate' | 'carne' | 'frango' | 'queijo'
  | 'bacon' | 'ovo' | 'cebola' | 'picles' | 'palha'

export type Quantidades = Partial<Record<IngredienteId, number>>

export interface Ingrediente { id: IngredienteId; nome: string; preco: number; max: number; frase: string }

export const INGREDIENTES: Ingrediente[] = [
  { id: 'carne', nome: 'Hambúrguer 150 g', preco: 1100, max: 3, frase: 'Moído no dia e prensado na chapa quente até criar casquinha.' },
  { id: 'frango', nome: 'Frango crocante', preco: 1000, max: 3, frase: 'Filé empanado na hora, frito até estalar.' },
  { id: 'queijo', nome: 'Cheddar', preco: 450, max: 3, frase: 'Entra com a carne ainda na chapa, para derreter por cima dela.' },
  { id: 'bacon', nome: 'Bacon', preco: 600, max: 2, frase: 'Tiras longas, douradas na própria gordura.' },
  { id: 'ovo', nome: 'Ovo frito', preco: 300, max: 2, frase: 'Borda firme e gema mole.' },
  { id: 'alface', nome: 'Alface', preco: 150, max: 2, frase: 'Folha crespa e gelada, lavada de manhã.' },
  { id: 'tomate', nome: 'Tomate', preco: 200, max: 2, frase: 'Maduro, em rodelas grossas.' },
  { id: 'cebola', nome: 'Cebola roxa', preco: 150, max: 2, frase: 'Em anéis finos, para dar mordida sem arder.' },
  { id: 'picles', nome: 'Picles', preco: 250, max: 2, frase: 'Azedinho, curtido na casa.' },
  { id: 'palha', nome: 'Batata palha', preco: 250, max: 2, frase: 'Fininha, porque x-tudo sem palha não é x-tudo.' },
  { id: 'molho', nome: 'Molho da casa', preco: 200, max: 2, frase: 'Maionese temperada com páprica e alho assado.' },
]

export interface Lanche { id: string; nome: string; descricao: string; preco: number; receita: Quantidades; destaque?: boolean }

export const LANCHES: Lanche[] = [
  { id: 'chapa-dourada', nome: 'Chapa Dourada', preco: 3699, destaque: true,
    descricao: 'Hambúrguer de 150 g, cheddar, bacon, alface, tomate, cebola roxa e molho da casa.',
    receita: { molho: 1, alface: 1, tomate: 1, carne: 1, queijo: 1, bacon: 1, cebola: 1 } },
  { id: 'classico', nome: 'Clássico', preco: 2490,
    descricao: 'Hambúrguer, cheddar, picles e molho da casa.',
    receita: { molho: 1, carne: 1, queijo: 1, picles: 1 } },
  { id: 'salada', nome: 'X-Salada', preco: 2790,
    descricao: 'Hambúrguer, cheddar, alface, tomate e molho da casa.',
    receita: { molho: 1, alface: 1, tomate: 1, carne: 1, queijo: 1 } },
  { id: 'frango', nome: 'Frango Crocante', preco: 3290,
    descricao: 'Frango empanado, cheddar, alface, picles e molho da casa.',
    receita: { molho: 1, alface: 1, frango: 1, queijo: 1, picles: 1 } },
  { id: 'duplo', nome: 'Duplo Cheddar', preco: 4290,
    descricao: 'Dois hambúrgueres, dois cheddares, bacon e cebola roxa.',
    receita: { molho: 1, carne: 2, queijo: 2, bacon: 1, cebola: 1 } },
  { id: 'tudo', nome: 'X-Tudo', preco: 4690,
    descricao: 'Hambúrguer, cheddar, bacon, ovo, alface, tomate, batata palha e molho da casa.',
    receita: { molho: 1, alface: 1, tomate: 1, carne: 1, queijo: 1, bacon: 1, ovo: 1, palha: 1 } },
]

export type ModeloExtra = 'batata' | 'aneis' | 'lata' | 'suco' | 'milkshake'
export interface Extra { id: string; nome: string; descricao: string; preco: number; modelo: ModeloExtra; cor?: string }

export const EXTRAS: Extra[] = [
  { id: 'batata', nome: 'Batata frita', descricao: 'Porção de 300 g', preco: 1890, modelo: 'batata' },
  { id: 'aneis', nome: 'Anéis de cebola', descricao: '10 unidades', preco: 2190, modelo: 'aneis' },
  { id: 'guarana', nome: 'Guaraná', descricao: 'Lata de 350 ml', preco: 690, modelo: 'lata', cor: '#1f8a4c' },
  { id: 'cola', nome: 'Refrigerante de cola', descricao: 'Lata de 350 ml', preco: 690, modelo: 'lata', cor: '#c4281f' },
  { id: 'laranja', nome: 'Suco de laranja', descricao: 'Copo de 400 ml', preco: 990, modelo: 'suco', cor: '#f79a1c' },
  { id: 'milkshake', nome: 'Milk-shake de morango', descricao: 'Copo de 400 ml', preco: 1790, modelo: 'milkshake', cor: '#f0a3b1' },
]
