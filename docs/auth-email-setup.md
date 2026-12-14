# Correos de autenticación

Droska usa Supabase Auth para registrar cuentas, confirmar correos y recuperar contraseñas. El envío predeterminado de Supabase sirve para pruebas, pero está limitado y no está pensado para producción. Para enviar a clientes reales se debe configurar un SMTP propio. [Documentación de Supabase](https://supabase.com/docs/guides/auth/auth-smtp).

## Proveedor recomendado

Usaremos Resend, igual que para los correos de estado de pedidos. Su plan gratuito es suficiente para el prototipo y permite usar un dominio verificado. Los límites y condiciones pueden cambiar; revisa el [plan actual de Resend](https://resend.com/pricing).

## Configuración única

1. En Resend, crea una API key y verifica un dominio de envío. Usa un remitente separado para autenticación, por ejemplo `no-reply@auth.tudominio.cl`.
2. En Supabase abre `Authentication → SMTP Settings` y activa el SMTP personalizado.
3. Completa estos valores:

   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: la API key de Resend
   - Sender email: el remitente del dominio verificado
   - Sender name: `Droska`

   Resend documenta estos valores en su [configuración SMTP](https://resend.com/changelog/smtp-service).
4. En `Authentication → URL Configuration`, confirma el Site URL de producción y agrega la URL local y la URL pública en Redirect URLs. La app ya envía `emailRedirectTo` usando `VITE_SITE_URL` cuando está configurada.
5. En `Authentication → Email Templates → Confirm signup`, pega el contenido de [`supabase/email-templates/confirm-signup.html`](../supabase/email-templates/confirm-signup.html).
6. Para usar el diseño Droska al restablecer contraseña, pega [`supabase/email-templates/reset-password.html`](../supabase/email-templates/reset-password.html) en **Reset password**.
7. Prueba un registro, confirma el correo y luego prueba `Reenviar enlace` y `Recuperar contraseña`. No uses tracking de enlaces en Resend para estos mensajes, porque puede modificar el enlace de confirmación.

La API key no debe ir en el frontend, en `.env` con prefijo `VITE_`, ni en el repositorio. Supabase la guarda en la configuración SMTP; los correos de pedidos siguen usando los secretos de Edge Functions documentados en el README.

## Acceso con Google y Apple

La tienda consulta qué proveedores están habilitados y muestra sus botones en producción cuando Supabase los publica como disponibles. El retorno de la tienda usa PKCE y vuelve a la cuenta o al checkout desde la misma pestaña.

- Usa la [política de privacidad de Droska](https://droska.frontbook.cl/privacidad/) y los [términos de servicio](https://droska.frontbook.cl/terminos/) en los campos correspondientes de la información de marca de Google Auth Platform.
- En [Supabase Auth → Providers](https://supabase.com/dashboard/project/dgndcklmmnnxyqfmnckh/auth/providers), habilita cada proveedor después de ingresar sus credenciales. El callback que Google y Apple llaman es `https://dgndcklmmnnxyqfmnckh.supabase.co/auth/v1/callback`. En la lista de redirecciones de Supabase, conserva `https://droska.frontbook.cl/?panel=account` y autoriza el equivalente del entorno local que uses para probar. [Redirecciones de Supabase](https://supabase.com/docs/guides/auth/redirect-urls)
- En Google Auth Platform, crea un cliente OAuth de tipo aplicación web, registra `https://droska.frontbook.cl` como origen y añade el callback de Supabase como URI autorizada. Guarda el Client ID y el Client Secret en el proveedor Google de Supabase. [Configuración de Google en Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
- En Apple Developer, habilita Sign in with Apple en el App ID, crea el Services ID web, registra el dominio y el callback del proyecto Supabase, y configura el Services ID y el client secret firmado en Supabase. Renueva ese client secret antes de su vencimiento, con un máximo de seis meses. Conserva la clave privada en el gestor de secretos del equipo. [Configuración de Apple en Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple)
