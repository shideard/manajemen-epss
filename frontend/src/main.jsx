import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { BatasGalat } from './components/HalamanGalat'
import { temaTersimpan, terapkanTema } from './lib/tema'

// Sebelum render pertama, supaya warna tema tidak berkedip dari lime
terapkanTema(temaTersimpan())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BatasGalat layar>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </BatasGalat>
  </StrictMode>,
)
