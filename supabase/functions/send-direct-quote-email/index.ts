import {createClient} from 'npm:@supabase/supabase-js@2.98.0'
import {emailQuoteMarkup} from '../_shared/direct-quote-email.js'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (payload: unknown, status = 200) => Response.json(payload, {
  status, headers: {...cors, 'Cache-Control': 'no-store'},
})
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors})
  if (request.method !== 'POST') return json({error: 'Método no permitido.'}, 405)
  const auth = request.headers.get('Authorization')
  if (!auth?.startsWith('Bearer ')) return json({error: 'Debes iniciar sesión.'}, 401)

  const client = createClient(
    Deno.env.get('SUPABASE_URL')!,
    (Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY'))!,
    {global: {headers: {Authorization: auth}}, auth: {persistSession: false, autoRefreshToken: false}},
  )
  const {data: user, error: authError} = await client.auth.getUser(auth.slice(7))
  if (authError || !user.user) return json({error: 'La sesión no es válida.'}, 401)
  const {data: isAdmin} = await client.rpc('is_admin')
  if (!isAdmin) return json({error: 'Se requieren permisos de administración.'}, 403)

  const apiKey = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('RESEND_FROM_EMAIL')
  if (!apiKey || !from) return json({error: 'El correo transaccional no está configurado. Abre tu aplicación de correo para enviar el enlace.'}, 503)
  const input = await request.json().catch(() => ({}))
  const subject = typeof input?.subject === 'string' ? input.subject.trim() : ''
  const message = typeof input?.message === 'string' ? input.message.trim() : ''
  if (!uuid.test(input?.revisionId) || !uuid.test(input?.requestId) ||
      !subject || subject.length > 180 || /[\r\n]/.test(subject) || !message || message.length > 4000) {
    return json({error: 'Revisa la versión, el asunto y el mensaje.'}, 422)
  }

  const {data: revision, error: readError} = await client.from('direct_quote_revisions')
    .select('quote_id,token,document,due_date').eq('id', input.revisionId).is('revoked_at', null).maybeSingle()
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone: 'America/Santiago'}).format(new Date())
  if (readError || !revision || revision.due_date < today) return json({error: 'El enlace ya no está disponible.'}, 409)
  const recipient = revision.document.client.email
  if (!recipient) return json({error: 'No hay un correo de destino. Elige un destinatario en tu aplicación de correo.'}, 422)
  const siteUrl = Deno.env.get('SITE_URL') || 'https://droska.frontbook.cl'
  const url = new URL(`/cotizacion.html#${revision.token}`, siteUrl).href
  const logo = new URL('/droska-print-logo.png', siteUrl).href

  const text = `${message}\n\nVer cotización online\n${url}`
  const html = `<!doctype html><html lang="es-CL"><meta charset="utf-8"><body style="margin:0">${emailQuoteMarkup(revision.document, logo, url, {message})}</body></html>`
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `direct-quote/${input.revisionId}/${input.requestId}`,
      },
      body: JSON.stringify({from, to: [recipient], subject, text, html}),
    })
    if (!response.ok) return json({error: 'El servidor de correo no pudo enviar el enlace. Reintenta o usa tu aplicación de correo.'}, 502)
  } catch {
    return json({error: 'El servidor de correo no respondió. Reintenta o usa tu aplicación de correo.'}, 502)
  }
  const {error} = await client.rpc('manage_direct_quote', {
    p_action: 'email', p_id: revision.quote_id, p_value: input.revisionId,
    p_document: {requestId: input.requestId},
  })
  return json({sent: true, historyRecorded: !error})
})
