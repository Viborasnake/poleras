import {rasterizeBrushSegment, type CanvasPoint} from './brush-geometry.ts'
import {fullArtwork, validEdgeRepair, type EdgeRepairStroke} from './edge-decontamination.ts'

export type WhiteRetouchMode = 'restore-white' | 'erase-white'
export type WhiteRetouchStroke = EdgeRepairStroke & {mode: WhiteRetouchMode}

export const restoreWhite = 1
export const eraseWhite = -1

export function validWhiteRetouch(value: unknown): value is WhiteRetouchStroke[] {
  return validEdgeRepair(value) && value.every(stroke => 'mode' in stroke && (stroke.mode === 'restore-white' || stroke.mode === 'erase-white'))
}

export function whiteRetouchMask(source: Uint8ClampedArray, width: number, height: number, strokes: WhiteRetouchStroke[], artwork = fullArtwork) {
  const mask = new Int8Array(width * height)
  const bitmap = {width, height}
  const toCrop = ({x,y}: CanvasPoint) => ({x:(x-artwork.x)/artwork.width, y:(y-artwork.y)/artwork.height})
  for (const {from,to,radius,mode} of strokes) {
    rasterizeBrushSegment(toCrop(from),toCrop(to),2*radius*width/artwork.width,bitmap,bitmap,(x,y)=>{
      const pixel = y * width + x
      if (mode === 'erase-white') mask[pixel] = eraseWhite
      else if (source[pixel*4+3]) mask[pixel] = restoreWhite
    })
  }
  return mask
}
