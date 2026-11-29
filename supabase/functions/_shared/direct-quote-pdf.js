export const documentMoney = value => new Intl.NumberFormat('es-CL', {
  style: 'currency', currency: 'CLP', maximumFractionDigits: 0
}).format(value).replace(/−/g, '-');
export const documentDate = value => value ? value.split('-').reverse().join('/') : '—';

export function createQuotePdf(JsPdf, document, logo) {
  const pdf = new JsPdf({format: 'a4', unit: 'mm', compress: true});
  pdf.setProperties({title: `Cotización ${document.code} · Droska`, author: 'Droska'});
  const left = 17;
  const right = 193;
  const width = right - left;
  const ink = '#262920';
  const pink = '#F957A4';
  const lime = '#DFFF78';
  let y;
  const header = () => {
    pdf.setFillColor(pink).rect(0, 0, 210, 4, 'F');
    pdf.setTextColor(ink).setFont('helvetica', 'bold').setFontSize(11);
    if (logo) pdf.addImage(logo, 'PNG', left, 12, 45, 45 * 542 / 2366, 'brand', 'FAST');
    else pdf.text('Droska', left, 20);
    pdf.text(document.code, right, 20, {align: 'right'});
    pdf.setDrawColor(ink).setLineWidth(0.25).line(left, 26, right, 26);
    y = 35;
  };
  const ensure = space => {
    if (y + space > 276) {
      pdf.addPage();
      header();
    }
  };
  const write = (value, {size = 10, bold = false, lineHeight = 5, maxWidth = width} = {}) => {
    if (!value) return;
    const font = () => pdf.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(ink);
    font();
    for (const line of pdf.splitTextToSize(value, maxWidth)) {
      ensure(lineHeight);
      font().text(line, left, y);
      y += lineHeight;
    }
  };
  const block = (label, value) => {
    if (!value) return;
    ensure(12);
    write(label, {bold: true});
    write(value);
    y += 4;
  };
  header();
  write('Cotización', {size: 26, bold: true, lineHeight: 11});
  write(`Emisión ${documentDate(document.issueDate)}   |   Vigencia ${documentDate(document.dueDate)}`);
  y += 6;
  block('Emitida por', [document.seller.name, document.seller.rut, document.seller.address, document.seller.email, document.seller.phone].filter(Boolean).join('\n'));
  block('Cliente', [document.client.name, document.client.rut, document.client.email, document.client.phone].filter(Boolean).join('\n'));
  block('Descripción del trabajo', document.description);
  for (const line of document.lines) {
    ensure(17);
    pdf.setDrawColor(ink).setLineWidth(0.12).line(left, y - 3, right, y - 3);
    write(line.name, {bold: true});
    write(line.detail);
    write(`${line.quantity} × ${documentMoney(line.unitPrice)}`);
    pdf.text(documentMoney(line.total), right, y - 5, {align: 'right'});
    y += 4;
  }
  ensure(37);
  const amount = (name, value, final = false) => {
    if (final) pdf.setFillColor(lime).rect(left, y - 5, width, 8, 'F');
    pdf.setTextColor(ink).setFont('helvetica', final ? 'bold' : 'normal').setFontSize(final ? 13 : 10);
    pdf.text(name, left + 2, y);
    pdf.text(documentMoney(value), right - 2, y, {align: 'right'});
    y += 7;
  };
  amount('Subtotal', document.subtotal);
  if (document.discount) amount('Descuento', -document.discount);
  if (document.taxApplied) amount('IVA (19 %)', document.tax);
  amount('Total', document.total, true);
  y += 6;
  block('Condiciones de pago', document.terms.payment);
  block('Plazo de entrega', document.terms.delivery);
  block('Observaciones', document.terms.notes);
  if (document.images.length) {
    ensure(28);
    write('Imágenes de referencia', {bold: true, size: 13, lineHeight: 8});
  }
  for (const image of document.images) {
    const details = pdf.getImageProperties(image.src);
    const scale = Math.min(width / details.width, 103 / details.height);
    const w = details.width * scale;
    const h = details.height * scale;
    ensure(h + 17);
    pdf.addImage(image.src, 'JPEG', left, y, w, h);
    y += h + 6;
    write(image.caption);
    y += 4;
  }
  for (let page = 1; page <= pdf.getNumberOfPages(); page++) {
    pdf.setPage(page).setTextColor(ink).setFont('helvetica', 'normal').setFontSize(9);
    pdf.text(`Droska  ·  ${document.code}`, left, 286);
    pdf.text(`${page} / ${pdf.getNumberOfPages()}`, right, 286, {align: 'right'});
  }
  return pdf;
}
