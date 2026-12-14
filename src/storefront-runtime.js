import {createClient} from '@supabase/supabase-js';
import {defaultStoreSettings} from './store-settings.js';
import {localSignOutOptions,storefrontAuthOptions} from './auth-client-options.js';
import {clearStorefrontOAuthStorage,enabledStorefrontOAuthProviders,pendingStorefrontOAuthKey,readStorefrontOAuthReturn,storefrontOAuthStorageKey} from './storefront-oauth.js';

export {localSignOutOptions};

export const SUPABASE_URL=import.meta.env.VITE_SUPABASE_URL||'https://dgndcklmmnnxyqfmnckh.supabase.co';
const publishableKey=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||'sb_publishable_J2zSgCPaW1rENVCdEuYGNQ_62EhSxtS';

function oauthStorage(){try{return globalThis.sessionStorage}catch{return undefined}}

function createStorefrontOAuthClient(storage){
  return createClient(SUPABASE_URL,publishableKey,{auth:{
    flowType:'pkce',storage,storageKey:storefrontOAuthStorageKey,
    persistSession:true,autoRefreshToken:false,detectSessionInUrl:false,
  }});
}

export function loadStorefrontOAuthProviders(){return enabledStorefrontOAuthProviders(SUPABASE_URL,publishableKey)}

export async function startStorefrontOAuth(provider,redirectTo,intent){
  const storage=oauthStorage();
  if(!storage)throw new Error('No pudimos preparar el inicio de sesión en este navegador.');
  clearStorefrontOAuthStorage(storage);
  try{
    storage.setItem(pendingStorefrontOAuthKey,JSON.stringify({provider,intent,startedAt:Date.now()}));
    const client=createStorefrontOAuthClient(storage);
    const {data,error}=await client.auth.signInWithOAuth({provider,options:{redirectTo,skipBrowserRedirect:true}});
    if(error||!data.url)throw new Error('No pudimos abrir el acceso externo. Intenta nuevamente.');
    window.location.assign(data.url);
  }catch(error){
    clearStorefrontOAuthStorage(storage);
    throw error;
  }
}

async function finishStorefrontOAuth(supabase,storage,code){
  try{
    if(!storage||!code)return null;
    const client=createStorefrontOAuthClient(storage);
    const {data,error}=await client.auth.exchangeCodeForSession(code);
    if(error||!data.session?.user||data.session.user.is_anonymous)return null;
    const installed=await supabase.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
    return installed.error?null:installed.data.user;
  }catch{return null}
  finally{clearStorefrontOAuthStorage(storage)}
}

function initializeStorefrontAuth(){
  // Supabase clears the callback fragment as soon as it verifies the session.
  const callback=new URLSearchParams(globalThis.location?.hash.slice(1));
  const type=callback.get('type');
  const accessToken=(type==='signup'||type==='recovery')?callback.get('access_token'):null;
  const storage=oauthStorage();
  const oauth=globalThis.location?readStorefrontOAuthReturn(new URL(globalThis.location.href),storage):null;
  const supabase=createClient(SUPABASE_URL,publishableKey,{auth:storefrontAuthOptions});
  if(oauth){
    const result=finishStorefrontOAuth(supabase,storage,oauth.code);
    return {supabase,accountAuthCallback:{type:'oauth',result,intent:oauth.intent,cancelled:oauth.cancelled}};
  }
  const result=accessToken?supabase.auth.getSession().then(({data,error})=>{
    const session=data.session;
    const user=session?.user;
    if(error||session?.access_token!==accessToken||!user||user.is_anonymous)return null;
    return type==='signup'&&!user.email_confirmed_at?null:user;
  }).catch(()=>null):null;
  return {supabase,accountAuthCallback:result?{type,result}:null};
}

export const {supabase,accountAuthCallback}=initializeStorefrontAuth();
export let initialStoreSettings={...defaultStoreSettings};
export let useDropWall=false;

export function initializeStorefront(settings,layout){
  initialStoreSettings=settings;
  useDropWall=layout==='drop-wall';
}
