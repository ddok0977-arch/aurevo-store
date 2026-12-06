import { getState, subscribe, update, buildProductsJsonExport } from './store.js';
import { renderProductArt, heroArt, icon } from './art.js';
import {
  $, $$, esc, money, messengerOrderLink, instagramOrderLink, downloadFile,
  slugify, fileToImageDataURL,
} from './lib.js';
import { initAdmin } from './admin.js';
import { ADMIN_PIN, ADMIN_SESSION_KEY } from './config.js';

let site = getState();
let activeFilter = 'all';

const ui = { cart: false, admin: false, menu: false, adminUnlocked: false };
const cart = new Map();
const orderDraft = { name: '', phone: '', address: '', note: '' };

const cartDrawer = $('#cart-drawer');
const cartOverlay = $('#cart-overlay');
const cartOpenBtn = $('#cart-open');
const cartCountEl = $('#cart-count');

let revealObserver = null;
let lastFocused = null;
let heroVisualMounted = false;
let watch3d = null;
let watch3dLoading = null;
let pendingAdminPanel = false;
let postEditingId = null;

/* ══════════════════════════════════════════════════════════════════════════
   Small render helpers
   ══════════════════════════════════════════════════════════════════════════ */

function monogram(className = 'h-9 w-9') {
  return `
    <svg viewBox="0 0 48 48" class="${className}" aria-hidden="true" focusable="false">
      <rect x="8.5" y="8.5" width="31" height="31" rx="7" transform="rotate(45 24 24)" fill="none" stroke="#2E2E2E" stroke-width="1.1" />
      <rect x="13.5" y="13.5" width="21" height="21" rx="4.5" transform="rotate(45 24 24)" fill="none" stroke="#1C1C1C" stroke-width="0.8" />
      <text x="24" y="28.2" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="800" letter-spacing="0.6" fill="#FFFFFF">${esc(site.brand.monogram)}</text>
    </svg>`;
}

function brandLockup(compact = false) {
  return `
    <span class="flex items-center gap-3">
      ${monogram(compact ? 'h-8 w-8' : 'h-9 w-9')}
      <span class="hidden h-4 w-px bg-line sm:block"></span>
      <span class="flex items-baseline gap-2">
        <span class="text-sm font-extrabold uppercase tracking-[0.28em]">${esc(site.brand.wordmark)}</span>
        <span class="hidden text-[9px] font-semibold uppercase tracking-[0.24em] text-muted sm:inline">${esc(site.brand.suffix)}</span>
      </span>
    </span>`;
}

function categoryLabel(id) {
  return site.catalog.categories.find((category) => category.id === id)?.label || id;
}

const productTitle = (product) => String(product.title ?? product.name ?? '').trim();
const productSubtitle = (product) => String(product.subtitle ?? product.spec ?? '').trim();
const productBadge = (product) => String(product.badge ?? '').trim();

function discountPercent(product) {
  const match = productBadge(product).match(/(\d{1,2})\s*%/);
  return match ? Math.min(90, Math.max(0, Number(match[1]))) : 0;
}

function isSoldOut(product) {
  return product.inStock === false || /ДУУССАН|SOLD\s*OUT/i.test(productBadge(product));
}

function oldPrice(product) {
  const percent = discountPercent(product);
  if (percent <= 0 || percent >= 100) return null;
  return Math.round(Number(product.price) / (1 - percent / 100));
}

function badgeHTML(product) {
  if (isSoldOut(product)) return '<span class="badge badge-soldout">ДУУССАН</span>';

  const percent = discountPercent(product);
  if (percent > 0) return `<span class="badge badge-discount">−${esc(percent)}%</span>`;

  const badge = productBadge(product);
  if (!badge) return '';
  const className = badge.toUpperCase() === 'NEW' ? 'badge-new' : 'badge-discount';
  return `<span class="badge ${className}">${esc(badge)}</span>`;
}

function mediaHTML(product, alt = '') {
  const art = renderProductArt(product.art, 'app');
  if (product.image && String(product.image).trim()) {
    return `
      <img src="${esc(product.image)}" alt="${esc(alt || productTitle(product))}" loading="lazy" decoding="async" class="product-photo h-full w-full object-contain" draggable="false" data-fallback />
      <div class="hidden h-full w-full">${art}</div>`;
  }
  return art;
}

function heroMedia() {
  const hero = site.hero;
  if (hero.image && String(hero.image).trim()) {
    return `
      <img id="watch-fallback" src="${esc(hero.image)}" alt="${esc(hero.imageAlt)}" class="hero-photo h-full w-full object-contain" draggable="false" data-fallback />`;
  }
  return `<div id="watch-fallback" class="hero-photo h-full w-full">${heroArt}</div>`;
}

/**
 * Load the Rodin GLB viewer on demand to keep the storefront bundle small.
 * The hero photo stays visible if WebGL or the model is unavailable.
 */
function mountWatch3D() {
  const holder = $('#watch-3d');
  const fallback = $('#watch-fallback');
  const loading = $('#watch-loading');
  if (!holder || watch3dLoading) return;

  watch3dLoading = import('./watch3d.js')
    .then(({ initWatch3D }) => initWatch3D(holder))
    .then((api) => {
      watch3d = api;
      if (import.meta.env.DEV) window.__aurevoWatch = watch3d;
      loading?.classList.add('hidden');
      fallback?.classList.add('hidden');
      return watch3d;
    })
    .catch((error) => {
      console.warn('[aurevo] 3D watch unavailable, using photo fallback', error);
      loading?.classList.add('hidden');
      holder.remove();
      return null;
    });
}

function socialPill(social) {
  return `
    <a href="${esc(social.url)}" target="_blank" rel="noopener noreferrer" class="social-pill" aria-label="${esc(social.label)}">
      ${icon(social.id, 'h-4 w-4')}
      ${esc(social.label)}
    </a>`;
}

/* ══════════════════════════════════════════════════════════════════════════
   Page sections
   ══════════════════════════════════════════════════════════════════════════ */

function renderHeader() {
  $('#brand').innerHTML = brandLockup();
  $('#nav-desktop').innerHTML = site.nav
    .map((item) => `<a href="${esc(item.href)}" class="nav-link">${esc(item.label)}</a>`)
    .join('');
}

function renderHero() {
  const hero = site.hero;

  if (!heroVisualMounted) {
    $('#hero-visual').innerHTML = `
      <div class="tech-grid absolute inset-0"></div>
      <div class="hero-spotlight absolute inset-0"></div>
      <div class="hero-vignette absolute inset-0"></div>

      <span class="absolute left-4 top-4 z-10 text-[9px] font-semibold uppercase tracking-[0.26em] text-muted sm:left-6 sm:top-6">AUREVO / STUDIO</span>
      <span class="absolute right-4 top-4 z-10 text-[9px] font-semibold uppercase tracking-[0.26em] text-muted sm:right-6 sm:top-6">01</span>

      <figure class="relative z-10 flex w-full max-w-[520px] flex-col">
        <div class="hero-media hero-media-3d relative mx-auto aspect-square w-full">
          ${heroMedia()}
          <div id="watch-3d" class="watch-3d" role="img" aria-label="${esc(hero.imageAlt)} — чирж эргүүлэх боломжтой 3D загвар"></div>
          <div id="watch-loading" class="watch-loading" role="status" aria-live="polite">
            <span>3D загвар ачаалж байна</span>
            <span class="watch-loading-track" aria-hidden="true"><span></span></span>
          </div>
          <span class="watch-hint">3D · ХУЛГАНААР ЧИРЖ ЭРГҮҮЛНЭ ҮҮ</span>
        </div>
        <figcaption class="mt-3 flex items-center justify-between gap-3 border-t border-line/70 pt-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-muted sm:mt-5 sm:gap-4 sm:pt-4 sm:tracking-[0.24em]">
          <span>${esc(hero.captionLeft)}</span>
          <span>${esc(hero.captionRight)}</span>
        </figcaption>
      </figure>`;

    heroVisualMounted = true;
    mountWatch3D();
  } else {
    const fallback = $('#watch-fallback');
    if (fallback && fallback.tagName === 'IMG' && hero.image) {
      fallback.src = hero.image;
      fallback.alt = hero.imageAlt || '';
    }
  }

  $('#hero-content').innerHTML = `
    <p class="caption-3 text-muted">${esc(hero.eyebrow)}</p>
    ${hero.preorderBadge ? `
      <p class="preorder-pill mt-4 sm:mt-5">
        ${icon('clock', 'h-4 w-4 shrink-0')}
        <span>${esc(hero.preorderBadge)}</span>
      </p>` : ''}
    <h1 class="heading-1 mt-4 max-w-[620px] text-balance sm:mt-6">${esc(hero.headline)}</h1>
    <p class="body-3 mt-4 max-w-[520px] text-pretty text-muted sm:mt-6">${esc(hero.description)}</p>

    <div class="mt-6 flex flex-wrap gap-3 sm:mt-9">
      <a href="${esc(hero.primaryCta.href)}" class="btn-primary">${esc(hero.primaryCta.label)}</a>
      <a href="${esc(hero.secondaryCta.href)}" class="btn-secondary">${esc(hero.secondaryCta.label)}</a>
    </div>

    <ul class="mt-7 flex flex-wrap gap-x-6 gap-y-3 sm:mt-10" aria-label="Хүргэлтийн нөхцөл">
      ${hero.highlights.map((item) => `
        <li class="flex items-center gap-2 caption-2 text-muted">
          ${icon(item.icon, 'h-4 w-4 shrink-0')}
          ${esc(item.text)}
        </li>`).join('')}
    </ul>`;
}

function renderMarquee() {
  const group = site.marquee
    .map((item) => `
      <span class="text-xs font-extrabold uppercase tracking-[0.26em] text-black">${esc(item)}</span>
      <span class="text-[9px] leading-none text-black">◆</span>`)
    .join('');

  $('#marquee').innerHTML = `
    <div class="marquee-track flex w-max">
      <div class="marquee-group flex shrink-0 items-center gap-8 pr-8">${group}</div>
      <div class="marquee-group flex shrink-0 items-center gap-8 pr-8">${group}</div>
    </div>`;
}

/**
 * Only categories that actually have a product get a filter pill. New
 * categories added from the post dialog appear automatically.
 */
function activeCategories() {
  const present = new Set(site.catalog.products.map((product) => product.category));
  const categories = site.catalog.categories.filter(
    (category) => category.id === 'all' || present.has(category.id),
  );

  for (const product of site.catalog.products) {
    if (!categories.some((category) => category.id === product.category)) {
      categories.push({ id: product.category, label: String(product.category).toUpperCase() });
    }
  }

  return categories;
}

function renderCatalogHead() {
  const catalog = site.catalog;
  const categories = activeCategories();
  const valid = categories.some((category) => category.id === activeFilter);
  if (!valid) activeFilter = 'all';

  $('#catalog-head').innerHTML = `
    <div class="flex flex-col gap-5 sm:gap-7 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p class="caption-3 text-muted">${esc(catalog.eyebrow)}</p>
        <h2 class="heading-2 mt-3">${esc(catalog.title)}</h2>
        <p class="caption-2 mt-3 max-w-[440px] text-muted">${esc(catalog.subtitle)}</p>
      </div>
      <div class="flex flex-wrap gap-2" role="group" aria-label="Категори шүүх">
        ${categories.map((category) => `
          <button type="button" class="filter-tab" data-filter="${esc(category.id)}" aria-pressed="${activeFilter === category.id}">
            ${esc(category.label)}
          </button>`).join('')}
      </div>
    </div>`;
}

function productCard(product) {
  const price = Number(product.price) || 0;
  const before = oldPrice(product);
  const soldOut = isSoldOut(product);
  const title = productTitle(product);

  const adminActions = ui.adminUnlocked ? `
    <div class="mt-4 flex items-center gap-2 border-t border-line pt-3">
      <button type="button" class="tiny-btn w-auto gap-1.5 px-3 text-[9px] font-semibold uppercase tracking-[0.14em]" data-admin-edit="${esc(product.id)}">
        ${icon('edit', 'h-3.5 w-3.5')}
        ЗАСАХ
      </button>
      <button type="button" class="tiny-btn w-auto gap-1.5 border-danger/40 px-3 text-[9px] font-semibold uppercase tracking-[0.14em] text-danger hover:border-danger hover:text-danger" data-admin-delete="${esc(product.id)}">
        ${icon('trash', 'h-3.5 w-3.5')}
        УСТГАХ
      </button>
    </div>` : '';

  return `
    <article class="product-card group" data-product data-id="${esc(product.id)}" data-reveal>
      <div class="relative m-2 overflow-hidden rounded-xl bg-pedestal">
        ${badgeHTML(product)}
        <div class="product-media aspect-square p-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] sm:p-6 ${soldOut ? 'opacity-40 grayscale' : ''}">
          ${mediaHTML(product, title)}
        </div>
      </div>

      <div class="flex flex-1 flex-col px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
        <p class="caption-3 text-muted">${esc(categoryLabel(product.category))}</p>
        <h3 class="title-2 mt-2">${esc(title)}</h3>
        <p class="caption-2 mt-1 text-muted">${esc(productSubtitle(product))}</p>

        <div class="mt-auto flex items-end justify-between gap-3 pt-6">
          <div class="min-w-0">
            <p class="title-2 tabular-nums">${money(price)}</p>
            ${before ? `<p class="mt-0.5 text-[11px] text-muted line-through tabular-nums">${money(before)}</p>` : ''}
          </div>
          ${soldOut
            ? '<button type="button" class="add-btn" disabled>ДУУССАН</button>'
            : '<button type="button" class="add-btn" data-add>+ САГСЛАХ</button>'}
        </div>

        ${adminActions}
      </div>
    </article>`;
}

function renderGrid() {
  const products = site.catalog.products.filter(
    (product) => activeFilter === 'all' || product.category === activeFilter,
  );

  const grid = $('#product-grid');
  grid.className = 'mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-6';
  if (products.length <= 1) {
    grid.classList.add('mx-auto', 'max-w-md');
  } else if (products.length === 2) {
    grid.classList.add('mx-auto', 'max-w-4xl');
  } else {
    grid.classList.add('lg:grid-cols-3', 'xl:grid-cols-4');
  }

  grid.innerHTML = products.length
    ? products.map(productCard).join('')
    : `
      <div class="col-span-full rounded-2xl border border-line bg-surface px-6 py-16 text-center">
        <p class="title-2">Энэ категорид бараа байхгүй</p>
        <p class="caption-2 mt-2 text-muted">Өөр категори сонгоно уу.</p>
      </div>`;

  $('#filter-status').textContent = `${products.length} бүтээгдэхүүн харагдаж байна`;
  initReveals();
}

function renderPromo() {
  $('#promo').innerHTML = `
    <div class="mx-auto flex max-w-7xl flex-col items-center justify-center gap-2 px-4 py-4 text-center sm:flex-row sm:gap-4 sm:px-6 lg:px-8">
      <span class="flex items-center gap-2">
        ${icon(site.promo.icon, 'h-4 w-4 shrink-0')}
        <span class="text-[11px] font-bold uppercase tracking-[0.18em] text-white sm:text-sm">${esc(site.promo.text)}</span>
      </span>
      <span class="hidden h-4 w-px bg-line sm:block"></span>
      <span class="text-[10px] uppercase tracking-[0.16em] text-muted">${esc(site.promo.note)}</span>
    </div>`;
}

function renderSteps() {
  const steps = site.steps;
  $('#steps-head').innerHTML = `
    <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p class="caption-3 text-muted">${esc(steps.eyebrow)}</p>
        <h2 class="heading-2 mt-3">${esc(steps.title)}</h2>
      </div>
      <div class="max-w-[380px]">
        <p class="caption-2 text-muted">${esc(steps.subtitle)}</p>
        ${steps.preorderNote ? `
          <p class="preorder-pill mt-4">
            ${icon('clock', 'h-4 w-4 shrink-0')}
            <span>${esc(steps.preorderNote)}</span>
          </p>` : ''}
      </div>
    </div>`;

  $('#steps-grid').innerHTML = steps.items.map((item) => `
    <li class="step-card" data-reveal>
      <span class="step-number">${esc(item.n)}</span>
      <h3 class="title-2 mt-6">${esc(item.title)}</h3>
      <p class="caption-2 mt-2 text-muted">${esc(item.text)}</p>
    </li>`).join('');

  initReveals();
}

function renderFooter() {
  $('#footer-inner').innerHTML = `
    <div class="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
      <div>
        <div class="flex items-center gap-3">
          <a href="#top" aria-label="AV AUREVO STORE нүүр хуудас">${brandLockup(true)}</a>
        </div>
        <p class="caption-2 mt-3 text-muted">${esc(site.footer.tagline)}</p>
        <p class="caption-2 mt-2 text-muted">${esc(site.footer.copyright)}</p>
      </div>

      <div class="flex flex-wrap gap-2">
        ${site.socials.map(socialPill).join('')}
      </div>
    </div>

    <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-6">
      <a href="tel:${esc(site.contact.phone.replace(/\s/g, ''))}" class="caption-2 text-muted transition-colors hover:text-white">${esc(site.contact.phone)}</a>
      <a href="mailto:${esc(site.contact.email)}" class="caption-2 text-muted transition-colors hover:text-white">${esc(site.contact.email)}</a>
      <button type="button" data-admin-login class="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted transition-colors hover:text-white" aria-pressed="${ui.adminUnlocked}">
        ${icon('gear', 'h-3.5 w-3.5')}
        ${esc(site.admin.label)}
      </button>
      <span class="ml-auto text-[10px] uppercase tracking-[0.18em] text-muted">${esc(site.footer.coords)}</span>
    </div>`;
}

function renderMobileMenu() {
  $('#mobile-nav').innerHTML = `
    ${site.nav.map((item) => `<a href="${esc(item.href)}" class="mobile-link heading-3 border-b border-line py-4">${esc(item.label)}</a>`).join('')}
    <a href="#products" class="mobile-link btn-primary mt-8 w-full">${esc(site.hero.primaryCta.label)}</a>`;
}

function renderSite() {
  renderHeader();
  renderHero();
  renderMarquee();
  renderCatalogHead();
  renderGrid();
  renderPromo();
  renderSteps();
  renderFooter();
  renderMobileMenu();
  renderAdminBar();
}

/* ══════════════════════════════════════════════════════════════════════════
   Scroll reveal
   ══════════════════════════════════════════════════════════════════════════ */

function initReveals() {
  if (revealObserver) revealObserver.disconnect();
  const targets = $$('[data-reveal]');

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    targets.forEach((element) => element.classList.add('is-visible'));
    return;
  }

  revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      const siblings = $$('[data-reveal]', element.parentElement ?? document);
      const index = siblings.indexOf(element);
      element.style.transitionDelay = `${Math.min((index % 4) * 50, 150)}ms`;
      element.classList.add('is-visible');
      revealObserver.unobserve(element);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  targets.forEach((element) => revealObserver.observe(element));
}

/* ══════════════════════════════════════════════════════════════════════════
   Cart shell (rendered once, items are updated in place)
   ══════════════════════════════════════════════════════════════════════════ */

function renderCartShell() {
  const labels = site.cart;
  $('#cart-inner').innerHTML = `
    <header class="flex items-center justify-between border-b border-line px-6 py-4">
      <h2 id="cart-title" class="title-1 uppercase tracking-[0.12em]">${esc(labels.title)}</h2>
      <button id="cart-close" type="button" class="icon-btn h-9 w-9" aria-label="Сагс хаах">
        ${icon('close', 'h-4 w-4')}
      </button>
    </header>

    <div class="min-h-0 flex-1">
      <div id="cart-empty" class="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
        ${icon('cart', 'h-10 w-10 text-muted')}
        <p class="title-2">${esc(labels.emptyTitle)}</p>
        <p class="caption-2 max-w-[250px] text-muted">${esc(labels.emptyText)}</p>
        <button type="button" id="cart-browse" class="btn-secondary mt-2">${esc(labels.emptyCta)}</button>
      </div>

      <div id="cart-filled" class="hidden h-full flex-col">
        <div class="scroll-slim min-h-0 flex-1 overflow-y-auto px-6">
          <ul id="cart-items" aria-label="Сагсны бараа"></ul>

          <form id="order-form" class="border-t border-line py-6" novalidate>
            <p class="caption-3 text-muted">${esc(labels.orderTitle)}</p>
            <div class="mt-4 space-y-4">
              <div>
                <label class="field-label" for="order-name">${esc(labels.nameLabel)}</label>
                <input id="order-name" class="field" type="text" name="name" dir="ltr" autocorrect="off" spellcheck="false" autocomplete="off" autocapitalize="words" placeholder="${esc(labels.namePlaceholder)}" />
                <p class="field-error hidden" data-error-for="name"></p>
              </div>
              <div>
                <label class="field-label" for="order-phone">${esc(labels.phoneLabel)}</label>
                <input id="order-phone" class="field" type="tel" inputmode="tel" name="phone" dir="ltr" autocomplete="tel" placeholder="${esc(labels.phonePlaceholder)}" />
                <p class="field-error hidden" data-error-for="phone"></p>
              </div>
              <div>
                <label class="field-label" for="order-address">${esc(labels.addressLabel)}</label>
                <textarea id="order-address" class="field min-h-20" rows="2" name="address" dir="ltr" autocorrect="off" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="${esc(labels.addressPlaceholder)}"></textarea>
                <p class="field-error hidden" data-error-for="address"></p>
              </div>
              <div>
                <label class="field-label" for="order-note">${esc(labels.noteLabel)}</label>
                <textarea id="order-note" class="field min-h-20" rows="2" name="note" dir="ltr" autocorrect="off" spellcheck="false" placeholder="${esc(labels.notePlaceholder)}"></textarea>
              </div>
            </div>
            <div id="order-status" class="mt-4 hidden rounded-xl border border-line bg-black/30 p-3 text-xs leading-relaxed text-muted" role="status"></div>
          </form>
        </div>

        <div class="border-t border-line bg-surface px-6 py-5">
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted">${esc(labels.subtotalLabel)}</span>
            <span id="cart-subtotal" class="tabular-nums">${money(0)}</span>
          </div>
          <div class="mt-1 flex items-center justify-between text-sm">
            <span class="text-muted">${esc(labels.shippingLabel)}</span>
            <span id="cart-shipping" class="tabular-nums">${money(labels.shippingFee)}</span>
          </div>
          <div class="mt-3 flex items-center justify-between border-t border-line pt-3">
            <span class="caption-3 text-muted">${esc(labels.totalLabel)}</span>
            <span id="cart-total" class="title-2 tabular-nums">${money(0)}</span>
          </div>

          <div class="mt-3 h-1 w-full overflow-hidden rounded-full bg-line">
            <div id="ship-bar" class="h-full w-0 rounded-full bg-white transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"></div>
          </div>
          <p id="ship-note" class="mt-2 text-[11px] leading-relaxed text-muted">${esc(labels.freeShipping)}</p>

          <button type="button" id="order-submit" class="btn-primary mt-4 w-full">${esc(labels.submit)}</button>
          <div class="mt-2 grid grid-cols-3 gap-2">
            <button type="button" class="channel-btn" data-order-channel="messenger">${esc(labels.messenger)}</button>
            <button type="button" class="channel-btn" data-order-channel="instagram">${esc(labels.instagram)}</button>
            <button type="button" class="channel-btn" data-order-channel="copy">${esc(labels.copy)}</button>
          </div>
          <p class="mt-3 text-[10px] leading-relaxed text-muted">${esc(labels.demoNote)}</p>
        </div>
      </div>
    </div>`;
}

/* ══════════════════════════════════════════════════════════════════════════
   Cart logic
   ══════════════════════════════════════════════════════════════════════════ */

function productById(id) {
  return site.catalog.products.find((product) => product.id === id);
}

function cartCount() {
  return [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
}

function cartSubtotal() {
  let total = 0;
  for (const [id, quantity] of cart) {
    total += (Number(productById(id)?.price) || 0) * quantity;
  }
  return total;
}

function shippingFor(count) {
  return count >= Number(site.cart.freeAt) ? 0 : Number(site.cart.shippingFee) || 0;
}

function updateCart() {
  // Drop products that an admin deleted while sitting in the cart.
  for (const id of [...cart.keys()]) {
    if (!productById(id)) cart.delete(id);
  }

  const count = cartCount();
  const hasItems = count > 0;

  if (cartCountEl) cartCountEl.textContent = String(count);
  if (cartOpenBtn) cartOpenBtn.setAttribute('aria-label', `Сагс нээх (${count} зүйл)`);

  const empty = $('#cart-empty');
  const filled = $('#cart-filled');
  if (!empty || !filled) return;

  empty.classList.toggle('hidden', hasItems);
  empty.classList.toggle('flex', !hasItems);
  filled.classList.toggle('hidden', !hasItems);
  filled.classList.toggle('flex', hasItems);

  if (!hasItems) {
    $('#cart-items').innerHTML = '';
  } else {
    renderCartItems();
  }

  const subtotal = cartSubtotal();
  const shipping = shippingFor(count);
  const total = subtotal + shipping;

  $('#cart-subtotal').textContent = money(subtotal);
  $('#cart-shipping').textContent = shipping === 0 ? 'Үнэгүй' : money(shipping);
  $('#cart-total').textContent = money(total);

  const freeAt = Math.max(1, Number(site.cart.freeAt) || 3);
  const progress = Math.min(100, (count / freeAt) * 100);
  $('#ship-bar').style.width = `${progress}%`;
  $('#ship-note').textContent = count >= freeAt
    ? 'Үнэгүй хүргэлт нээгдлээ'
    : `${freeAt - count} бараа нэмэхэд үнэгүй хүргэлт`;
}

function renderCartItems() {
  const items = [...cart.entries()];
  $('#cart-items').innerHTML = items.map(([id, quantity]) => {
    const product = productById(id);
    if (!product) return '';
    return `
      <li class="flex gap-4 border-b border-line py-5" data-id="${esc(id)}">
        <div class="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-pedestal p-2">
          ${mediaHTML(product)}
        </div>
        <div class="min-w-0 flex-1">
          <p class="caption-3 text-muted">${esc(categoryLabel(product.category))}</p>
          <p class="title-3 mt-1 truncate">${esc(productTitle(product))}</p>
          <div class="mt-2 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 rounded-full border border-line px-3 py-1">
              <button type="button" data-dec class="text-sm leading-none text-muted transition-colors hover:text-white" aria-label="${esc(productTitle(product))} тоог хасах">−</button>
              <span class="min-w-4 text-center text-xs font-semibold tabular-nums">${quantity}</span>
              <button type="button" data-inc class="text-sm leading-none text-muted transition-colors hover:text-white" aria-label="${esc(productTitle(product))} тоог нэмэх">+</button>
            </div>
            <p class="caption-1 tabular-nums">${money(Number(product.price) * quantity)}</p>
          </div>
          <button type="button" data-remove class="caption-2 mt-2 text-muted underline-offset-4 transition-colors hover:text-white hover:underline">Хасах</button>
        </div>
      </li>`;
  }).join('');
}

function addToCart(id) {
  const product = productById(id);
  if (!product || isSoldOut(product)) return;
  cart.set(id, (cart.get(id) ?? 0) + 1);
  updateCart();
  openCart();
}

function openCart() {
  if (!cartDrawer || ui.cart) return;
  setMenu(false);
  ui.cart = true;
  lastFocused = document.activeElement;
  cartDrawer.removeAttribute('inert');
  cartDrawer.classList.remove('translate-x-full');
  cartDrawer.classList.add('translate-x-0');
  cartDrawer.setAttribute('aria-hidden', 'false');
  cartOpenBtn.setAttribute('aria-expanded', 'true');
  cartOverlay.classList.remove('pointer-events-none', 'opacity-0');
  cartOverlay.classList.add('opacity-100');
  syncScrollLock();
  window.setTimeout(() => $('#cart-close')?.focus(), 90);
}

function closeCart() {
  if (!cartDrawer || !ui.cart) return;
  ui.cart = false;
  cartDrawer.classList.add('translate-x-full');
  cartDrawer.classList.remove('translate-x-0');
  cartDrawer.setAttribute('aria-hidden', 'true');
  cartDrawer.setAttribute('inert', '');
  cartOpenBtn.setAttribute('aria-expanded', 'false');
  cartOverlay.classList.add('pointer-events-none', 'opacity-0');
  cartOverlay.classList.remove('opacity-100');
  syncScrollLock();
  if (lastFocused instanceof HTMLElement && lastFocused.isConnected) lastFocused.focus();
}

/* ══════════════════════════════════════════════════════════════════════════
   Order form
   ══════════════════════════════════════════════════════════════════════════ */

function clearFieldError(key) {
  const error = $(`[data-error-for="${key}"]`);
  const input = $(`#order-${key}`);
  if (error && !error.classList.contains('hidden')) {
    error.textContent = '';
    error.classList.add('hidden');
  }
  if (input && input.hasAttribute('aria-invalid')) {
    input.removeAttribute('aria-invalid');
  }
}

function setFieldError(key, message) {
  const error = $(`[data-error-for="${key}"]`);
  const input = $(`#order-${key}`);
  if (error) { error.textContent = message; error.classList.remove('hidden'); }
  if (input) input.setAttribute('aria-invalid', 'true');
}

function validateOrder() {
  const errors = {
    name: orderDraft.name.trim().length >= 2 ? '' : 'Нэрээ бүрэн бичнэ үү.',
    phone: orderDraft.phone.replace(/\D/g, '').length >= 8 ? '' : 'Утасны дугаараа 8 оронтой бичнэ үү.',
    address: orderDraft.address.trim().length >= 4 ? '' : 'Хүргэх хаягаа бичнэ үү.',
  };

  let firstInvalid = null;
  for (const [key, message] of Object.entries(errors)) {
    if (message) {
      setFieldError(key, message);
      if (!firstInvalid) firstInvalid = key;
    } else {
      clearFieldError(key);
    }
  }

  if (firstInvalid) {
    $(`#order-${firstInvalid}`)?.focus();
    return false;
  }
  return true;
}

function buildOrderSummary() {
  const items = [...cart.entries()]
    .map(([id, quantity]) => {
      const product = productById(id);
      if (!product) return '';
      return `• ${productTitle(product)} × ${quantity} — ${money(Number(product.price) * quantity)}`;
    })
    .filter(Boolean);

  const count = cartCount();
  const subtotal = cartSubtotal();
  const shipping = shippingFor(count);
  const total = subtotal + shipping;
  const line = '────────────────────────';

  return [
    `${site.brand.wordmark} ${site.brand.suffix} — ЗАХИАЛГА`,
    line,
    ...items,
    line,
    `${site.cart.subtotalLabel}: ${money(subtotal)}`,
    `${site.cart.shippingLabel}: ${shipping === 0 ? 'Үнэгүй' : money(shipping)}`,
    `${site.cart.totalLabel}: ${money(total)}`,
    line,
    `${site.cart.nameLabel}: ${orderDraft.name.trim()}`,
    `${site.cart.phoneLabel}: ${orderDraft.phone.trim()}`,
    `${site.cart.addressLabel}: ${orderDraft.address.trim()}`,
    orderDraft.note.trim() ? `${site.cart.noteLabel}: ${orderDraft.note.trim()}` : '',
  ].filter((lineItem) => lineItem !== '').join('\n');
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand('copy');
    area.remove();
    return copied;
  } catch {
    return false;
  }
}

function showOrderStatus(message, fallbackText = '') {
  const status = $('#order-status');
  if (!status) return;
  status.textContent = message;
  status.classList.remove('hidden');

  // If the clipboard is unavailable (older browsers, insecure context) the
  // order summary is still selectable here so the customer can copy it by hand.
  if (fallbackText) {
    const area = document.createElement('textarea');
    area.value = fallbackText;
    area.readOnly = true;
    area.className = 'field mt-2 min-h-28 font-mono text-[11px]';
    area.addEventListener('focus', () => area.select());
    status.appendChild(area);
  }
}

function handleOrder(channel = 'messenger') {
  if (!cart.size) return;
  if (!validateOrder()) return;

  const summary = buildOrderSummary();
  let link = '';
  let status = 'Захиалга хуулагдлаа. Чатад буулгаад илгээнэ үү.';

  if (channel === 'messenger') {
    const social = site.socials.find((item) => item.id === 'messenger');
    link = messengerOrderLink(social?.url, summary);
    status = 'Захиалга хуулагдлаа. Messenger цонхонд буулгаад илгээнэ үү.';
  } else if (channel === 'instagram') {
    const social = site.socials.find((item) => item.id === 'instagram');
    link = instagramOrderLink(social?.url);
    status = 'Захиалга хуулагдлаа. Instagram DM-д буулгаад илгээнэ үү.';
  }

  // Open synchronously so mobile browsers keep the user gesture.
  if (link) window.open(link, '_blank', 'noopener,noreferrer');

  copyText(summary).then((copied) => {
    if (copied) {
      showOrderStatus(status);
      toast('Захиалга хуулагдлаа');
    } else {
      showOrderStatus('Хуулахад алдаа гарлаа. Доорх текстээс гараар хуулна уу.', summary);
      toast('Хуулахад алдаа гарлаа');
    }
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   Mobile menu, overlays, chrome
   ══════════════════════════════════════════════════════════════════════════ */

function setMenu(open) {
  const menu = $('#mobile-menu');
  const toggle = $('#menu-toggle');
  if (!menu || !toggle) return;
  ui.menu = open;
  menu.classList.toggle('hidden', !open);
  menu.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Цэс хаах' : 'Цэс нээх');
  $('.menu-icon-open').classList.toggle('hidden', open);
  $('.menu-icon-close').classList.toggle('hidden', !open);
  syncScrollLock();
}

function syncScrollLock() {
  document.documentElement.classList.toggle('overflow-hidden', ui.cart || ui.admin || ui.menu);
}

function toast(message) {
  const root = $('#toast-root');
  if (!root) return;
  const element = document.createElement('div');
  element.className = 'toast rounded-full border border-line bg-surface px-5 py-3 text-xs font-medium text-white shadow-2xl';
  element.textContent = message;
  root.replaceChildren(element);
  window.requestAnimationFrame(() => element.classList.add('is-visible'));
  window.setTimeout(() => {
    element.classList.remove('is-visible');
    window.setTimeout(() => element.remove(), 260);
  }, 3200);
}

/* ══════════════════════════════════════════════════════════════════════════
   Admin mode: PIN gate, floating admin bar, social-post product dialog
   ══════════════════════════════════════════════════════════════════════════ */

function isAdminSession() {
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function persistAdminSession(active) {
  try {
    if (active) window.sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    else window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    /* sessionStorage can be blocked in private modes */
  }
}

function renderAdminBar() {
  const toolbar = $('#inline-toolbar');
  if (!toolbar) return;

  if (!ui.adminUnlocked) {
    toolbar.innerHTML = '';
    toolbar.classList.add('hidden');
    return;
  }

  toolbar.classList.remove('hidden');
  toolbar.innerHTML = `
    <div class="inline-toolbar">
      <div class="min-w-0">
        <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-white">${esc(site.admin.editTitle)}</p>
        <p class="mt-0.5 text-[10px] leading-relaxed text-muted">PIN-тэй админ · өөрчлөлт localStorage-д хадгалагдана</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="btn-primary min-h-9 px-4 py-2 text-[10px]" data-post-new>
          ${icon('plus', 'h-3.5 w-3.5')}
          <span class="ml-2">ШИНЭ БАРАА ОРУУЛАХ (+ ПОСТ НЭМЭХ)</span>
        </button>
        <button type="button" class="btn-secondary min-h-9 px-4 py-2 text-[10px]" data-edit-save>
          ${icon('download', 'h-3.5 w-3.5')}
          <span class="ml-2">${esc(site.admin.saveExport)}</span>
        </button>
        <button type="button" class="btn-secondary min-h-9 px-4 py-2 text-[10px]" data-admin-open>
          ${icon('gear', 'h-3.5 w-3.5')}
          <span class="ml-2">${esc(site.admin.openPanel)}</span>
        </button>
        <button type="button" class="icon-btn h-9 w-9" data-admin-exit aria-label="${esc(site.admin.exit)}" title="${esc(site.admin.exit)}">
          ${icon('close', 'h-4 w-4')}
        </button>
      </div>
    </div>`;
}

function enterAdmin({ openPanel = false } = {}) {
  ui.adminUnlocked = true;
  persistAdminSession(true);
  document.body.classList.add('has-admin');
  $$('[data-admin-login]').forEach((button) => button.setAttribute('aria-pressed', 'true'));

  renderAdminBar();
  renderGrid();

  if (openPanel) {
    closeCart();
    setMenu(false);
    window.dispatchEvent(new CustomEvent('aurevo:open-admin'));
  }
}

function exitAdmin() {
  ui.adminUnlocked = false;
  persistAdminSession(false);
  document.body.classList.remove('has-admin');
  $$('[data-admin-login]').forEach((button) => button.setAttribute('aria-pressed', 'false'));

  $('#post-dialog')?.close();
  $('#pin-dialog')?.close();
  window.dispatchEvent(new CustomEvent('aurevo:close-admin'));
  renderAdminBar();
  renderGrid();
  toast('Админаас гарлаа');
}

function openPinDialog(panelAfter = false) {
  const dialog = $('#pin-dialog');
  if (!dialog) return;

  pendingAdminPanel = Boolean(panelAfter);
  const input = $('#pin-input');
  if (input) input.value = '';
  setPinError('');
  if (!dialog.open) dialog.showModal();
  window.setTimeout(() => input?.focus(), 60);
}

function setPinError(message = '') {
  const box = $('#pin-error');
  if (!box) return;
  box.textContent = message;
  box.classList.toggle('hidden', !message);
}

function submitPin(event) {
  event.preventDefault();
  const dialog = $('#pin-dialog');
  const input = $('#pin-input');
  const value = String(input?.value || '').trim();

  const openPanelAfter = pendingAdminPanel;

  if (value === ADMIN_PIN) {
    setPinError('');
    dialog?.close();
    enterAdmin({ openPanel: openPanelAfter });
    pendingAdminPanel = false;
    toast('Админ горим нээгдлээ');
    return;
  }

  setPinError('PIN код буруу байна. Дахин оролдоно уу.');
  input?.select();
}

/* ── Post / edit product dialog ─────────────────────────────────────────── */

function setPostError(message = '') {
  const box = $('#post-error');
  if (!box) return;
  box.textContent = message;
  box.classList.toggle('hidden', !message);
}

function postPreviewHTML(image) {
  if (image && String(image).trim()) {
    return `<img src="${esc(image)}" alt="" class="product-photo h-full w-full object-contain" data-post-preview-img />`;
  }
  return `<span class="text-center text-[11px] leading-relaxed text-muted">ЗУРАГ<br />ЧИРЖ ТАВИХ<br />ЭСВЭЛ СОНГОХ</span>`;
}

function renderPostPreview(image) {
  const preview = $('#post-preview');
  if (!preview) return;
  preview.innerHTML = postPreviewHTML(image);
}

function toggleNewCategory() {
  const select = $('#post-category');
  const input = $('#post-category-new');
  if (!select || !input) return;
  const isNew = select.value === '__new';
  input.classList.toggle('hidden', !isNew);
  if (isNew) input.focus();
}

function fillCategorySelect(selected) {
  const select = $('#post-category');
  if (!select) return;

  const categories = site.catalog.categories.filter((category) => category.id !== 'all');
  if (selected && selected !== '__new' && !categories.some((category) => category.id === selected)) {
    categories.push({ id: selected, label: categoryLabel(selected) });
  }

  select.innerHTML = `${categories.map((category) => `
    <option value="${esc(category.id)}">${esc(category.label)}</option>`).join('')}
    <option value="__new">+ Шинэ ангилал</option>`;

  const fallback = categories[0]?.id || '__new';
  select.value = selected && categories.some((category) => category.id === selected) ? selected : fallback;
  toggleNewCategory();
}

function openPostDialog(id = null) {
  const dialog = $('#post-dialog');
  if (!dialog) return;

  const product = id ? productById(id) : null;
  postEditingId = product ? product.id : null;

  $('#post-title').textContent = product ? 'БАРАА ЗАСАХ' : 'ШИНЭ БАРАА ОРУУЛАХ';
  $('#post-submit').textContent = product ? 'ХАДГАЛАХ' : 'НИЙТЛЭХ';
  $('#post-name').value = product ? productTitle(product) : '';
  $('#post-price').value = product ? (Number(product.price) || 0).toLocaleString('en-US') : '';
  $('#post-subtitle').value = product ? productSubtitle(product) : '';
  $('#post-badge').value = product ? productBadge(product) : 'NEW';
  $('#post-image-url').value = product?.image || '';
  $('#post-category-new').value = '';
  const file = $('#post-file');
  if (file) file.value = '';

  setPostError('');
  fillCategorySelect(product?.category || '');
  renderPostPreview(product?.image || '');

  if (!dialog.open) dialog.showModal();
  window.setTimeout(() => $('#post-name')?.focus(), 60);
}

function closePostDialog() {
  $('#post-dialog')?.close();
  postEditingId = null;
  const file = $('#post-file');
  if (file) file.value = '';
}

async function handlePostFile(file) {
  if (!file) return;
  try {
    const dataUrl = await fileToImageDataURL(file, 1400, 0.84);
    $('#post-image-url').value = dataUrl;
    renderPostPreview(dataUrl);
    setPostError('');
  } catch (error) {
    setPostError(error.message || 'Зургийг уншиж чадсангүй.');
  }
}

function savePost(event) {
  event.preventDefault();
  setPostError('');

  const name = String($('#post-name')?.value || '').trim();
  const price = Math.round(Number(String($('#post-price')?.value || '').replace(/[^\d]/g, '')) || 0);
  const subtitle = String($('#post-subtitle')?.value || '').trim();
  const badge = String($('#post-badge')?.value || '').trim();
  const image = String($('#post-image-url')?.value || '').trim();

  if (name.length < 2) {
    setPostError('Барааны нэрээ бичнэ үү.');
    $('#post-name')?.focus();
    return;
  }
  if (!(price > 0)) {
    setPostError('Үнээ 0-ээс их тоогоор бичнэ үү.');
    $('#post-price')?.focus();
    return;
  }

  const categorySelect = $('#post-category');
  let categoryId = categorySelect?.value || '__new';
  let newCategoryLabel = '';

  if (categoryId === '__new') {
    newCategoryLabel = String($('#post-category-new')?.value || '').trim();
    if (!newCategoryLabel) {
      setPostError('Шинэ ангиалын нэрээ бичнэ үү.');
      $('#post-category-new')?.focus();
      return;
    }
  }

  const targetId = postEditingId;
  const wasEditing = Boolean(targetId);
  let newId = targetId || slugify(name);
  if (!wasEditing && site.catalog.products.some((product) => product.id === newId)) {
    newId = `${newId}-${Date.now().toString(36).slice(-4)}`;
  }

  const saved = update((state) => {
    if (categoryId === '__new') {
      const wanted = newCategoryLabel.toLowerCase();
      const existing = state.catalog.categories.find(
        (category) => category.id !== 'all'
          && (category.label.toLowerCase() === wanted || category.id === slugify(newCategoryLabel)),
      );

      if (existing) {
        categoryId = existing.id;
      } else {
        categoryId = slugify(newCategoryLabel);
        if (!categoryId || categoryId === 'item') categoryId = `cat-${Date.now().toString(36)}`;
        state.catalog.categories.push({ id: categoryId, label: newCategoryLabel.toUpperCase() });
      }
    }

    const data = {
      title: name,
      category: categoryId,
      price,
      subtitle,
      image,
      badge,
      inStock: badge !== 'ДУУССАН',
    };

    if (targetId) {
      const target = state.catalog.products.find((product) => product.id === targetId);
      if (target) Object.assign(target, data);
      return;
    }

    state.catalog.products.push({
      id: newId,
      ...data,
      art: categoryId === 'guasha' ? 'roller' : 'watch',
    });
  }, { notify: false });

  site = getState();
  closePostDialog();

  activeFilter = 'all';
  renderCatalogHead();
  renderGrid();
  updateCart();
  renderAdminBar();

  if (!saved) {
    toast('localStorage дүүрсэн байна. Export хийж нөөцөлнө үү.');
    return;
  }

  toast(wasEditing ? 'Бараа шинэчлэгдлээ' : 'Шинэ бараа нийтлэгдлээ');

  const focusId = targetId || newId;
  window.requestAnimationFrame(() => {
    const card = $(`#product-grid [data-id="${CSS.escape(focusId)}"]`);
    if (!card) return;
    card.classList.add('is-visible');
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

function deleteProductAdmin(id) {
  const product = productById(id);
  if (!product) return;
  if (!window.confirm(`"${productTitle(product)}"-г устгах уу?`)) return;

  const saved = update((state) => {
    state.catalog.products = state.catalog.products.filter((item) => item.id !== id);
  }, { notify: false });

  site = getState();
  cart.delete(id);
  activeFilter = 'all';
  renderCatalogHead();
  renderGrid();
  updateCart();
  renderAdminBar();
  toast(saved ? 'Бараа устгагдлаа' : 'Устгасан боловч localStorage хадгалж чадсангүй');
}

function exportProducts() {
  downloadFile('products.json', buildProductsJsonExport());
  toast('products.json татагдлаа. src/products.js-д сольж болно.');
}

function trapFocus(container) {
  container.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = $$(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      container,
    ).filter((element) => element.offsetParent !== null);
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
}

/* ══════════════════════════════════════════════════════════════════════════
   Events
   ══════════════════════════════════════════════════════════════════════════ */

function bindEvents() {
  cartOpenBtn.addEventListener('click', openCart);
  $('#cart-close')?.addEventListener('click', closeCart);
  cartOverlay.addEventListener('click', closeCart);

  $('#cart-browse')?.addEventListener('click', () => {
    closeCart();
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  document.addEventListener('click', (event) => {
    const loginTrigger = event.target.closest('[data-admin-login]');
    if (loginTrigger) {
      event.preventDefault();
      if (ui.adminUnlocked) {
        closeCart();
        setMenu(false);
        window.dispatchEvent(new CustomEvent('aurevo:open-admin'));
      } else {
        openPinDialog();
      }
      return;
    }

    if (event.target.closest('[data-admin-exit]')) {
      exitAdmin();
      return;
    }

    if (event.target.closest('[data-post-new]')) {
      openPostDialog();
      return;
    }

    if (event.target.closest('[data-edit-save]')) {
      exportProducts();
      return;
    }

    const editButton = event.target.closest('[data-admin-edit]');
    if (editButton) {
      openPostDialog(editButton.dataset.adminEdit);
      return;
    }

    const deleteButton = event.target.closest('[data-admin-delete]');
    if (deleteButton) {
      deleteProductAdmin(deleteButton.dataset.adminDelete);
      return;
    }

    const adminTrigger = event.target.closest('[data-admin-open]');
    if (adminTrigger) {
      event.preventDefault();
      if (!ui.adminUnlocked) {
        openPinDialog(true);
        return;
      }
      closeCart();
      setMenu(false);
      window.dispatchEvent(new CustomEvent('aurevo:open-admin'));
    }
  });

  $('#menu-toggle').addEventListener('click', () => setMenu($('#mobile-menu').classList.contains('hidden')));
  $('#mobile-nav').addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });

  $('#catalog-head').addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    activeFilter = button.dataset.filter;
    renderCatalogHead();
    renderGrid();
    $(`#catalog-head [data-filter="${activeFilter}"]`)?.focus();
  });

  $('#product-grid').addEventListener('click', (event) => {
    const button = event.target.closest('[data-add]');
    if (!button) return;
    const card = button.closest('[data-product]');
    if (!card) return;
    addToCart(card.dataset.id);

    button.textContent = 'НЭМЭГДЛЭЭ';
    window.clearTimeout(button._labelTimer);
    button._labelTimer = window.setTimeout(() => {
      if (button.isConnected) button.textContent = '+ САГСЛАХ';
    }, 1200);
  });

  /* ── PIN gate ───────────────────────────────────────────────────────── */
  $('#pin-form')?.addEventListener('submit', submitPin);
  $('#pin-cancel')?.addEventListener('click', () => $('#pin-dialog')?.close());
  $('#pin-close')?.addEventListener('click', () => $('#pin-dialog')?.close());
  $('#pin-dialog')?.addEventListener('close', () => {
    setPinError('');
    pendingAdminPanel = false;
  });

  /* ── Post / edit product dialog ─────────────────────────────────────── */
  $('#post-form')?.addEventListener('submit', savePost);
  $('#post-close')?.addEventListener('click', closePostDialog);
  $('#post-cancel')?.addEventListener('click', closePostDialog);
  $('#post-category')?.addEventListener('change', toggleNewCategory);
  $('#post-image-url')?.addEventListener('input', (event) => renderPostPreview(event.target.value));
  $('#post-file')?.addEventListener('change', (event) => handlePostFile(event.target.files?.[0]));
  $('#post-image-clear')?.addEventListener('click', () => {
    const url = $('#post-image-url');
    const file = $('#post-file');
    if (url) url.value = '';
    if (file) file.value = '';
    renderPostPreview('');
  });

  const dropzone = $('#post-dropzone');
  const fileInput = $('#post-file');
  if (dropzone && fileInput) {
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener('dragover', (event) => {
      event.preventDefault();
      dropzone.classList.add('is-dragging');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragging'));
    dropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      dropzone.classList.remove('is-dragging');
      handlePostFile(event.dataTransfer?.files?.[0]);
    });
  }

  $('#post-dialog')?.addEventListener('close', () => {
    postEditingId = null;
    setPostError('');
    const file = $('#post-file');
    if (file) file.value = '';
  });

  $('#cart-items').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const id = button.closest('[data-id]')?.dataset.id;
    if (!id) return;
    const quantity = cart.get(id) ?? 0;

    if (button.hasAttribute('data-inc')) cart.set(id, quantity + 1);
    if (button.hasAttribute('data-dec')) {
      if (quantity <= 1) cart.delete(id);
      else cart.set(id, quantity - 1);
    }
    if (button.hasAttribute('data-remove')) cart.delete(id);

    updateCart();
  });

  $('#order-form').addEventListener('input', (event) => {
    const key = event.target.id.replace('order-', '');
    if (!(key in orderDraft)) return;
    orderDraft[key] = event.target.value;
    clearFieldError(key);
  });

  $('#order-form').addEventListener('submit', (event) => {
    event.preventDefault();
    handleOrder('messenger');
  });

  $('#order-submit').addEventListener('click', () => handleOrder('messenger'));
  $$('[data-order-channel]').forEach((button) => {
    button.addEventListener('click', () => handleOrder(button.dataset.orderChannel));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (ui.cart) closeCart();
    if (ui.menu) setMenu(false);
  });

  document.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.hasAttribute('data-fallback')) return;
    image.classList.add('hidden');
    const fallback = image.nextElementSibling;
    if (fallback) fallback.classList.remove('hidden');
  }, true);
}

/* ══════════════════════════════════════════════════════════════════════════
   Boot
   ══════════════════════════════════════════════════════════════════════════ */

// Restore a previously unlocked admin session for this tab before the first
// render so the storefront does not flash editing controls.
ui.adminUnlocked = isAdminSession();
document.body.classList.toggle('has-admin', ui.adminUnlocked);

renderCartShell();
trapFocus(cartDrawer);
bindEvents();

subscribe((next) => {
  site = next;
  renderSite();
  updateCart();
});

const adminApi = initAdmin({
  beforeOpen: () => {
    closeCart();
    setMenu(false);
  },
  onOpenChange: (open) => {
    ui.admin = open;
    syncScrollLock();
  },
});

window.addEventListener('aurevo:open-admin', () => adminApi.open());
window.addEventListener('aurevo:close-admin', () => adminApi.close());

/** `?admin=true` and `?admin=panel` now route through the PIN gate. */
function handleAdminDeepLink() {
  const adminParam = new URLSearchParams(window.location.search).get('admin');
  if (!adminParam) return;

  if (ui.adminUnlocked) {
    if (adminParam === 'panel') {
      closeCart();
      setMenu(false);
      window.dispatchEvent(new CustomEvent('aurevo:open-admin'));
    }
    return;
  }

  openPinDialog(adminParam === 'panel');
}

handleAdminDeepLink();