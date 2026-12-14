import test from 'node:test';
import assert from 'node:assert/strict';
import {AuthSessionMissingError} from '@supabase/supabase-js';
import {checkoutIdentity} from './checkout-auth.js';

const user={id:'guest-id',is_anonymous:true};
const client=(user=null,error=null)=>({auth:{getUser:async()=>({data:{user},error})}});
const noSession=()=>client(null,new AuthSessionMissingError());
const mustNotSignIn=async()=>assert.fail('No debe crear una sesión nueva');

test('reutiliza una sesión de invitado válida',async()=>{
 assert.deepEqual(await checkoutIdentity(client(user),{allowGuest:true,signInGuest:mustNotSignIn}),{user,created:false});
});

test('recupera una sesión de invitado vencida con una sesión nueva',async()=>{
 const expired=client(null,{code:'session_expired'});
 const signInGuest=async()=>({data:{session:{access_token:'prueba',user}},error:null});
 assert.deepEqual(await checkoutIdentity(expired,{allowGuest:true,signInGuest}),{user,created:true});
});

test('bloquea el checkout si la verificación del invitado falla o no entrega sesión',async()=>{
 await assert.rejects(checkoutIdentity(noSession(),{allowGuest:true,signInGuest:async()=>({error:{code:'captcha_failed'}})}),/verificación de seguridad/);
 await assert.rejects(checkoutIdentity(noSession(),{allowGuest:true,signInGuest:async()=>({data:{session:null}})}),/verificar tu sesión/);
});

test('una sesión de cuenta vencida o un fallo de red conservan el modo de compra',async()=>{
 await assert.rejects(checkoutIdentity(noSession(),{signInGuest:mustNotSignIn}),/Tu sesión terminó/);
 await assert.rejects(checkoutIdentity(client(null,{name:'AuthRetryableFetchError'}),{allowGuest:true,signInGuest:mustNotSignIn}),/Revisa tu conexión/);
});
