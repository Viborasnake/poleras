import {test} from 'node:test'
import assert from 'node:assert/strict'
import {contentBounds, dragCrop, drawCrop} from './crop.ts'

test('drawing backward clamps the crop to the original image', () => {
  const image = {width: 120, height: 80}
  assert.deepEqual(drawCrop({x: 90, y: 100}, {x: -10, y: 25}, image), {x: 0, y: 25, width: 90, height: 55})
  assert.deepEqual(drawCrop({x: 120, y: 80}, {x: 120, y: 80}, image), {x: 119, y: 79, width: 1, height: 1})
})

test('moving keeps the crop size and resizing keeps the opposite edges anchored', () => {
  const image = {width: 120, height: 80}
  const crop = {x: 20, y: 10, width: 60, height: 40}
  assert.deepEqual(dragCrop(crop, 'move', {x: 100, y: -20}, image), {x: 60, y: 0, width: 60, height: 40})
  assert.deepEqual(dragCrop(crop, 'nw', {x: 100, y: -20}, image), {x: 79, y: 0, width: 1, height: 50})
  assert.deepEqual(dragCrop(crop, 'se', {x: 100, y: -20}, image), {x: 20, y: 10, width: 100, height: 20})
  assert.deepEqual(dragCrop(crop, 'e', {x: 3, y: 30}, image), {x: 20, y: 10, width: 63, height: 40})
})
test('trims transparent margins preserving faint pixels, internal holes and input',()=>{
 const data=new Uint8ClampedArray(7*6*4)
 data[(2*7+1)*4+3]=1;data[(4*7+5)*4+3]=255
 // RGB in fully transparent pixels must not expand bounds.
 data[0]=255
 const original=data.slice()
 assert.deepEqual(contentBounds(data,7,6),{x:1,y:2,width:5,height:3})
 assert.deepEqual(data,original)
 assert.equal(data[(3*7+3)*4+3],0)
})
test('empty, full and single pixel content are handled without zero-sized crops',()=>{
 assert.equal(contentBounds(new Uint8ClampedArray(16),2,2),null)
 assert.deepEqual(contentBounds(new Uint8ClampedArray(16).fill(255),2,2),{x:0,y:0,width:2,height:2})
 const data=new Uint8ClampedArray(16);data[15]=255
 assert.deepEqual(contentBounds(data,2,2),{x:1,y:1,width:1,height:1})
})
