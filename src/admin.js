/**
 * Admin drawer for content, social links and exports.
 *
 * It is only reachable after the PIN gate in app.js unlocks the session, so the
 * storefront never exposes editing controls to normal visitors. Every change is
 * written to localStorage through the store, so the storefront re-renders
 * immediately. The export tab downloads a replacement `siteData.json` /
 * `siteData.js` for permanent publishing.
 */

import {
  getState, update, resetToDefault, getMeta, buildJsonExport, buildJsExport,
  buildProductsJsonExport, buildProductsJsExport,
} from './store.js';
import {
  $, esc, money, slugify, downloadFile, fileToImageDataURL,
} from './lib.js';
import { icon, productArt, renderProductArt } from './art.js';

const drawer = $('#admin-drawer');
const overlay = $('#admin-overlay');
const inner = $('#admin-inner');

const TABS = [
  { id: 'products', label: 'Бараа' },
  { id: 'content', label: 'Контент' },
  { id: 'social', label: 'Сошиал' },
  { id: 'data', label: 'Экспорт' },
];

const BADGE_OPTIONS = [
  { id: '', label: 'Байхгүй' },
  { id: 'NEW', label: 'NEW' },
  { id: '-20%', label: '−20%' },
  { id: 'ДУУССАН', label: 'ДУУССАН' },
];

let tab = 'products';
let editingId = null;
let open = false;
let hooks = {};
let lastFocused = null;

/* ══════════════════════════════════════════════════════════════════════════
   Helpers
   ══════════════════════════════════════════════════════════════════════════ */

function notify(message) {
  const root = $('#toast-root');
  if (!root) return;
  const element = document.createElement('div');
  element.className =
    'toast rounded-full border border-line bg-surface px-5 py-3 text-xs font-medium text-white shadow-2xl';
  element.textContent = message;
  root.replaceChildren(element);
  window.requestAnimationFrame(() => element.classList.add('is-visible'));
  window.setTimeout(() => {
    element.classList.remove('is-visible');
    window.setTimeout(() => element.remove(), 260);
  }, 3200);
}

function categoryLabel(id) {
  return getState().catalog.categories.find((category) => category.id === id)?.label || id;
}

function statusText(product) {
  if (product.inStock === false || product.badge === 'ДУУССАН') return 'ДУУССАН';
  return product.badge || '—';
}

function productTitle(product) {
  return String(product.title ?? product.name ?? '').trim();
}

function thumb(product) {
  const art = renderProductArt(product.art, 'admin');
  if (product.image && String(product.image).trim()) {
    return `
      <img src="${esc(product.image)}" alt="" class="product-photo h-full w-full object-contain" data-admin-img>
      <div class="hidden h-full w-full">${art}</div>`;
  }
  return art;
}

function productPreview(product) {
  return `
    <div class="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-pedestal p-3">
      ${thumb(product)}
    </div>`;
}

function field(label, id, options = {}) {
  const {
    type = 'text', value = '', placeholder = '', hint = '', attrs = '',
    rows = 3, min, max, step,
  } = options;

  const safeValue = esc(value);
  const numeric = ['number'].includes(type)
    ? `min="${min ?? 0}"${max != null ? ` max="${max}"` : ''}${step != null ? ` step="${step}"` : ''}`
    : '';

  if (type === 'textarea') {
    return `
      <div>
        <label class="field-label" for="${id}">${esc(label)}</label>
        <textarea id="${id}" class="field" rows="${rows}" placeholder="${esc(placeholder)}" ${attrs}>${esc(value)}</textarea>
        ${hint ? `<p class="mt-1 text-[11px] leading-relaxed text-muted">${esc(hint)}</p>` : ''}
      </div>`;
  }

  return `
    <div>
      <label class="field-label" for="${id}">${esc(label)}</label>
      <input id="${id}" class="field" type="${type}" value="${safeValue}" placeholder="${esc(placeholder)}" ${numeric} ${attrs} />
      ${hint ? `<p class="mt-1 text-[11px] leading-relaxed text-muted">${esc(hint)}</p>` : ''}
    </div>`;
}

function selectField(label, id, options, current) {
  return `
    <div>
      <label class="field-label" for="${id}">${esc(label)}</label>
      <select id="${id}" class="field">
        ${options.map((option) => `
          <option value="${esc(option.value ?? option.id)}" ${String(option.value ?? option.id) === String(current) ? 'selected' : ''}>
            ${esc(option.label)}
          </option>`).join('')}
      </select>
    </div>`;
}

/* ══════════════════════════════════════════════════════════════════════════
   Shell
   ══════════════════════════════════════════════════════════════════════════ */

function renderShell() {
  const site = getState();

  inner.innerHTML = `
    <header class="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
      <div>
        <p class="caption-3 text-muted">AUREVO · LOCAL</p>
        <h2 id="admin-title" class="title-1 mt-1 uppercase tracking-[0.06em]">АДМИН ПАНЕЛЬ</h2>
      </div>
      <button id="admin-close" type="button" class="icon-btn h-9 w-9" aria-label="Админ хаах">
        ${icon('close', 'h-4 w-4')}
      </button>
    </header>

    <div class="flex gap-5 border-b border-line px-6" role="tablist" aria-label="Админ хэсгүүд">
      ${TABS.map((item) => `
        <button type="button" role="tab" class="admin-tab" data-tab="${item.id}"
          aria-selected="${tab === item.id}" aria-controls="admin-body" id="tab-${item.id}">
          ${item.label}
        </button>`).join('')}
    </div>

    <div id="admin-body" class="scroll-slim min-h-0 flex-1 overflow-y-auto px-6 py-6" role="tabpanel" aria-labelledby="tab-${tab}"></div>

    <footer class="border-t border-line px-6 py-3">
      <p class="text-[10px] leading-relaxed text-muted">${esc(site.admin.note)}</p>
    </footer>`;

  renderBody();
}

function renderBody() {
  const body = $('#admin-body');
  if (!body) return;

  if (tab === 'products') {
    body.innerHTML = editingId ? productFormHTML() : productsListHTML();
  } else if (tab === 'content') {
    body.innerHTML = contentHTML();
  } else if (tab === 'social') {
    body.innerHTML = socialHTML();
  } else {
    body.innerHTML = dataHTML();
  }

  body.scrollTop = 0;
}

function setTab(next) {
  tab = next;
  editingId = null;
  renderShell();
}

/* ══════════════════════════════════════════════════════════════════════════
   Products tab
   ══════════════════════════════════════════════════════════════════════════ */

function productsListHTML() {
  const products = getState().catalog.products;

  return `
    <div class="flex items-center justify-between gap-3">
      <p class="caption-3 text-muted">${products.length} БҮТЭЭГДЭХҮҮН</p>
      <button type="button" id="product-new" class="btn-secondary min-h-9 px-4 py-2">
        ${icon('plus', 'h-4 w-4')}
        <span class="ml-2">НЭМЭХ</span>
      </button>
    </div>

    <ul class="mt-5 space-y-2">
      ${products.map((product) => `
        <li class="admin-row">
          <div class="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-pedestal p-1">${thumb(product)}</div>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium">${esc(productTitle(product))}</p>
            <p class="truncate text-[11px] text-muted">${esc(categoryLabel(product.category))} · ${money(product.price)}</p>
          </div>
          <span class="shrink-0 rounded-full border border-line px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-muted">${statusText(product)}</span>
          <button type="button" class="tiny-btn shrink-0" data-edit="${esc(product.id)}" aria-label="${esc(productTitle(product))} засах">${icon('edit', 'h-3.5 w-3.5')}</button>
          <button type="button" class="tiny-btn shrink-0" data-delete="${esc(product.id)}" aria-label="${esc(productTitle(product))} устгах">${icon('trash', 'h-3.5 w-3.5')}</button>
        </li>`).join('')}
    </ul>

    <p class="mt-6 text-[11px] leading-relaxed text-muted">
      Барааг засахын тулд харандаа товч дарна. Устгасан бараа сагснаас автоматаар хасагдана.
    </p>`;
}

function productFormHTML() {
  const site = getState();
  const exists = editingId ? site.catalog.products.find((item) => item.id === editingId) : null;

  const draft = exists || {
    id: '',
    title: '',
    category: site.catalog.categories.find((category) => category.id !== 'all')?.id || 'watch',
    subtitle: '',
    price: 0,
    badge: '',
    inStock: true,
    image: '',
    art: 'watch',
  };

  const artOptions = Object.keys(productArt).map((key) => ({ id: key, label: key }));

  return `
    <form id="product-form" class="space-y-4" novalidate>
      <div class="flex items-center justify-between gap-3">
        <p class="caption-3 text-muted">${exists ? 'БАРАА ЗАСАХ' : 'ШИНЭ БАРАА'}</p>
        <button type="button" id="product-cancel" class="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted transition-colors hover:text-white">БУЦАХ</button>
      </div>

      <div class="flex gap-4">
        <div class="w-28 shrink-0">
          <div id="p-preview" class="overflow-hidden rounded-xl bg-pedestal p-2">${productPreview(draft)}</div>
        </div>
        <div class="min-w-0 flex-1 space-y-3">
          ${field('Нэр', 'p-title', { value: draft.title, placeholder: 'Matte Black Arabic Dial Watch' })}
          ${selectField('Категори', 'p-category',
            site.catalog.categories.filter((category) => category.id !== 'all')
              .map((category) => ({ id: category.id, label: category.label })),
            draft.category)}
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        ${field('Үнэ (₮)', 'p-price', { type: 'number', value: draft.price, min: 0, step: 1000 })}
        ${selectField('Badge', 'p-badge', BADGE_OPTIONS.map((option) => ({ id: option.id, label: option.label })), draft.badge)}
      </div>

      ${field('Тайлбар', 'p-subtitle', { value: draft.subtitle, placeholder: 'Матт хар ган оосор · 7–14 хоногийн захиалга' })}

      <label class="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-black/30 px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
        <input id="p-instock" type="checkbox" class="h-4 w-4 accent-white" ${draft.inStock !== false ? 'checked' : ''} />
        БЭЛЭН БАЙГАА (IN STOCK)
      </label>

      <div class="grid grid-cols-2 gap-3">
        ${selectField('SVG загвар', 'p-art', artOptions, draft.art)}
        <div class="flex items-end">
          <p class="text-[10px] leading-relaxed text-muted">Badge нь картан дээр харагдана. "ДУУССАН" сонговол сагслаж болохгүй.</p>
        </div>
      </div>

      <div class="rounded-xl border border-line bg-black/30 p-4">
        <p class="field-label">Зураг</p>
        <div class="mt-2 grid gap-2">
          <input id="p-image" class="field mt-0" type="url" value="${esc(draft.image)}" placeholder="https://... эсвэл /matte-black-watch.png" />
          <label class="btn-secondary min-h-9 cursor-pointer px-4 py-2 text-center">
            <input id="p-image-file" type="file" accept="image/*" class="sr-only" />
            ФАЙЛ ОРУУЛАХ
          </label>
          <p class="text-[10px] leading-relaxed text-muted">Файл автоматаар багасч, localStorage-д хадгалагдана. Хоосон бол SVG загвар харагдана.</p>
        </div>
      </div>

      <p id="product-error" class="field-error hidden" role="alert"></p>

      <div class="flex gap-2">
        <button type="submit" class="btn-primary flex-1">${exists ? 'ХАДГАЛАХ' : 'НЭМЭХ'}</button>
        <button type="button" id="product-cancel-2" class="btn-secondary">БОЛИХ</button>
      </div>
    </form>`;
}

function readProductForm() {
  const title = String($('#p-title')?.value || '').trim();
  const price = Math.round(Number($('#p-price')?.value) || 0);
  const badge = String($('#p-badge')?.value || '').trim();

  return {
    title,
    price,
    badge,
    inStock: Boolean($('#p-instock')?.checked),
    category: $('#p-category')?.value || 'watch',
    subtitle: String($('#p-subtitle')?.value || '').trim(),
    image: String($('#p-image')?.value || '').trim(),
    art: $('#p-art')?.value || 'watch',
  };
}

function saveProduct() {
  const error = $('#product-error');
  const data = readProductForm();

  if (data.title.length < 2) {
    if (error) { error.textContent = 'Бүтээгдэхүүний нэрээ бичнэ үү.'; error.classList.remove('hidden'); }
    $('#p-title')?.focus();
    return;
  }
  if (!Number.isFinite(data.price) || data.price <= 0) {
    if (error) { error.textContent = 'Үнээ 0-ээс их тоогоор бичнэ үү.'; error.classList.remove('hidden'); }
    $('#p-price')?.focus();
    return;
  }

  const saved = update((state) => {
    const products = state.catalog.products;

    if (editingId) {
      const index = products.findIndex((product) => product.id === editingId);
      if (index !== -1) products[index] = { ...products[index], ...data };
      return;
    }

    let id = slugify(data.title);
    if (products.some((product) => product.id === id)) {
      id = `${id}-${Date.now().toString(36).slice(-4)}`;
    }
    products.push({ id, ...data });
  });

  editingId = null;
  renderBody();
  notify(saved ? 'Хадгалагдлаа' : 'Хадгалсан боловч localStorage дүүрсэн байна');
}

function deleteProduct(id) {
  const product = getState().catalog.products.find((item) => item.id === id);
  if (!product) return;
  if (!window.confirm(`"${productTitle(product)}"-г устгах уу?`)) return;

  const saved = update((state) => {
    state.catalog.products = state.catalog.products.filter((item) => item.id !== id);
  });

  renderBody();
  notify(saved ? 'Устгагдлаа' : 'Устгасан боловч localStorage хадгалж чадсангүй');
}

/* ══════════════════════════════════════════════════════════════════════════
   Content tab
   ══════════════════════════════════════════════════════════════════════════ */

function contentHTML() {
  const { hero, promo, catalog, footer, brand, steps } = getState();

  return `
    <form id="content-form" class="space-y-5" novalidate>
      <fieldset class="space-y-4">
        <legend class="caption-3 mb-1 text-muted">HERO</legend>

        ${field('Дээд мөр', 'c-eyebrow', { value: hero.eyebrow })}
        ${field('Урьдчилсан захиалгын badge', 'c-preorder-badge', { value: hero.preorderBadge, hint: 'Hero дээр цагаан pill байдлаар харагдана.' })}
        ${field('Гарчиг', 'c-headline', { value: hero.headline, type: 'textarea', rows: 2, hint: 'Том үсгээр бичихэд хамгийн сайн харагдана.' })}
        ${field('Тайлбар', 'c-description', { value: hero.description, type: 'textarea', rows: 3 })}

        <div class="rounded-xl border border-line bg-black/30 p-4">
          <p class="field-label">Hero зураг</p>
          <div class="mt-2 grid gap-2">
            <input id="c-hero-image" class="field mt-0" type="url" value="${esc(hero.image)}" placeholder="/matte-black-watch-hero.png" />
            <label class="btn-secondary min-h-9 cursor-pointer px-4 py-2 text-center">
              <input id="c-hero-file" type="file" accept="image/*" class="sr-only" />
              ФАЙЛ ОРУУЛАХ
            </label>
          </div>
        </div>
      </fieldset>

      <fieldset class="space-y-4 border-t border-line pt-5">
        <legend class="caption-3 mb-1 text-muted">ПРОМО МӨР</legend>
        ${field('Промо текст', 'c-promo-text', { value: promo.text, type: 'textarea', rows: 2 })}
        ${field('Промо тэмдэглэл', 'c-promo-note', { value: promo.note })}
      </fieldset>

      <fieldset class="space-y-4 border-t border-line pt-5">
        <legend class="caption-3 mb-1 text-muted">КАТАЛОГ</legend>
        ${field('Каталогийн гарчиг', 'c-catalog-title', { value: catalog.title })}
        ${field('Каталогийн тайлбар', 'c-catalog-subtitle', { value: catalog.subtitle, type: 'textarea', rows: 2 })}
      </fieldset>

      <fieldset class="space-y-4 border-t border-line pt-5">
        <legend class="caption-3 mb-1 text-muted">ЗАХИАЛАХ АЛХАМ</legend>
        ${field('Урьдчилсан захиалгын тэмдэглэл', 'c-preorder-note', { value: steps.preorderNote, type: 'textarea', rows: 2, hint: '"Хэрхэн захиалах вэ?" хэсэгт харагдана.' })}
      </fieldset>

      <fieldset class="space-y-4 border-t border-line pt-5">
        <legend class="caption-3 mb-1 text-muted">ФУТЕР</legend>
        ${field('Брэндийн уриа', 'c-brand-tagline', { value: brand.tagline })}
        ${field('Футер уриа', 'c-footer-tagline', { value: footer.tagline })}
        ${field('Зохиогчийн эрх', 'c-copyright', { value: footer.copyright })}
      </fieldset>

      <button type="submit" class="btn-primary w-full">ХАДГАЛАХ</button>
      <p class="text-[10px] leading-relaxed text-muted">Хадгалсны дараа нүүр хуудас шууд шинэчлэгдэнэ.</p>
    </form>`;
}

function saveContent() {
  const value = (id) => String($(`#${id}`)?.value || '').trim();

  const saved = update((state) => {
    state.hero.eyebrow = value('c-eyebrow');
    state.hero.preorderBadge = value('c-preorder-badge');
    state.hero.headline = value('c-headline');
    state.hero.description = value('c-description');
    state.hero.image = value('c-hero-image');
    state.promo.text = value('c-promo-text');
    state.promo.note = value('c-promo-note');
    state.catalog.title = value('c-catalog-title');
    state.catalog.subtitle = value('c-catalog-subtitle');
    state.steps.preorderNote = value('c-preorder-note');
    state.brand.tagline = value('c-brand-tagline');
    state.footer.tagline = value('c-footer-tagline');
    state.footer.copyright = value('c-copyright');
  });

  renderBody();
  notify(saved ? 'Контент хадгалагдлаа' : 'Хадгалсан боловч localStorage дүүрсэн байна');
}

/* ══════════════════════════════════════════════════════════════════════════
   Social tab
   ══════════════════════════════════════════════════════════════════════════ */

function socialHTML() {
  const { socials, contact } = getState();

  return `
    <form id="social-form" class="space-y-5" novalidate>
      <fieldset class="space-y-4">
        <legend class="caption-3 mb-1 text-muted">СОШИАЛ ХОЛБООС</legend>
        ${socials.map((social, index) => `
          <div class="rounded-xl border border-line bg-black/30 p-4">
            <p class="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
              ${icon(social.id, 'h-4 w-4')}
              ${esc(social.label)}
            </p>
            <div class="space-y-3">
              ${field('Нэр', `soc-${index}-label`, { value: social.label })}
              ${field('Хаяг (URL)', `soc-${index}-url`, { value: social.url, type: 'url', placeholder: 'https://' })}
            </div>
          </div>`).join('')}
      </fieldset>

      <fieldset class="space-y-4 border-t border-line pt-5">
        <legend class="caption-3 mb-1 text-muted">ХОЛБОО БАРИХ</legend>
        ${field('Утас', 'c-phone', { value: contact.phone, type: 'tel' })}
        ${field('Имэйл', 'c-email', { value: contact.email, type: 'email' })}
      </fieldset>

      <button type="submit" class="btn-primary w-full">ХАДГАЛАХ</button>
      <p class="text-[10px] leading-relaxed text-muted">Messenger болон Instagram товч эдгээр холбоосыг ашиглана.</p>
    </form>`;
}

function saveSocial() {
  const site = getState();

  const saved = update((state) => {
    state.socials = site.socials.map((social, index) => ({
      ...social,
      label: String($(`#soc-${index}-label`)?.value || social.label).trim(),
      url: String($(`#soc-${index}-url`)?.value || social.url).trim(),
    }));
    state.contact.phone = String($('#c-phone')?.value || '').trim();
    state.contact.email = String($('#c-email')?.value || '').trim();
  });

  renderBody();
  notify(saved ? 'Холбоос хадгалагдлаа' : 'Хадгалсан боловч localStorage дүүрсэн байна');
}

/* ══════════════════════════════════════════════════════════════════════════
   Export tab
   ══════════════════════════════════════════════════════════════════════════ */

function dataHTML() {
  const meta = getMeta();
  const savedAt = meta.savedAt
    ? new Date(meta.savedAt).toLocaleString('mn-MN')
    : 'Одоогоор хадгалаагүй';

  return `
    <div class="space-y-5">
      <div class="rounded-xl border border-line bg-black/30 p-4">
        <p class="caption-3 text-muted">ХАДГАЛАЛТЫН ТӨЛӨВ</p>
        <dl class="mt-3 space-y-2 text-xs">
          <div class="flex items-center justify-between gap-4">
            <dt class="text-muted">Хадгалсан</dt>
            <dd>${meta.hasStored ? 'Тийм' : 'Үгүй'}</dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-muted">Сүүлд</dt>
            <dd class="text-right">${esc(savedAt)}</dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-muted">Хэмжээ</dt>
            <dd class="tabular-nums">${esc(meta.bytesLabel)}</dd>
          </div>
        </dl>
      </div>

      <div class="space-y-2">
        <button type="button" id="export-products-js" class="btn-primary w-full">products.js ТАТАХ</button>
        <button type="button" id="export-products-json" class="btn-secondary w-full">products.json ТАТАХ</button>
        <button type="button" id="export-js" class="btn-secondary w-full">siteData.js ТАТАХ</button>
        <button type="button" id="export-json" class="btn-secondary w-full">siteData.json ТАТАХ</button>
        <button type="button" id="copy-json" class="btn-secondary w-full">JSON ХУУЛАХ</button>
      </div>

      <div class="rounded-xl border border-line bg-black/30 p-4">
        <p class="caption-3 text-muted">ХЭРХЭН БАЙНГА ХАДГАЛАХ ВЭ?</p>
        <ol class="mt-3 space-y-2 text-[11px] leading-relaxed text-muted">
          <li>1. Зөвхөн барааны өөрчлөлт: "products.js ТАТАХ" дарж <code class="rounded bg-white/5 px-1 py-0.5 text-white">src/products.js</code> файлыг солино.</li>
          <li>2. Бүх контент: "siteData.js ТАТАХ" дарж <code class="rounded bg-white/5 px-1 py-0.5 text-white">src/siteData.js</code> файлыг солино.</li>
          <li>3. <code class="rounded bg-white/5 px-1 py-0.5 text-white">npm run build</code> хийж дахин нийтэлнэ.</li>
        </ol>
      </div>

      <div class="border-t border-line pt-5">
        <button type="button" id="reset-all" class="btn-danger w-full">АНХНЫ БАЙДАЛ РУУ БУЦААХ</button>
        <p class="mt-2 text-[10px] leading-relaxed text-muted">localStorage дахь бүх өөрчлөлтийг устгаж, siteData.js-ийн анхны утгыг сэргээнэ.</p>
      </div>
    </div>`;
}

async function copyJson() {
  const text = buildJsonExport();
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      notify('JSON хуулагдлаа');
      return;
    }
  } catch {
    /* fall through */
  }
  notify('Хуулахад алдаа гарлаа. Татаж авна уу.');
}

function resetAll() {
  if (!window.confirm('Бүх өөрчлөлтийг устгаад анхны байдал руу буцаах уу?')) return;
  resetToDefault();
  editingId = null;
  renderShell();
  notify('Анхны байдал сэргээгдлээ');
}

/* ══════════════════════════════════════════════════════════════════════════
   Open / close
   ══════════════════════════════════════════════════════════════════════════ */

function openAdmin() {
  if (open || !drawer) return;
  open = true;
  lastFocused = document.activeElement;
  editingId = null;
  tab = 'products';

  hooks.beforeOpen?.();
  renderShell();

  drawer.removeAttribute('inert');
  drawer.classList.remove('translate-x-full');
  drawer.classList.add('translate-x-0');
  drawer.setAttribute('aria-hidden', 'false');
  overlay.classList.remove('pointer-events-none', 'opacity-0');
  overlay.classList.add('opacity-100');
  hooks.onOpenChange?.(true);

  window.setTimeout(() => $('#admin-close')?.focus(), 90);
}

function closeAdmin() {
  if (!open || !drawer) return;
  open = false;
  drawer.classList.add('translate-x-full');
  drawer.classList.remove('translate-x-0');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.setAttribute('inert', '');
  overlay.classList.add('pointer-events-none', 'opacity-0');
  overlay.classList.remove('opacity-100');
  hooks.onOpenChange?.(false);

  if (lastFocused instanceof HTMLElement && lastFocused.isConnected) lastFocused.focus();
}

/* ══════════════════════════════════════════════════════════════════════════
   Image uploads
   ══════════════════════════════════════════════════════════════════════════ */

async function handleImageUpload(fileInput, urlInput, previewId) {
  const file = fileInput?.files?.[0];
  if (!file) return;

  try {
    const dataUrl = await fileToImageDataURL(file);
    if (urlInput) urlInput.value = dataUrl;
    if (previewId) {
      const preview = $(`#${previewId}`);
      if (preview) preview.innerHTML = productPreview({ image: dataUrl, art: 'watch' });
    }
    notify('Зураг бэлэн боллоо. Хадгалахаа мартуузай.');
  } catch (error) {
    notify(error.message || 'Зураг уншиж чадсангүй');
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   Events
   ══════════════════════════════════════════════════════════════════════════ */

function bindEvents() {
  overlay.addEventListener('click', closeAdmin);

  inner.addEventListener('click', (event) => {
    const target = event.target;

    if (target.closest('#admin-close')) {
      closeAdmin();
      return;
    }

    const tabButton = target.closest('[data-tab]');
    if (tabButton) {
      setTab(tabButton.dataset.tab);
      return;
    }

    if (target.closest('#product-new')) {
      editingId = null;
      tab = 'products';
      $('#admin-body').innerHTML = productFormHTML();
      $('#admin-body').scrollTop = 0;
      $('#p-title')?.focus();
      return;
    }

    const editButton = target.closest('[data-edit]');
    if (editButton) {
      editingId = editButton.dataset.edit;
      tab = 'products';
      $('#admin-body').innerHTML = productFormHTML();
      $('#admin-body').scrollTop = 0;
      return;
    }

    const deleteButton = target.closest('[data-delete]');
    if (deleteButton) {
      deleteProduct(deleteButton.dataset.delete);
      return;
    }

    if (target.closest('#product-cancel') || target.closest('#product-cancel-2')) {
      editingId = null;
      renderBody();
      return;
    }

    if (target.closest('#export-products-json')) {
      downloadFile('products.json', buildProductsJsonExport());
      notify('products.json татагдлаа');
      return;
    }

    if (target.closest('#export-products-js')) {
      downloadFile('products.js', buildProductsJsExport(), 'text/javascript');
      notify('products.js татагдлаа');
      return;
    }

    if (target.closest('#export-json')) {
      downloadFile('siteData.json', buildJsonExport());
      notify('siteData.json татагдлаа');
      return;
    }

    if (target.closest('#export-js')) {
      downloadFile('siteData.js', buildJsExport(), 'text/javascript');
      notify('siteData.js татагдлаа');
      return;
    }

    if (target.closest('#copy-json')) {
      copyJson();
      return;
    }

    if (target.closest('#reset-all')) {
      resetAll();
    }
  });

  inner.addEventListener('submit', (event) => {
    event.preventDefault();
    if (event.target.id === 'product-form') saveProduct();
    if (event.target.id === 'content-form') saveContent();
    if (event.target.id === 'social-form') saveSocial();
  });

  inner.addEventListener('change', (event) => {
    if (event.target.id === 'p-image-file') {
      handleImageUpload(event.target, $('#p-image'), 'p-preview');
    }
    if (event.target.id === 'c-hero-file') {
      handleImageUpload(event.target, $('#c-hero-image'));
    }
  });

  inner.addEventListener('input', (event) => {
    if (event.target.id === 'p-image') {
      const preview = $('#p-preview');
      const draft = readProductForm();
      if (preview) preview.innerHTML = productPreview({ ...draft, image: event.target.value.trim() });
    }
  });

  // Show the built-in SVG if an admin thumbnail URL fails to load.
  inner.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement)) return;
    image.classList.add('hidden');
    const fallback = image.nextElementSibling;
    if (fallback) fallback.classList.remove('hidden');
  }, true);

  drawer.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = Array.from(drawer.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((element) => element.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) closeAdmin();
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   Boot
   ══════════════════════════════════════════════════════════════════════════ */

export function initAdmin(options = {}) {
  hooks = options;
  bindEvents();

  // The `?admin` deep link is handled by app.js *after* the PIN gate so that
  // visitors can never reach editing controls without unlocking first.

  return { open: openAdmin, close: closeAdmin, get isOpen() { return open; } };
}
