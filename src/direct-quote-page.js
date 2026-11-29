import './design-system.css';
import './accessibility.css';
import './direct-quote.css';
import {supabase} from './storefront-runtime.js';
import {quoteTokenPattern} from './direct-quotes.js';
import {quoteDocumentMarkup} from './direct-quote-document.js';

const root = document.querySelector('#direct-quote');
const token = location.hash.slice(1);
const request = async () => {
  const {data, error} = await supabase.rpc('view_direct_quote', {p_token: token});
  if (error) throw error;
  return data;
};

function message(title, copy, retry = false) {
  root.innerHTML = `<section class="quote-public-message"><img src="/droska-print-logo.png" width="2366" height="542" alt="Droska">
    <h1 tabindex="-1">${title}</h1><p>${copy}</p>${retry ?
      '<button class="ds-secondary-button" type="button">Reintentar</button>' :
      '<a href="/" class="ds-secondary-button">Ir a la tienda</a>'}</section>`;
  root.querySelector('h1').focus();
  if (retry) root.querySelector('button').onclick = load;
}

function render(quote) {
  document.title = `${quote.code} · Droska`;
  root.innerHTML = `<div class="quote-paper">${quoteDocumentMarkup(quote)}</div>`;
}

const showUnavailable = () => message('Cotización no disponible', 'El enlace es inválido o fue revocado. Contacta a Droska si necesitas una nueva cotización.');
const showExpiry = () => message('Esta cotización venció', 'Contacta a Droska para solicitar una propuesta actualizada.');

async function load() {
  if (!quoteTokenPattern.test(token)) return showUnavailable();
  try {
    const quote = await request();
    if (quote?.expired) showExpiry();
    else if (quote?.document) render(quote.document);
    else showUnavailable();
  } catch {
    message('No pudimos cargar la cotización', 'Intenta nuevamente en unos momentos.', true);
  }
}

window.addEventListener('hashchange', () => location.reload());
load();
