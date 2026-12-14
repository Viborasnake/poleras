import {isAuthSessionMissingError} from '@supabase/supabase-js';
import {signInAnonymouslyWithCaptcha} from './auth-captcha.js';
import {authErrorMessage} from './auth-messages.js';

const endedSessionCodes=new Set(['session_not_found','session_expired','refresh_token_not_found','refresh_token_already_used','user_not_found','bad_jwt']);

function guestAuthMessage(error){
 if(error?.name==='CaptchaError')return error.message;
 if(error?.code==='captcha_failed')return 'La verificación de seguridad no se completó. Vuelve a intentar la compra como invitado.';
 if(error?.code==='anonymous_provider_disabled'||error?.code==='over_request_rate_limit')return authErrorMessage(error);
 if(/anonymous sign-ins are disabled|database error saving new user|error creating new user|rate limit/i.test(error?.message||''))return authErrorMessage(error);
 return 'No pudimos verificar tu sesión. Revisa tu conexión y vuelve a intentarlo.';
}

export async function checkoutIdentity(client,{allowGuest=false,signInGuest=signInAnonymouslyWithCaptcha}={}){
 const {data,error}=await client.auth.getUser();
 if(!error&&data?.user?.id)return {user:data.user,created:false};
 if(error&&!isAuthSessionMissingError(error)&&!endedSessionCodes.has(error.code))throw new Error(guestAuthMessage(error));
 if(!allowGuest)throw new Error('Tu sesión terminó. Vuelve al carro para iniciar sesión o continuar como invitado.');

 const guest=await signInGuest(client);
 const session=guest.data?.session;
 if(guest.error||!session?.access_token||!session.user?.id)throw new Error(guestAuthMessage(guest.error));
 return {user:session.user,created:true};
}
