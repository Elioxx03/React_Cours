// Le chat : une liste et un champ contrôlé. Il ne connaît pas le réseau : il reçoit des lignes
// et appelle onSend. C'est OnlineScreen qui parle au serveur.

import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { ChatLine } from '../../../../shared/src/protocol.ts'

type Props = { readonly lines: readonly ChatLine[]; readonly you: string | null; readonly onSend: (text: string) => void }

export function Chat({ lines, you, onSend }: Props) {
  const [text, setText] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' })
  }, [lines])

  const submit = (event: FormEvent): void => {
    event.preventDefault()
    if (text.trim() === '') return
    onSend(text.trim())
    setText('')
  }

  return (
    <div className="chat">
      <ul className="chat-lines" aria-live="polite">
        {lines.map((line) => (
          <li key={`${line.from}-${line.at}`} className={line.from === you ? 'mine' : ''}>
            <strong>{line.name}</strong> {line.text}
          </li>
        ))}
        <div ref={endRef} />
      </ul>
      <form className="row" onSubmit={submit}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Message" maxLength={200} />
        <button type="submit" disabled={text.trim() === ''}>
          Envoyer
        </button>
      </form>
    </div>
  )
}
