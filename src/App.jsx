import { useEffect, useState } from 'react'

function App() {
  const [status, setStatus] = useState('')

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/health`)
      .then((res) => {
        if (!res.ok) throw new Error('unhealthy')
        return res.json()
      })
      .then((data) => {
        setStatus(`API: ${data.status} / DB: ${data.db}`)
      })
      .catch(() => {
        setStatus('API unreachable')
      })
  }, [])

  return (
    <>
      <h1>WowSim</h1>
      <p>{status}</p>
    </>
  )
}

export default App
