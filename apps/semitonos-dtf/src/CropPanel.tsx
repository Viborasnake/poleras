import {useLayoutEffect, useRef, useState, type PointerEvent} from 'react'
import {dragCrop, drawCrop, type CropHandle, type CropRect} from './crop'
import EditorDialog from './EditorDialog'

export type {CropRect} from './crop'

const fields = [
  ['x', 'Desde izquierda', 0],
  ['y', 'Desde arriba', 0],
  ['width', 'Ancho', 1],
  ['height', 'Alto', 1],
] as const
const handles = ['nw', 'n', 'ne', 'w', 'e', 'sw', 's', 'se'] as const

type Drag = {
  pointerId: number
  handle: CropHandle | 'draw'
  rect: CropRect
  start: {x: number; y: number}
}

type Props = {
  image: HTMLImageElement
  initial: CropRect
  onApply: (rect: CropRect) => void
  onCancel: () => void
}

export default function CropPanel({image, initial, onApply, onCancel}: Props) {
  const [rect, setRect] = useState(initial)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<Drag | null>(null)
  const width = image.naturalWidth
  const height = image.naturalHeight
  const scale = Math.min(600 / width, 340 / height, 1)
  const valid = Object.values(rect).every(Number.isInteger) &&
    rect.x >= 0 && rect.y >= 0 && rect.width > 0 && rect.height > 0 &&
    rect.x + rect.width <= width && rect.y + rect.height <= height
  const fullImage = valid && rect.width === width && rect.height === height
  const selection = {
    left: `${rect.x / width * 100}%`,
    top: `${rect.y / height * 100}%`,
    width: `${rect.width / width * 100}%`,
    height: `${rect.height / height * 100}%`,
  }

  useLayoutEffect(() => {
    const preview = canvas.current!
    preview.width = Math.max(1, Math.round(width * scale))
    preview.height = Math.max(1, Math.round(height * scale))
    preview.getContext('2d')?.drawImage(image, 0, 0, preview.width, preview.height)
  }, [image, width, height, scale])

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary || drag.current) return
    const target = event.target as HTMLElement
    const handle = target.dataset.cropHandle as CropHandle | undefined
    drag.current = {
      pointerId: event.pointerId,
      handle: handle === 'move' && fullImage ? 'draw' : handle ?? 'draw',
      rect,
      start: {x: event.clientX, y: event.clientY},
    }
    event.currentTarget.closest('dialog')?.setPointerCapture(event.pointerId)
    event.preventDefault()
  }

  function updateDrag(event: PointerEvent<HTMLDialogElement>) {
    const active = drag.current
    if (active?.pointerId !== event.pointerId) return
    const bounds = canvas.current!.getBoundingClientRect()
    const scaleX = width / bounds.width
    const scaleY = height / bounds.height
    const dx = event.clientX - active.start.x
    const dy = event.clientY - active.start.y
    if (active.handle === 'draw') {
      if (Math.hypot(dx, dy) < 3) {
        setRect(active.rect)
        return
      }
      setRect(drawCrop(
        {x: Math.round((active.start.x - bounds.left) * scaleX), y: Math.round((active.start.y - bounds.top) * scaleY)},
        {x: Math.round((event.clientX - bounds.left) * scaleX), y: Math.round((event.clientY - bounds.top) * scaleY)},
        {width, height},
      ))
    } else {
      setRect(dragCrop(active.rect, active.handle, {x: Math.round(dx * scaleX), y: Math.round(dy * scaleY)}, {width, height}))
    }
  }

  function endDrag(event: PointerEvent<HTMLDialogElement>) {
    if (drag.current?.pointerId !== event.pointerId) return
    updateDrag(event)
    drag.current = null
  }

  function cancelDrag(event: PointerEvent<HTMLDialogElement>) {
    if (drag.current?.pointerId !== event.pointerId) return
    setRect(drag.current.rect)
    drag.current = null
  }

  return (
    <EditorDialog
      id="crop" className="crop-modal" title="Recortar imagen"
      description="Arrastra sobre la imagen para marcar el recorte. Usa las asas para ajustar el tamaño y arrastra desde dentro del marco para moverlo."
      onCancel={onCancel}
      onPointerMove={updateDrag}
      onPointerUp={endDrag}
      onPointerCancel={cancelDrag}
      onLostPointerCapture={cancelDrag}
      actions={<>
        <button className="btn crop-reset" onClick={() => setRect({x: 0, y: 0, width, height})}>Imagen completa</button>
        <button className="btn" onClick={onCancel}>Cancelar</button>
        <button className="btn export" disabled={!valid} onClick={() => onApply(rect)}>Aplicar recorte</button>
      </>}
    >
      <div className="crop-fields">
        {fields.map(([key, label, min]) =>
          <label className="field" key={key}>{label} (px)
            <input type="number" min={min} step="1" value={rect[key]} onChange={event => {
              const value = Number(event.currentTarget.value)
              setRect(current => ({...current, [key]: value}))
            }}/>
          </label>
        )}
      </div>
      {!valid && <p role="alert" className="error-text">Usa píxeles enteros y un rectángulo dentro de la imagen.</p>}
      <div className="crop-preview" style={{width: Math.max(1, Math.round(width * scale))}} aria-hidden="true"
        onPointerDown={startDrag}
      >
        <canvas ref={canvas} />
        {valid && <>
          <div className="crop-mask"><div style={selection} /></div>
          <div className={`crop-selection${fullImage ? ' crop-selection-full' : ''}`} style={selection} data-crop-handle="move">
            <div className="crop-handles">
              {handles.map(handle => <span key={handle} data-crop-handle={handle} />)}
            </div>
          </div>
        </>}
      </div>
    </EditorDialog>
  )
}
