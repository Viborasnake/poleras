import assert from 'node:assert/strict';
import test from 'node:test';
import {accountGiftMarkup,filterAccountOrders} from './account-dashboard.js';

const orders=[
 {id:12,status:'in_production',order_items:[{name_snapshot:'Polera clásica'}]},
 {id:23,status:'delivered',order_items:[{name_snapshot:'Tote bag'}]},
 {id:34,status:'cancelled'},
 {id:45,status:'submitted',archived_at:'2026-12-01'},
];

test('account orders combine text and number search with current and historical filters',()=>{
 assert.deepEqual(filterAccountOrders(orders,'current','CLASICA'),[orders[0]]);
 assert.deepEqual(filterAccountOrders(orders,'history',' #23 '),[orders[1]]);
 assert.deepEqual(filterAccountOrders(orders,'history'),orders.slice(1));
 assert.deepEqual(filterAccountOrders(orders,'current','34'),[]);
});

test('only an available gift with a valid code offers copy and cart actions',()=>{
 const gift={name:'Gift card Droska',code:'REGALO-0123456789ABCDEF01234567',value:10990,shippingCredit:3990};
 const render=(status,code=gift.code)=>accountGiftMarkup({...gift,status,code},String,String);
 const available=render('available');
 assert.match(available,/Despacho prepagado 3990/);
 assert.match(available,/data-copy-gift/);
 assert.match(available,/data-use-gift/);
 assert.doesNotMatch(render('used'),/REGALO-|data-use-gift/);
 assert.doesNotMatch(render('unavailable'),/REGALO-|data-use-gift/);
 assert.doesNotMatch(render('available','invalid'),/data-copy-gift|data-use-gift/);
});
