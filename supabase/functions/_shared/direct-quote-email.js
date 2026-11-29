import {documentDate, documentMoney} from './direct-quote-pdf.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const paragraphs = value => escape(value).replace(/\r?\n/g, '<br>');
const details = (...values) => values.filter(Boolean).map(paragraphs).join('<br>');
const totalRows = quote => [
  ['Subtotal', quote.subtotal], ...(quote.discount ? [['Descuento', -quote.discount]] : []),
  ...(quote.taxApplied ? [['IVA (19 %)', quote.tax]] : []), ['Total', quote.total]
];

export function emailQuoteMarkup(quote, logo, url = '', {message = ''} = {}) {
  const terms = [['Condiciones de pago', quote.terms.payment], ['Plazo de entrega', quote.terms.delivery], ['Observaciones', quote.terms.notes]];
  const summary = message ? `<p style="margin:0;color:#56564f;line-height:1.6">${paragraphs(message)}</p>` :
    `<p>${paragraphs(quote.description)}</p>
      <p><strong>Cliente</strong><br>${details(quote.client.name, quote.client.rut, quote.client.email, quote.client.phone)}</p>
      <table width="100%" cellpadding="5" cellspacing="0" style="font:inherit;text-align:right"><thead><tr><th align="left">Producto o servicio</th><th>Cant.</th><th>Unitario</th><th>Importe</th></tr></thead><tbody>
      ${quote.lines.map(line => `<tr><td align="left" style="border-top:1px solid #e8e3da">${escape(line.name)}${line.detail ? `<br><small>${escape(line.detail)}</small>` : ''}</td><td>${line.quantity}</td><td>${documentMoney(line.unitPrice)}</td><td>${documentMoney(line.total)}</td></tr>`).join('')}
      ${totalRows(quote).map(([label,value]) => `<tr${label === 'Total' ? ' style="background:#dfff78;font-weight:bold"' : ''}><td colspan="3">${label}</td><td>${documentMoney(value)}</td></tr>`).join('')}</tbody></table>
      ${terms.filter(([,value]) => value).map(([label,value]) => `<p><strong>${label}</strong><br>${paragraphs(value)}</p>`).join('')}`;
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font:15px/1.5 Arial,Helvetica,sans-serif;background:#f7f4ef;color:#262920"><tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fffdfa;border:1px solid #dedad1;border-radius:18px;text-align:left;overflow:hidden">
    <tr><td style="padding:23px 26px 16px;border-bottom:1px solid #e8e3da"><img src="${escape(logo)}" alt="Droska" width="148" style="display:block;width:148px;max-width:100%;height:auto"></td></tr>
    <tr><td style="padding:23px 26px"><p style="margin:0;color:#b52d6b;font-size:11px;font-weight:bold;letter-spacing:2px">COTIZACIÓN ${escape(quote.code)}</p>
    <h1 style="margin:4px 0;font-size:30px">Tu cotización</h1>
    <p style="margin:0 0 14px;color:#56564f">Emisión ${documentDate(quote.issueDate)} · Vigente hasta ${documentDate(quote.dueDate)}</p>
    ${summary}
    ${url ? `<p style="margin:21px 0 0"><a href="${escape(url)}" style="display:inline-block;padding:13px 18px;border-radius:999px;background:#262920;color:#fff;text-decoration:none;font-weight:bold">Ver cotización online →</a></p>` : ''}
    </td></tr><tr><td style="padding:16px 26px;background:#f4f1eb;color:#56564f;font-size:13px">${[`<strong>${escape(quote.seller.name)}</strong>`, details(quote.seller.rut, quote.seller.address, quote.seller.email, quote.seller.phone)].filter(Boolean).join('<br>')}</td></tr>
    </table></td></tr></table>`;
}
