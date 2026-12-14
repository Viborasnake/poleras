export const storefrontOAuthProviders = Object.freeze({google:'Google', apple:'Apple'});
export const pendingStorefrontOAuthKey='droska-storefront-oauth-intent';
export const storefrontOAuthStorageKey='droska-storefront-oauth';
const attemptDuration=30*60*1000;

export function readStorefrontOAuthReturn(url, storage, now=Date.now()) {
  if(url.searchParams.get('panel')!=='account')return null;
  const fragment=new URLSearchParams(url.hash.slice(1));
  if(fragment.get('type')==='signup'||fragment.get('type')==='recovery')return null;
  let pending;
  try{pending=JSON.parse(storage?.getItem(pendingStorefrontOAuthKey)||'null')}catch{}
  const valid=Boolean(pending&&Object.hasOwn(storefrontOAuthProviders,pending.provider)&&
    now-pending.startedAt>=0&&now-pending.startedAt<attemptDuration);
  const code=url.searchParams.get('code');
  const error=url.searchParams.get('error')||fragment.get('error');
  if(!code&&!(valid&&error))return null;
  return {
    code:valid&&!error?code:null,
    intent:valid&&pending.intent==='checkout'?'checkout':'account',
    cancelled:error==='access_denied',
  };
}

export function clearStorefrontOAuthStorage(storage) {
  try{
    for(const key of [pendingStorefrontOAuthKey,storefrontOAuthStorageKey,`${storefrontOAuthStorageKey}-code-verifier`]){
      storage?.removeItem(key);
    }
  }catch{}
}

export function cleanStorefrontOAuthUrl(url) {
  for(const key of ['code','error','error_code','error_description','error_reason'])url.searchParams.delete(key);
  const fragment=new URLSearchParams(url.hash.slice(1));
  if(fragment.has('error')||fragment.has('error_code'))url.hash='';
  return url;
}

export async function enabledStorefrontOAuthProviders(supabaseUrl,apiKey){
  const response=await fetch(new URL('/auth/v1/settings',supabaseUrl),{
    headers:{apikey:apiKey},cache:'no-store',signal:AbortSignal.timeout(4000),
  });
  if(!response.ok)throw new Error('No pudimos consultar los accesos externos.');
  const {external}=await response.json();
  return Object.keys(storefrontOAuthProviders).filter(provider=>external?.[provider]===true);
}
