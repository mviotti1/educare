import { useEffect, useState } from 'react'
import './App.css'

export default function App() {
  const [status, setStatus] = useState('cargando…')

  useEffect(() => {
    let cancelled = false

    // Ruta relativa a propósito: nginx la proxya a backend:3000 en producción
    // y Vite al Express local en desarrollo. Nada de VITE_API_URL horneado.
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data) => {
        if (!cancelled) setStatus(data.status)
      })
      .catch(() => {
        if (!cancelled) setStatus('sin conexión')
      })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main>
      <h1>Educare</h1>
      <p>
        Estado de la API: <strong data-cy="api-status">{status}</strong>
      </p>
    </main>
  )
}
