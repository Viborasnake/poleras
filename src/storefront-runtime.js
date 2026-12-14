import {createClient} from '@supabase/supabase-js';
import {defaultStoreSettings} from './store-settings.js';
import {localSignOutOptions,storefrontAuthOptions} from './auth-client-options.js';

export {localSignOutOptions};

export const SUPABASE_URL=import.meta.env.VITE_SUPABASE_URL||'https://dgndcklmmnnxyqfmnckh.supabase.co';

function initializeStorefrontAuth(){
  // Supabase clears the callback fragment as soon as it verifies the session.
  const callback=new URLSearchParams(globalThis.location?.hash.slice(1));
  const type=callback.get('type');
  const accessToken=(type==='signup'||type==='recovery')?callback.get('access_token'):null;
  const supabase=createClient(SUPABASE_URL,import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||'sb_publishable_J2zSgCPaW1rENVCdEuYGNQ_62EhSxtS',{auth:storefrontAuthOptions});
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
