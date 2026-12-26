import { createRoot } from 'react-dom/client'
import '@fontsource/shrikhand/latin.css'
import '@fontsource-variable/instrument-sans'
import './ui/estilos.css'
import { App } from './ui/App'
import { criarPalco } from './three/Palco'

history.scrollRestoration = 'manual'
// As letras são pintadas nas texturas 3D, então precisam chegar antes; se demorarem, segue sem elas.
const fontes = Promise.all([document.fonts.load('40px Shrikhand'), document.fonts.load('32px "Instrument Sans Variable"')]).catch(() => {})
await Promise.race([fontes, new Promise((ok) => setTimeout(ok, 3000))])
// Em desenvolvimento, ?sem3d mostra o site como em um aparelho sem WebGL.
const palco = import.meta.env.DEV && location.search.includes('sem3d') ? null : criarPalco()
if (import.meta.env.DEV) Object.assign(window, { palco })
createRoot(document.getElementById('raiz')!).render(<App palco={palco} />)
