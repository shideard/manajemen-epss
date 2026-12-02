import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { BatasGalat } from './components/HalamanGalat'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BatasGalat layar>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </BatasGalat>
  </StrictMode>,
)
