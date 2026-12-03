import test from 'node:test'
import assert from 'node:assert/strict'
import {applyColorCorrection,flattenSelectedColor,removeSmallParticles, removeTinyDots, restoreProtectedPixels, shrinkAlphaMask, smoothRgba} from './refine.ts'

test('removes only alpha islands smaller than the configured area', () => {
  const data = new Uint8ClampedArray(5 * 3 * 4)
  const ink = (x:number,y:number) => { const i=(y*5+x)*4; data[i]=255;data[i+1]=255;data[i+2]=255;data[i+3]=255 }
  ink(0,0); ink(1,0); ink(4,2)
  removeSmallParticles(data,5,3,2)
  assert.equal(data[3],255)
  assert.equal(data[(2*5+4)*4+3],0)
})

test('removes tiny dots but keeps a larger opaque dot', () => {
  const data = new Uint8ClampedArray(4 * 4 * 4)
  for (const p of [0, 1, 4, 5]) { data[p*4]=255; data[p*4+1]=255; data[p*4+2]=255; data[p*4+3]=255 }
  data[15]=255
  removeTinyDots(data,4,4,2)
  assert.equal(data[3],255)
  assert.equal(data[15],0)
})

test('zero-radius smoothing returns the original buffer', () => {
  const data = new Uint8ClampedArray([1,2,3,255])
  assert.equal(smoothRgba(data,1,1,0),data)
})

test('smoothing matches the clamped box at 1 and 2 px and caps older 5 px values', () => {
  const width=3,height=7
  const data=new Uint8ClampedArray(width*height*4).map((_,i)=>(i*83+19)%256)
  for (const radius of [1,2]) {
    const expected=data.map((_,i)=>{
      const x=Math.floor(i/4)%width,y=Math.floor(i/4/width),channel=i%4
      let sum=0
      for(let dy=-radius;dy<=radius;dy++) for(let dx=-radius;dx<=radius;dx++) {
        const sx=Math.max(0,Math.min(width-1,x+dx)),sy=Math.max(0,Math.min(height-1,y+dy))
        sum+=data[(sy*width+sx)*4+channel]
      }
      return Math.round(sum/(radius*2+1)**2)
    })
    assert.deepEqual(smoothRgba(data,width,height,radius),expected)
  }
  assert.deepEqual(smoothRgba(data,width,height,5),smoothRgba(data,width,height,2))
})

test('flattens only colors inside the selected tolerance and preserves alpha', () => {
  const data = new Uint8ClampedArray([250,250,250,90, 210,190,180,140])
  const out = flattenSelectedColor(data, '#ffffff', 12)
  assert.deepEqual(Array.from(out), [255,255,255,90, 210,190,180,140])
})

test('color correction brush changes only its mask and preserves alpha', () => {
  const data = new Uint8ClampedArray([10,20,30,80, 40,50,60,120])
  const out = applyColorCorrection(data, new Uint8Array([1,0]), '#ffffff', 100)
  assert.deepEqual(Array.from(out), [255,255,255,80, 40,50,60,120])
})

test('protected edges keep binary alpha when solid DTF alpha is enabled', () => {
  const colors = new Uint8ClampedArray([236,30,128,96, 236,30,128,255, 0,0,0,0])
  const source = new Uint8ClampedArray(colors)
  const mask = new Uint8Array([1,1,1])
  const solid = new Uint8ClampedArray(colors.length)
  restoreProtectedPixels(solid, colors, source, mask, true, true)
  assert.deepEqual([solid[3],solid[7],solid[11]], [255,255,0])
  const soft = new Uint8ClampedArray(colors.length)
  restoreProtectedPixels(soft, colors, source, mask, false, true)
  assert.deepEqual([soft[3],soft[7],soft[11]], [96,255,0])
})

test('shrinks the outside contour and the edge of interior holes', () => {
  const width = 9, height = 9
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 1; y < 8; y++) for (let x = 1; x < 8; x++) {
    if (x === 4 && y === 4) continue
    const i = (y * width + x) * 4
    data[i] = 255; data[i + 3] = 255
  }
  assert.equal(shrinkAlphaMask(data, width, height, 1), 32)
  assert.equal(data[(1 * width + 1) * 4 + 3], 0)
  assert.equal(data[(2 * width + 2) * 4 + 3], 255)
  assert.equal(data[(3 * width + 4) * 4 + 3], 0)
})
