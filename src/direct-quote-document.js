export {emailQuoteMarkup} from '../supabase/functions/_shared/direct-quote-email.js';
import {escapeHtml as escape} from './admin-ui.js';
import {quoteDate, quoteImagePattern, quoteMoney, quotePhone} from './direct-quotes.js';
import {createQuotePdf} from '../supabase/functions/_shared/direct-quote-pdf.js';

const safe = value => escape(value ?? '');
const paragraphs = value => safe(value).replace(/\r?\n/g, '<br>');
const logoPath = '/droska-print-logo.png';
const details = (...values) => values.filter(Boolean).map(paragraphs).join('<br>');
const party = (name, ...values) => [`<strong>${safe(name)}</strong>`, details(...values)].filter(Boolean).join('<br>');
const totals = quote => [
  ['Subtotal', quote.subtotal],
  ...(quote.discount ? [['Descuento', -quote.discount]] : []),
  ...(quote.taxApplied ? [['IVA (19 %)', quote.tax]] : []),
  ['Total', quote.total]
];
const terms = quote => [
  ['Condiciones de pago', quote.terms.payment], ['Plazo de entrega', quote.terms.delivery], ['Observaciones', quote.terms.notes]
].filter(([, value]) => value);

export function quoteDocumentMarkup(quote, logo = logoPath) {
  return `<article class="quote-document">
    <header class="quote-document-header"><img src="${safe(logo)}" alt="Droska" width="2366" height="542"><span>${safe(quote.code)}</span></header>
    <h1>Cotización</h1>
    <dl class="quote-document-dates"><div><dt>Emisión</dt><dd>${quoteDate(quote.issueDate)}</dd></div><div><dt>Vigente hasta</dt><dd>${quoteDate(quote.dueDate)}</dd></div></dl>
    <div class="quote-document-parties">
      <section><h2>Emitida por</h2><p>${party(quote.seller.name, quote.seller.rut, quote.seller.address, quote.seller.email, quote.seller.phone)}</p></section>
      <section><h2>Cliente</h2><p>${party(quote.client.name, quote.client.rut, quote.client.email, quote.client.phone)}</p></section>
    </div>
    <section><h2>Descripción del trabajo</h2><p>${paragraphs(quote.description)}</p></section>
    <table class="quote-document-lines"><thead><tr><th scope="col">Producto o servicio</th><th scope="col">Cant.</th><th scope="col">Unitario</th><th scope="col">Importe</th></tr></thead>
      <tbody>${quote.lines.map(line => `<tr><th scope="row">${safe(line.name)}${line.detail ? `<small>${safe(line.detail)}</small>` : ''}</th><td>${line.quantity}</td><td>${quoteMoney(line.unitPrice)}</td><td>${quoteMoney(line.total)}</td></tr>`).join('')}</tbody></table>
    <dl class="quote-document-totals">${totals(quote).map(([label, amount]) => `<div><dt>${label}</dt><dd>${quoteMoney(amount)}</dd></div>`).join('')}</dl>
    ${terms(quote).map(([label, value]) => `<section><h2>${label}</h2><p>${paragraphs(value)}</p></section>`).join('')}
    ${quote.images.length ? `<section><h2>Imágenes de referencia</h2><div class="quote-document-images">${quote.images.filter(image => quoteImagePattern.test(image.src)).map(image => `<figure><img src="${image.src}" alt="${safe(image.caption || 'Referencia del trabajo cotizado')}">${image.caption ? `<figcaption>${safe(image.caption)}</figcaption>` : ''}</figure>`).join('')}</div></section>` : ''}
  </article>`;
}

const standaloneStyle = `
  *{box-sizing:border-box}body{background:#faf9f5;color:#262920;font:16px/1.55 Arial,sans-serif;margin:0;padding:20px}
  .quote-document{border-top:6px solid #f957a4;background:#fff;max-width:850px;margin:auto;padding:clamp(16px,4vw,45px);overflow-wrap:anywhere}
  .quote-document-header,.quote-document-totals div{display:flex;justify-content:space-between;align-items:center;gap:12px}
  .quote-document-header img{width:min(45%,185px);height:auto}.quote-document-header span{font-weight:bold}
  h1{font-size:clamp(32px,6vw,52px);margin:23px 0 5px}h2{font-size:17px;margin:0 0 5px}p{margin:0}section{margin:22px 0}
  .quote-document-dates,.quote-document-parties,.quote-document-images{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .quote-document-parties section{margin:0;background:#faf8f0;padding:14px}.quote-document-dates{margin:0 0 22px}
  dt{font-weight:bold}dd{margin:0}table{border-collapse:collapse;width:100%}th,td{padding:8px 4px;text-align:right;border-bottom:1px solid #deddd5}
  th:first-child{text-align:left}th small{display:block;font-weight:normal}thead th:not(:first-child),td{white-space:nowrap}
  .quote-document-totals{width:min(100%,310px);margin:14px 0 22px auto}.quote-document-totals div{padding:4px 8px}.quote-document-totals div:last-child{background:#dfff78;font-size:1.2em;font-weight:bold}
  figure{margin:0;break-inside:avoid}figure img{display:block;width:100%;max-height:400px;object-fit:contain}
  @media(max-width:420px){body{padding:0}table{font-size:clamp(11px,3.4vw,14px)}.quote-document-parties{grid-template-columns:1fr}.quote-document-totals{width:100%}}
  @page{size:A4;margin:14mm}@media print{body{background:white;padding:0}.quote-document{padding:0;max-width:none}tr,figure,.quote-document-totals{break-inside:avoid}h2{break-after:avoid}}
`;

export function standaloneQuote(quote, logo) {
  return `<!doctype html><html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>${safe(quote.code)} · Droska</title><style>${standaloneStyle}</style></head><body>${quoteDocumentMarkup(quote, logo)}</body></html>`;
}

export function quoteAsText(quote, url = '') {
  return [
    `Droska · Cotización ${quote.code}`,
    `Emisión ${quoteDate(quote.issueDate)} · Vigente hasta ${quoteDate(quote.dueDate)}`,
    `Cliente: ${[quote.client.name, quote.client.rut, quote.client.email, quote.client.phone].filter(Boolean).join(' · ')}`,
    quote.description,
    quote.lines.map(line => `${line.name}${line.detail ? ` (${line.detail})` : ''} · ${line.quantity} × ${quoteMoney(line.unitPrice)} = ${quoteMoney(line.total)}`).join('\n'),
    totals(quote).map(([label, amount]) => `${label} ${quoteMoney(amount)}`).join('\n'),
    ...terms(quote).map(([label, value]) => `${label}\n${value}`),
    [quote.seller.name, quote.seller.rut, quote.seller.address, quote.seller.email, quote.seller.phone].filter(Boolean).join(' · '),
    url
  ].filter(Boolean).join('\n\n');
}

export function whatsappQuoteLink(quote, url) {
  const message = [
    `Hola, ${quote.client.name}. Te envío la cotización ${quote.code} de Droska.`,
    quote.description, `Total ${quoteMoney(quote.total)} · Vigente hasta el ${quoteDate(quote.dueDate)}.`, url
  ].join('\n\n');
  return `https://wa.me/${quotePhone(quote.client.phone)}?text=${encodeURIComponent(message)}`;
}

let logo;
const logoBlob = () => logo ??= fetch(logoPath).then(response => {
  if (!response.ok) throw new Error('No pudimos cargar el logo de Droska.');
  return response.blob();
}).catch(error => {
  logo = null;
  throw error;
});
const dataUrl = blob => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});
const quoteFilename = quote => `${quote.code}-Droska`;

export function saveQuoteFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), {href: url, download: filename});
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadQuoteHtml(quote) {
  const html = standaloneQuote(quote, await dataUrl(await logoBlob()));
  saveQuoteFile(new Blob([html], {type: 'text/html;charset=utf-8'}), `${quoteFilename(quote)}.html`);
}

export async function quotePdfFile(quote) {
  const [{jsPDF}, blob] = await Promise.all([import('jspdf'), logoBlob()]);
  const pdf = createQuotePdf(jsPDF, quote, new Uint8Array(await blob.arrayBuffer()));
  return new File([pdf.output('blob')], `${quoteFilename(quote)}.pdf`, {type: 'application/pdf'});
}

export function printQuote(quote) {
  const frame = document.createElement('iframe');
  frame.title = 'Cotización para impresión';
  Object.assign(frame.style, {position: 'fixed', width: '1px', height: '1px', opacity: '0', pointerEvents: 'none'});
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.onload = () => {
    frame.contentWindow.addEventListener('afterprint', () => frame.remove(), {once: true});
    frame.contentWindow.print();
  };
  frame.srcdoc = standaloneQuote(quote, new URL(logoPath, location.origin).href);
  document.body.append(frame);
}
