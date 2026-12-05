export type CropRect = {x:number;y:number;width:number;height:number}
export type CropHandle = 'nw'|'n'|'ne'|'w'|'move'|'e'|'sw'|'s'|'se'
type Point = Pick<CropRect, 'x'|'y'>
type Size = Pick<CropRect, 'width'|'height'>

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function drawCrop(start: Point, end: Point, image: Size): CropRect {
  const x = clamp(Math.min(start.x, end.x), 0, image.width - 1)
  const y = clamp(Math.min(start.y, end.y), 0, image.height - 1)
  const right = clamp(Math.max(start.x, end.x), x + 1, image.width)
  const bottom = clamp(Math.max(start.y, end.y), y + 1, image.height)
  return {x, y, width: right - x, height: bottom - y}
}

export function dragCrop(rect: CropRect, handle: CropHandle, delta: Point, image: Size): CropRect {
  if (handle === 'move') {
    return {...rect, x: clamp(rect.x + delta.x, 0, image.width - rect.width), y: clamp(rect.y + delta.y, 0, image.height - rect.height)}
  }

  const right = rect.x + rect.width
  const bottom = rect.y + rect.height
  const x = handle.includes('w') ? clamp(rect.x + delta.x, 0, right - 1) : rect.x
  const y = handle.includes('n') ? clamp(rect.y + delta.y, 0, bottom - 1) : rect.y
  const nextRight = handle.includes('e') ? clamp(right + delta.x, x + 1, image.width) : right
  const nextBottom = handle.includes('s') ? clamp(bottom + delta.y, y + 1, image.height) : bottom
  return {x, y, width: nextRight - x, height: nextBottom - y}
}

// Every nonzero alpha counts as content, including faint edge pixels.
export function contentBounds(data:Uint8ClampedArray,width:number,height:number):CropRect|null {
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||data.length!==width*height*4) throw new Error('Dimensiones de imagen inválidas.')
  let left=width,top=height,right=-1,bottom=-1
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    if(data[(y*width+x)*4+3]===0)continue
    left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y)
  }
  return right<left?null:{x:left,y:top,width:right-left+1,height:bottom-top+1}
}

export function imageContentBounds(image:HTMLImageElement,area:CropRect):CropRect|null {
  const canvas=document.createElement('canvas')
  canvas.width=area.width;canvas.height=area.height
  try {
    const ctx=canvas.getContext('2d',{willReadFrequently:true})!
    ctx.imageSmoothingEnabled=false
    // Integer translation only. No resampling or new edge alpha.
    ctx.drawImage(image,-area.x,-area.y)
    const bounds=contentBounds(ctx.getImageData(0,0,area.width,area.height).data,area.width,area.height)
    return bounds?{...bounds,x:bounds.x+area.x,y:bounds.y+area.y}:null
  } finally {canvas.width=canvas.height=1}
}
