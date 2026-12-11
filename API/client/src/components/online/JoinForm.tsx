import { useState, type FormEvent } from 'react'

type Props = { readonly onJoin: (room: string, name: string, color: string) => void }

export function JoinForm({ onJoin }: Props) {
  const [room, setRoom] = useState('')
  const [name, setName] = useState('')
  const [color, setColor] = useState('#61dafb')
  const valid = /^[a-z0-9-]{1,16}$/.test(room) && name.trim() !== ''

  const submit = (event: FormEvent): void => {
    event.preventDefault()
    if (valid) onJoin(room, name.trim(), color)
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>Rejoindre une salle</h2>
      <div className="row">
        <input value={room} onChange={(e) => setRoom(e.target.value.toLowerCase())} placeholder="code de salle (a-z, 0-9, -)" maxLength={16} />
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Pseudo" maxLength={16} />
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Couleur" />
        <button type="submit" className="primary" disabled={!valid}>
          Entrer
        </button>
      </div>
      <p className="muted">Le même code sur deux machines = la même salle.</p>
    </form>
  )
}
