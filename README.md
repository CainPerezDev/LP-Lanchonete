# Chapa Dourada

Site de lanchonete com montagem do lanche em 3D, frete por CEP, Pix e pedido pelo WhatsApp.

```powershell
npm run dev      # abre em http://localhost:5173
npm test         # confere preços, frete, Pix e pedido
npm run build    # gera a pasta dist, pronta para publicar
```

## Pôr uma loja de verdade
1. Edite `src/config/loja.ts`: nome, endereço, coordenadas, WhatsApp, chave Pix, frete, produtos e preços. Mude `demonstracao` para `false`.
2. As cores ficam no começo de `src/ui/estilos.css`; o título da aba, em `index.html`.
3. Faça um Pix de valor baixo pelo QR antes de divulgar.

## Pizzaria ou marmitaria
Os textos e preços mudam em `loja.ts`. As peças 3D novas entram em `src/three/ingredientes.ts`, e a ordem em que elas se montam, em `src/domain/lanche.ts`.

## Limites
- O Pix não é confirmado sozinho: a loja confere o comprovante.
- A distância é uma estimativa (linha reta x 1,3). Se o serviço de CEP falhar, o frete fica a combinar e o Pix é desligado.
- Os preços são calculados no navegador do cliente. A loja deve conferir o valor do pedido.
