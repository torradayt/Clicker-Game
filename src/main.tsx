import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/cormorant/index.css'
import '@fontsource-variable/cormorant/wght-italic.css'
import '@fontsource-variable/manrope/index.css'
import './styles/global.css'
import App from './App'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Elemento #root não encontrado.')
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
