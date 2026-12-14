// ============================================================
// SHARED HELPERS
// ============================================================
function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text).replace(/[&<>"']/g, c => map[c]);
}

function getArtistName(key) {
  const artist = getGalleryArtist(key);
  return artist ? artist.name : key;
}

// Today's date as YYYY-MM-DD in the visitor's local time zone
function todayString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

function canCancelBooking(booking) {
  const visitTime = new Date(`${booking.date}T${booking.time || '00:00'}`);
  return booking.status !== 'Cancelled' && booking.status !== 'Checked in' &&
    Number.isFinite(visitTime.getTime()) && visitTime > new Date();
}

// ============================================================
// 1. RENDER ARTWORK CARDS FROM data.js
// ============================================================
function renderGallery(container, list) {
  container._galleryArtworks = list;
  container.innerHTML = '';

  if (list.length === 0) {
    container.innerHTML =
      '<p class="empty-state">No artworks match your search. Try a different name or choose "All Artists".</p>';
    return;
  }

  list.forEach((art, index) => {
    const artist = getArtistName(art.artistKey);
    const card = document.createElement('article');
    card.className = 'art-card';
    card.innerHTML = `
      <img src="${escapeHtml(art.image)}"
           alt="${escapeHtml(art.title)} by ${escapeHtml(artist)}"
           data-index="${index}" tabindex="0" role="button">
      ${favButtonHtml(art)}
      <h3><a href="artwork.html?id=${art.id}">${escapeHtml(art.title)}</a></h3>
      <p>By <a href="artist-profile.html?artist=${encodeURIComponent(art.artistKey)}">${escapeHtml(artist)}</a></p>
      <p>${escapeHtml(formatArtworkPrice(art.price))} · ${art.available === false ? 'Unavailable' : 'Available'}</p>
      <div class="card-actions">
        <button type="button" class="card-action share-art" data-id="${art.id}" aria-label="Share ${escapeHtml(art.title)}">Share</button>
        <button type="button" class="card-action compare-art" data-id="${art.id}" aria-label="Compare ${escapeHtml(art.title)}">Compare</button>
        <button type="button" class="card-action room-preview" data-id="${art.id}" aria-label="Preview ${escapeHtml(art.title)} in a room">Preview</button>
      </div>`;
    container.appendChild(card);
  });
}

// Click or press Enter/Space on an artwork image to open the lightbox
function bindGalleryClicks(container) {
  container.addEventListener('click', e => {
    const img = e.target.closest('img[data-index]');
    if (img) {
      currentList = container._galleryArtworks || currentList;
      openLightbox(Number(img.dataset.index));
    }
  });

  container.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('img[data-index]')) {
      e.preventDefault();
      currentList = container._galleryArtworks || currentList;
      openLightbox(Number(e.target.dataset.index));
    }
  });
}

// ============================================================
// 2. LIGHTBOX (previous / next, keyboard, caption)
// ============================================================
let currentList = [];   // the artworks currently shown on the page
let lightboxIndex = 0;
let lastFocused = null;

function isLightboxOpen() {
  const lightbox = document.getElementById('lightbox');
  return lightbox && lightbox.style.display === 'flex';
}

function showLightboxImage() {
  const art = currentList[lightboxIndex];
  if (!art) return;

  const artist = getArtistName(art.artistKey);
  const img = document.getElementById('lightboxImg');

  // Load a larger version of the image for the viewer
  img.src = art.image.replace('w=500', 'w=1400');
  img.alt = `${art.title} by ${artist}`;
  document.getElementById('lightboxCaption').innerHTML =
    `<strong>${escapeHtml(art.title)}</strong>, by ${escapeHtml(artist)} · ` +
    `${escapeHtml(formatArtworkPrice(art.price))} · ${escapeHtml(art.dimensions || art.medium || 'Artwork')}`;

  const multiple = currentList.length > 1;
  document.getElementById('lbPrev').style.display = multiple ? '' : 'none';
  document.getElementById('lbNext').style.display = multiple ? '' : 'none';
}

function openLightbox(index) {
  const lightbox = document.getElementById('lightbox');
  if (!lightbox) return;

  lastFocused = document.activeElement;
  lightboxIndex = index;
  showLightboxImage();
  lightbox.style.display = 'flex';
  document.body.style.overflow = 'hidden'; // stop the page scrolling behind the viewer
  lightbox.querySelector('.close-btn').focus();
}

function closeLightbox() {
  const lightbox = document.getElementById('lightbox');
  if (!lightbox) return;

  lightbox.style.display = 'none';
  document.body.style.overflow = '';
  if (lastFocused) lastFocused.focus();
}

function stepLightbox(direction) {
  if (currentList.length < 2) return;
  lightboxIndex = (lightboxIndex + direction + currentList.length) % currentList.length;
  showLightboxImage();
}

function setupLightbox() {
  const lightbox = document.getElementById('lightbox');
  if (!lightbox) return;

  // Click on the dark background closes it; clicks on the image or buttons do not
  lightbox.addEventListener('click', e => {
    if (e.target === lightbox) closeLightbox();
  });
  lightbox.querySelector('.close-btn').addEventListener('click', closeLightbox);
  document.getElementById('lbPrev').addEventListener('click', () => stepLightbox(-1));
  document.getElementById('lbNext').addEventListener('click', () => stepLightbox(1));

  document.addEventListener('keydown', e => {
    if (!isLightboxOpen()) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
    if (e.key === 'Tab') {
      const focusable = Array.from(lightbox.querySelectorAll('button'))
        .filter(button => button.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

// ============================================================
// 3. HOME PAGE: FEATURED ARTWORKS
// ============================================================
function setupFeatured() {
  const container = document.getElementById('featuredContainer');
  if (!container) return;

  currentList = getGalleryArtworks().filter(a => a.featured);
  renderGallery(container, currentList);
  bindGalleryClicks(container);
}

// ============================================================
// 4. ARTISTS PAGE: SEARCH + FILTER + SORT
// ============================================================
const SORTERS = {
  'default': (a, b) => a.id - b.id,
  'title-asc': (a, b) => a.title.localeCompare(b.title),
  'title-desc': (a, b) => b.title.localeCompare(a.title),
  'artist-asc': (a, b) =>
    getArtistName(a.artistKey).localeCompare(getArtistName(b.artistKey)) ||
    a.title.localeCompare(b.title),
  'price-asc': (a, b) => Number(a.price || 0) - Number(b.price || 0),
  'price-desc': (a, b) => Number(b.price || 0) - Number(a.price || 0)
};

function setupArtistsPage() {
  const container = document.getElementById('artworkContainer');
  if (!container) return;

  const searchInput = document.getElementById('artSearch');
  const filterSelect = document.getElementById('artistFilter');
  const sortSelect = document.getElementById('artSort');
  const countText = document.getElementById('resultsCount');
  const minPrice = document.getElementById('minPrice');
  const maxPrice = document.getElementById('maxPrice');
  const availability = document.getElementById('availabilityFilter');
  const styleFilter = document.getElementById('styleFilter');
  const colorFilter = document.getElementById('colorFilter');
  const sizeFilter = document.getElementById('sizeFilter');
  const mediumFilter = document.getElementById('mediumFilter');

  // Build the artist dropdown from data.js
  getGalleryArtists().forEach(artist => {
    const option = document.createElement('option');
    option.value = artist.key;
    option.textContent = artist.name;
    filterSelect.appendChild(option);
  });
  function populateOptions(select, values) {
    if (!select) return;
    const selected = select.value;
    while (select.options.length > 1) select.remove(1);
    Array.from(new Set(values.filter(Boolean)))
      .sort((a, b) => a.localeCompare(b))
      .forEach(value => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        select.appendChild(option);
      });
    if (Array.from(select.options).some(option => option.value === selected)) select.value = selected;
  }
  const filterArtworks = getGalleryArtworks();
  populateOptions(mediumFilter, filterArtworks.map(art => art.medium));
  populateOptions(styleFilter, filterArtworks.map(art => art.style));
  populateOptions(colorFilter, filterArtworks.map(art => art.color));

  const roster = document.getElementById('artistRoster');
  if (roster) {
    roster.innerHTML = getGalleryArtists().map(artist => `
      <article class="artist-roster-card">
        <p class="eyebrow">${escapeHtml(artist.location || 'ARTISAN GALLERY')}</p>
        <h2><a href="artist-profile.html?artist=${encodeURIComponent(artist.key)}">${escapeHtml(artist.name)}</a></h2>
        <p>${escapeHtml(artist.bio || 'Explore selected works by this artist.')}</p>
        <button type="button" class="btn btn-secondary follow-artist-button" data-follow-artist="${escapeHtml(artist.key)}" aria-pressed="false">Follow artist</button>
        <a class="text-link" href="artist-profile.html?artist=${encodeURIComponent(artist.key)}">View artist profile</a>
      </article>`).join('');
  }

  function update() {
    const query = searchInput.value.trim().toLowerCase();
    const artistKey = filterSelect.value;
    const min = minPrice.value === '' ? null : Number(minPrice.value);
    const max = maxPrice.value === '' ? null : Number(maxPrice.value);

    currentList = getGalleryArtworks()
      .filter(art => artistKey === 'all' || art.artistKey === artistKey)
      .filter(art => min === null || Number(art.price) >= min)
      .filter(art => max === null || Number(art.price) <= max)
      .filter(art => availability.value === 'all' ||
        (availability.value === 'available' ? art.available !== false : art.available === false))
      .filter(art => !styleFilter || styleFilter.value === 'all' || art.style === styleFilter.value)
      .filter(art => !colorFilter || colorFilter.value === 'all' || art.color === colorFilter.value)
      .filter(art => !mediumFilter || mediumFilter.value === 'all' || art.medium === mediumFilter.value)
      .filter(art => {
        if (!sizeFilter || sizeFilter.value === 'all') return true;
        const width = Number(String(art.dimensions || '').match(/\d+/)?.[0] || 0);
        if (sizeFilter.value === 'small') return width > 0 && width < 60;
        if (sizeFilter.value === 'medium') return width >= 60 && width < 90;
        return width >= 90;
      })
      .filter(art => {
        if (!query) return true;
        return `${art.title} ${getArtistName(art.artistKey)}`.toLowerCase().includes(query);
      })
      .sort(SORTERS[sortSelect.value]);

    renderGallery(container, currentList);

    const n = currentList.length;
    countText.textContent = `${n} artwork${n === 1 ? '' : 's'} shown`;
  }

  searchInput.addEventListener('input', update);
  filterSelect.addEventListener('change', update);
  sortSelect.addEventListener('change', update);
  minPrice.addEventListener('input', update);
  maxPrice.addEventListener('input', update);
  availability.addEventListener('change', update);
  if (styleFilter) styleFilter.addEventListener('change', update);
  if (colorFilter) colorFilter.addEventListener('change', update);
  if (sizeFilter) sizeFilter.addEventListener('change', update);
  if (mediumFilter) mediumFilter.addEventListener('change', update);

  bindGalleryClicks(container);
  update();
}

// ============================================================
// 5. MOBILE MENU
// ============================================================
function setupNavToggle() {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('mainNav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  nav.addEventListener('click', event => {
    if (!event.target.closest('a') || !nav.classList.contains('open')) return;
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !nav.classList.contains('open')) return;
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  });
}

// ============================================================
// START
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  setupNavToggle();
  setupLightbox();
  setupFeatured();
  setupArtistsPage();
});