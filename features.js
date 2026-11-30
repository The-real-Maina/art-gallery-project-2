// ============================================================
// FEATURES: dark mode, favourites, artwork detail, exhibitions
// Load after script.js (and after data.js on pages that use artworks).
// ============================================================

// ---------- 1. DARK MODE ----------
function setupTheme() {
  const btn = document.getElementById('themeToggle');
  if (!btn) return;

  function paint() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    btn.textContent = dark ? 'Light mode' : 'Dark mode';
    btn.setAttribute('aria-pressed', String(dark));
  }

  btn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('artisanTheme', next); } catch (e) { /* storage blocked */ }
    paint();
  });

  paint();
}

// ---------- 2. FAVOURITES (saved in this browser) ----------
const FAV_KEY = 'artisanFavourites';

function currentFavouritesKey() {
  const account = typeof getCurrentAccount === 'function' ? getCurrentAccount() : null;
  return account ? `${FAV_KEY}:${account.id}` : FAV_KEY;
}

function getFavs() {
  try {
    const favs = JSON.parse(localStorage.getItem(currentFavouritesKey()) || '[]');
    return Array.isArray(favs) ? favs : [];
  } catch (e) {
    return [];
  }
}

function isFav(id) {
  return getFavs().includes(id);
}

function canFavouriteArtworks() {
  const account = typeof getCurrentAccount === 'function' ? getCurrentAccount() : null;
  return !account || (typeof hasPermission === 'function' && hasPermission('artworks:favourite'));
}

// Adds or removes an artwork and returns whether it is now a favourite
function toggleFav(id) {
  if (!canFavouriteArtworks()) return false;
  let favs = getFavs();
  const on = !favs.includes(id);
  favs = on ? favs.concat(id) : favs.filter(f => f !== id);
  try { localStorage.setItem(currentFavouritesKey(), JSON.stringify(favs)); } catch (e) { /* storage blocked */ }
  return on;
}

function favInner(on, withLabel) {
  return `<span aria-hidden="true">${on ? '&#9829;' : '&#9825;'}</span>` +
    (withLabel ? (on ? ' Saved' : ' Save to favourites') : '');
}

function favButtonHtml(art, withLabel) {
  if (!canFavouriteArtworks()) return '';
  const on = isFav(art.id);
  return `<button type="button" class="fav-btn${withLabel ? ' fav-btn--label' : ''}"
    data-id="${art.id}" data-label="${withLabel ? 1 : 0}" aria-pressed="${on}"
    aria-label="Favourite: ${escapeHtml(art.title)}">${favInner(on, withLabel)}</button>`;
}

function setupFavButtons() {
  document.addEventListener('click', e => {
    const btn = e.target.closest('.fav-btn');
    if (!btn || !canFavouriteArtworks()) return;

    const id = Number(btn.dataset.id);
    const on = toggleFav(id);

    document.querySelectorAll(`.fav-btn[data-id="${id}"]`).forEach(b => {
      b.setAttribute('aria-pressed', String(on));
      b.innerHTML = favInner(on, b.dataset.label === '1');
    });

    if (document.getElementById('favContainer')) renderFavourites();
  });
}

function renderFavourites() {
  const container = document.getElementById('favContainer');
  const count = document.getElementById('favCount');
  if (!container) return;

  const list = getGalleryArtworks().filter(a => isFav(a.id));
  currentList = list;

  if (!canFavouriteArtworks()) {
    container.innerHTML = '<p class="empty-state">Favourites are not available for this role.</p>';
    count.textContent = '';
    return;
  }

  if (list.length === 0) {
    container.innerHTML = '<p class="empty-state">You have not saved any artworks yet. ' +
      'Browse the <a href="artists.html">artists page</a> and tap the heart on a piece you like.</p>';
    count.textContent = '';
    return;
  }

  renderGallery(container, list);
  count.textContent = `${list.length} saved artwork${list.length === 1 ? '' : 's'}`;
}

function setupFavouritesPage() {
  const container = document.getElementById('favContainer');
  if (!container) return;
  bindGalleryClicks(container);
  renderFavourites();
}

// ---------- 3. EXHIBITIONS (dates and status badges) ----------
function shortDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function exhibitionStatus(ex) {
  const today = todayString();
  if (today < ex.start) return { label: 'Opening soon', cls: 'soon' };
  if (today > ex.end) return { label: 'Ended', cls: 'ended' };
  return { label: 'On now', cls: 'now' };
}

function setupExhibitions() {
  const body = document.getElementById('exhibitionBody');
  if (!body) return;

  const search = document.getElementById('exhibitionSearch');
  const monthInput = document.getElementById('calendarMonth');
  const monthLabel = document.getElementById('calendarMonthLabel');
  const monthDate = new Date();
  monthInput.value = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;

  function visibleExhibitions() {
    const query = search.value.trim().toLowerCase();
    const month = monthInput.value;
    return getGalleryExhibitions().filter(ex => {
      const monthMatches = !month || ex.start.slice(0, 7) === month || ex.end.slice(0, 7) === month ||
        (ex.start < `${month}-01` && ex.end >= `${month}-01`);
      const queryMatches = !query ||
        `${ex.name} ${getArtistName(ex.artistKey)} ${ex.location}`.toLowerCase().includes(query);
      return monthMatches && queryMatches;
    });
  }

  function renderCalendar(exhibitions) {
    const [year, month] = monthInput.value.split('-').map(Number);
    if (!year || !month) return;
    const firstDay = new Date(year, month - 1, 1).getDay();
    const dayCount = new Date(year, month, 0).getDate();
    const grid = document.getElementById('exhibitionCalendar');
    const monthName = new Date(year, month - 1, 1).toLocaleDateString('en', { month: 'long', year: 'numeric' });
    monthLabel.textContent = monthName;
    const headers = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      .map(day => `<span class="calendar-weekday" role="columnheader">${day}</span>`).join('');
    let days = '';
    for (let blank = 0; blank < firstDay; blank++) {
      days += '<span class="calendar-day calendar-day--empty" role="gridcell" aria-hidden="true"></span>';
    }
    for (let day = 1; day <= dayCount; day++) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const monthStart = `${year}-${String(month).padStart(2, '0')}-01`;
      const continuesFromPreviousMonth = day === 1;
      const events = exhibitions.filter(ex =>
        ex.start === iso || (continuesFromPreviousMonth && ex.start < monthStart && ex.end >= monthStart)
      );
      days += `<div class="calendar-day" role="gridcell" aria-label="${monthName} ${day}"><span class="calendar-date">${day}</span>
        ${events.map(ex => {
          const endLabel = new Date(`${ex.end}T00:00:00`).toLocaleDateString('en', { day: 'numeric', month: 'short' });
          const title = ex.start < monthStart ? `Continuing: ${ex.name}` : ex.name;
          return `<a class="calendar-event" href="${artworkHrefForExhibition(ex)}" title="${escapeHtml(title)}">${escapeHtml(ex.name)} · until ${escapeHtml(endLabel)}</a>`;
        }).join('')}
      </div>`;
    }
    grid.innerHTML = headers + days;
  }

  function artworkHrefForExhibition(ex) {
    const art = getGalleryArtworks().find(item => item.title === ex.name);
    return art ? `artwork.html?id=${encodeURIComponent(art.id)}` : 'artists.html';
  }

  function render() {
    if (!monthInput.value) {
      const now = new Date();
      monthInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }
    const exhibitions = visibleExhibitions();
    body.innerHTML = exhibitions.map(ex => {
    const status = exhibitionStatus(ex);
    const art = getGalleryArtworks().find(a => a.title === ex.name);
    const name = art
      ? `<a href="artwork.html?id=${art.id}">${escapeHtml(ex.name)}</a>`
      : escapeHtml(ex.name);

    return `<tr>
      <td>${name}</td>
      <td>${escapeHtml(getArtistName(ex.artistKey))}</td>
      <td>${shortDate(ex.start)} to ${shortDate(ex.end)}</td>
      <td>${escapeHtml(ex.location)}</td>
      <td><span class="badge badge-${status.cls}">${status.label}</span></td>
    </tr>`;
  }).join('');
    renderCalendar(exhibitions);
  }

  search.addEventListener('input', render);
  monthInput.addEventListener('change', render);
  document.getElementById('calendarPrevious').addEventListener('click', () => {
    const [year, month] = monthInput.value.split('-').map(Number);
    const previous = new Date(year, month - 2, 1);
    monthInput.value = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, '0')}`;
    render();
  });
  document.getElementById('calendarNext').addEventListener('click', () => {
    const [year, month] = monthInput.value.split('-').map(Number);
    const next = new Date(year, month, 1);
    monthInput.value = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
    render();
  });
  render();
}

// ---------- 4. ARTWORK DETAIL PAGE (artwork.html?id=2) ----------
function setupArtworkPage() {
  const box = document.getElementById('artworkDetail');
  if (!box) return;

  const id = Number(new URLSearchParams(window.location.search).get('id'));
  const artworks = getGalleryArtworks();
  const art = artworks.find(a => a.id === id);

  if (!art) {
    box.innerHTML = '<p class="empty-state">We could not find that artwork. ' +
      '<a href="artists.html">Browse all artworks</a>.</p>';
    return;
  }

  const artist = getArtistName(art.artistKey);
  const ex = getGalleryExhibitions().find(e => e.name === art.title);
  const others = artworks.filter(a => a.artistKey === art.artistKey && a.id !== art.id);
  document.title = `${art.title} | Artisan Gallery`;

  let showLine = '';
  if (ex) {
    const status = exhibitionStatus(ex);
    showLine = `<p class="detail-show">Exhibited in the ${escapeHtml(ex.location)},
      ${shortDate(ex.start)} to ${shortDate(ex.end)}
      <span class="badge badge-${status.cls}">${status.label}</span></p>`;
  }

  box.innerHTML = `
    <a class="back-link" href="artists.html">Back to all artworks</a>
    <div class="detail">
      <img class="detail-img" src="${escapeHtml(art.image.replace('w=500', 'w=1000'))}"
           alt="${escapeHtml(art.title)} by ${escapeHtml(artist)}">
      <div class="detail-info">
        <h1>${escapeHtml(art.title)}</h1>
        <p class="detail-artist">By <a href="artist-profile.html?artist=${encodeURIComponent(art.artistKey)}">${escapeHtml(artist)}</a></p>
        <p>${escapeHtml(art.medium || 'Artwork')}</p>
        <p>${escapeHtml(art.description || 'A work from the Artisan Gallery collection.')}</p>
        <p class="art-price">${escapeHtml(formatArtworkPrice(art.price))}</p>
        <p><span class="badge ${art.available === false ? 'badge-ended' : 'badge-now'}">${art.available === false ? 'Currently unavailable' : 'Available to enquire'}</span></p>
        ${showLine}
        ${favButtonHtml(art, true)}
        <p><a class="btn" href="booking.html">Book a visit</a></p>
        <section class="inquiry-panel">
          <h2>Ask about this artwork</h2>
          <p>Send an enquiry to the gallery about availability or a potential purchase. No payment is taken.</p>
          <form id="artInquiryForm" class="auth-form">
            <div class="form-group"><label for="inquiryName">Your name</label><input id="inquiryName" name="name" required minlength="2"></div>
            <div class="form-group"><label for="inquiryEmail">Email address</label><input id="inquiryEmail" name="email" type="email" required></div>
            <div class="form-group"><label for="inquiryMessage">Message</label><textarea id="inquiryMessage" name="message" rows="3" maxlength="500" placeholder="I would like to know more about this work." required></textarea></div>
            <button type="submit" class="btn">${art.available === false ? 'Ask about availability' : 'Send enquiry'}</button>
            <p class="form-status" id="inquiryStatus" aria-live="polite"></p>
          </form>
        </section>
      </div>
    </div>
    ${others.length ? `<h2 class="section-title">More by ${escapeHtml(artist)}</h2>
      <div class="grid-layout" id="moreContainer"></div>` : ''}`;

  if (others.length) renderGallery(document.getElementById('moreContainer'), others);
  setupArtworkInquiry(art);
}

function setupArtworkInquiry(art) {
  const form = document.getElementById('artInquiryForm');
  if (!form) return;

  const account = typeof getCurrentAccount === 'function' ? getCurrentAccount() : null;
  if (account) {
    document.getElementById('inquiryName').value = account.name;
    document.getElementById('inquiryEmail').value = account.email;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const status = document.getElementById('inquiryStatus');
    const inquiry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      artworkId: art.id,
      artworkTitle: art.title,
      accountId: account ? account.id : null,
      name: document.getElementById('inquiryName').value.trim(),
      email: document.getElementById('inquiryEmail').value.trim(),
      message: document.getElementById('inquiryMessage').value.trim(),
      createdAt: new Date().toISOString(),
      status: 'New'
    };

    try {
      const inquiries = JSON.parse(localStorage.getItem('artisanArtworkInquiries') || '[]');
      if (!Array.isArray(inquiries)) throw new Error('Inquiry data is invalid.');
      inquiries.unshift(inquiry);
      localStorage.setItem('artisanArtworkInquiries', JSON.stringify(inquiries));
    } catch (error) {
      status.textContent = 'Could not save your enquiry in this browser.';
      return;
    }

    form.reset();
    status.textContent = 'Enquiry saved in this browser. The gallery has not been notified.';
  });
}

function setupArtistProfile() {
  const container = document.getElementById('artistProfile');
  if (!container) return;

  const key = new URLSearchParams(window.location.search).get('artist');
  const artist = getGalleryArtist(key);
  if (!artist) {
    container.innerHTML = '<p class="empty-state">We could not find this artist. <a href="artists.html">Browse the collection</a>.</p>';
    return;
  }

  const works = getGalleryArtworks().filter(art => art.artistKey === artist.key);
  document.title = `${artist.name} | Artisan Gallery`;
  container.innerHTML = `
    <a class="back-link" href="artists.html">Back to the collection</a>
    <section class="artist-profile-card">
      <p class="eyebrow">FEATURED ARTIST</p>
      <h1>${escapeHtml(artist.name)}</h1>
      <p class="detail-artist">${escapeHtml(artist.location || 'Artisan Gallery')}</p>
      <p><strong>Focus:</strong> ${escapeHtml(artist.medium || 'Visual arts')}</p>
      <p>${escapeHtml(artist.bio || 'Discover selected works by this gallery artist.')}</p>
    </section>
    <h2 class="section-title">Works by ${escapeHtml(artist.name)}</h2>
    <div class="grid-layout" id="artistWorks"></div>`;
  const worksContainer = document.getElementById('artistWorks');
  if (works.length) {
    renderGallery(worksContainer, works);
    bindGalleryClicks(worksContainer);
  } else {
    worksContainer.innerHTML = '<p class="empty-state">There are no works listed for this artist yet.</p>';
  }
}

// ---------- START ----------
document.addEventListener('DOMContentLoaded', () => {
  setupTheme();
  if (typeof ARTWORKS === 'undefined') return; // pages without artwork data stop here
  setupFavButtons();
  setupFavouritesPage();
  setupExhibitions();
  setupArtworkPage();
  setupArtistProfile();
});