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
  setupEnhancedFeatures();
});

// ============================================================
// ENHANCED GALLERY FEATURES
// ============================================================
const COMPARE_KEY = 'artisanCompareIds';
const COLLECTIONS_KEY = 'artisanWishlistCollections';
const FOLLOW_KEY = 'artisanFollowedArtists';
const REVIEWS_KEY = 'artisanArtworkReviews';
const OFFERS_KEY = 'artisanArtworkOffers';
const REMINDERS_KEY = 'artisanExhibitionReminders';

function readStoredList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch (error) {
    return [];
  }
}

function writeStoredList(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

function enhancedModal(title, content) {
  let modal = document.getElementById('enhancedModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'enhancedModal';
    modal.className = 'enhanced-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = '<button type="button" class="enhanced-modal-close" aria-label="Close">&times;</button><div id="enhancedModalContent"></div>';
    document.body.appendChild(modal);
    modal.querySelector('.enhanced-modal-close').addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', event => {
      if (event.target === modal) modal.classList.remove('open');
    });
  }
  document.getElementById('enhancedModalContent').innerHTML =
    `<h2>${escapeHtml(title)}</h2>${content}`;
  modal.classList.add('open');
  modal.querySelector('.enhanced-modal-close').focus();
}

function shareArtwork(art) {
  const url = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, '')}artwork.html?id=${art.id}`;
  if (navigator.share) {
    navigator.share({ title: art.title, text: `View ${art.title} by ${getArtistName(art.artistKey)} at Artisan Gallery`, url }).catch(() => {});
    return;
  }
  if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
  enhancedModal('Share artwork', `
    <p>Share this link:</p>
    <input class="share-link" type="text" readonly value="${escapeHtml(url)}"
      onclick="this.select()" aria-label="Artwork share link">
    <div class="social-share">
      <a class="btn btn-secondary" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(url)}">WhatsApp</a>
      <a class="btn btn-secondary" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}">Facebook</a>
      <a class="btn btn-secondary" target="_blank" rel="noopener" href="mailto:?subject=${encodeURIComponent(art.title)}&body=${encodeURIComponent(url)}">Email</a>
    </div>`);
}

function toggleCompare(id) {
  let ids = readStoredList(COMPARE_KEY).map(Number);
  if (ids.includes(id)) ids = ids.filter(item => item !== id);
  else if (ids.length < 3) ids.push(id);
  else {
    enhancedModal('Comparison limit', '<p>You can compare up to three artworks at a time.</p>');
    return;
  }
  writeStoredList(COMPARE_KEY, ids);
  updateCompareBar();
}

function updateCompareBar() {
  let bar = document.getElementById('compareBar');
  if (!bar) {
    bar = document.createElement('aside');
    bar.id = 'compareBar';
    bar.className = 'compare-bar';
    document.body.appendChild(bar);
  }
  const ids = readStoredList(COMPARE_KEY).map(Number);
  bar.innerHTML = ids.length
    ? `<strong>${ids.length}/3 selected</strong><button type="button" id="openCompare" class="btn" ${ids.length < 2 ? 'disabled' : ''}>Compare</button><button type="button" id="clearCompare" class="link-btn">Clear</button>`
    : '';
  bar.classList.toggle('open', ids.length > 0);
}

function openComparison() {
  const ids = readStoredList(COMPARE_KEY).map(Number);
  const works = getGalleryArtworks().filter(art => ids.includes(art.id));
  if (works.length < 2) return;
  const rows = [
    ['Artist', art => getArtistName(art.artistKey)],
    ['Medium', art => art.medium || 'Artwork'],
    ['Style', art => art.style || 'Contemporary'],
    ['Colour', art => art.color || 'Not specified'],
    ['Size', art => art.dimensions || 'Not specified'],
    ['Price', art => formatArtworkPrice(art.price)],
    ['Availability', art => art.available === false ? 'Unavailable' : 'Available']
  ];
  enhancedModal('Compare artworks', `
    <div class="comparison-table table-responsive"><table><thead><tr><th>Feature</th>${works.map(art => `<th>${escapeHtml(art.title)}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(row => `<tr><th>${row[0]}</th>${works.map(art => `<td>${escapeHtml(row[1](art))}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>`);
}

function openRoomPreview(art) {
  enhancedModal(`Room preview: ${art.title}`, `
    <div class="room-preview">
      <div class="room-wall">
        <img src="${escapeHtml(art.image)}" alt="${escapeHtml(art.title)}" class="room-artwork">
        <span class="room-sofa"></span>
      </div>
      <div class="preview-controls">
        <label>Wall colour <input id="wallColour" type="color" value="#e8e1d5"></label>
        <label>Artwork width <input id="artWidth" type="range" min="180" max="420" value="260"></label>
      </div>
    </div>
    <p class="prototype-notice">Interactive room preview. Camera/AR support is shown as an optional browser feature.</p>
    ${navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? '<button type="button" class="btn" id="startArPreview">Open camera preview</button><video id="arVideo" autoplay playsinline></video>' : ''}`);

  const wall = document.querySelector('.room-wall');
  const artImg = document.querySelector('.room-artwork');
  document.getElementById('wallColour').addEventListener('input', event => wall.style.background = event.target.value);
  document.getElementById('artWidth').addEventListener('input', event => artImg.style.width = `${event.target.value}px`);
  const camera = document.getElementById('startArPreview');
  if (camera) camera.addEventListener('click', async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      document.getElementById('arVideo').srcObject = stream;
      artImg.style.position = 'absolute';
      artImg.style.width = '35%';
      wall.classList.add('camera-wall');
    } catch (error) {
      enhancedModal('Camera unavailable', '<p>Camera permission was not granted. The scaled room preview is still available.</p>');
    }
  });
}

function setupCollections() {
  const container = document.getElementById('favContainer');
  if (!container) return;
  let panel = document.getElementById('collectionPanel');
  if (!panel) {
    panel = document.createElement('section');
    panel.id = 'collectionPanel';
    panel.className = 'collection-panel';
    container.before(panel);
  }
  const collections = readStoredList(COLLECTIONS_KEY);
  panel.innerHTML = `
    <h2>Wishlist collections</h2>
    <form id="collectionForm" class="inline-form">
      <label class="sr-only" for="collectionName">Collection name</label>
      <input id="collectionName" maxlength="40" required placeholder="e.g. Living Room">
      <button class="btn" type="submit">Create</button>
    </form>
    <div class="collection-list">${collections.map(name => `<button type="button" class="collection-chip" data-name="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join('')}</div>`;
  document.getElementById('collectionForm').addEventListener('submit', event => {
    event.preventDefault();
    const input = document.getElementById('collectionName');
    const name = input.value.trim();
    if (!name) return;
    const collections = readStoredList(COLLECTIONS_KEY);
    if (!collections.includes(name)) {
      collections.push(name);
      writeStoredList(COLLECTIONS_KEY, collections);
    }
    input.value = '';
    setupCollections();
  });
}

function setupRecommendations() {
  const host = document.querySelector('main.container');
  if (!host || !document.getElementById('featuredContainer')) return;
  const favs = getFavs();
  const favouriteWorks = getGalleryArtworks().filter(art => favs.includes(art.id));
  const styles = new Set(favouriteWorks.map(art => art.style).filter(Boolean));
  let recommendations = getGalleryArtworks().filter(art => styles.has(art.style) && !favs.includes(art.id));
  if (!recommendations.length) recommendations = getGalleryArtworks().filter(art => art.featured).slice(0, 3);
  if (!recommendations.length) return;
  const section = document.createElement('section');
  section.innerHTML = `<h2 class="section-title">Recommended for you</h2><div class="grid-layout" id="recommendationContainer"></div>`;
  host.appendChild(section);
  currentList = recommendations;
  renderGallery(document.getElementById('recommendationContainer'), recommendations);
}

function setupFollowButtons() {
  const profile = document.getElementById('artistProfile');
  if (!profile) return;
  const key = new URLSearchParams(window.location.search).get('artist');
  if (!key) return;
  const followed = readStoredList(FOLLOW_KEY).includes(key);
  const heading = profile.querySelector('.artist-profile-card');
  if (!heading) return;
  heading.insertAdjacentHTML('beforeend', `<button type="button" id="followArtist" class="btn btn-secondary" aria-pressed="${followed}">${followed ? 'Following' : 'Follow artist'}</button>`);
  document.getElementById('followArtist').addEventListener('click', event => {
    let ids = readStoredList(FOLLOW_KEY);
    const on = !ids.includes(key);
    ids = on ? ids.concat(key) : ids.filter(item => item !== key);
    writeStoredList(FOLLOW_KEY, ids);
    event.target.setAttribute('aria-pressed', String(on));
    event.target.textContent = on ? 'Following' : 'Follow artist';
  });
}

function setupArtworkExtras() {
  const box = document.getElementById('artworkDetail');
  if (!box) return;
  const id = Number(new URLSearchParams(window.location.search).get('id'));
  const art = getGalleryArtworks().find(item => item.id === id);
  if (!art) return;
  const actionHost = box.querySelector('.detail-info');
  if (!actionHost) return;
  actionHost.insertAdjacentHTML('beforeend', `
    <div class="artwork-feature-actions">
      <button type="button" class="btn btn-secondary share-art" data-id="${art.id}">Share</button>
      <button type="button" class="btn btn-secondary compare-art" data-id="${art.id}">Compare</button>
      <button type="button" class="btn btn-secondary room-preview" data-id="${art.id}">Preview in room</button>
    </div>
    ${art.auctionEnd ? `<section class="auction-panel"><h2>Auction / offer</h2><p id="artCountdown" class="countdown"></p><form id="offerForm" class="inline-form"><label for="offerAmount">Your offer (KES)</label><input id="offerAmount" type="number" min="1" required><button class="btn" type="submit">Submit offer</button></form><p id="offerStatus" class="form-status"></p></section>` : ''}
    <section class="review-panel"><h2>Collector reviews</h2><div id="reviewList"></div><form id="reviewForm" class="review-form"><label for="reviewText">Write a review</label><textarea id="reviewText" required minlength="3" maxlength="500"></textarea><button type="submit" class="btn btn-secondary">Post review</button><p id="reviewStatus" class="form-status"></p></form></section>`);

  renderReviews(art.id);
  document.getElementById('reviewForm').addEventListener('submit', event => {
    event.preventDefault();
    const text = document.getElementById('reviewText').value.trim();
    if (!text) return;
    const reviews = readStoredList(REVIEWS_KEY);
    reviews.unshift({ artworkId: art.id, text, createdAt: new Date().toISOString() });
    writeStoredList(REVIEWS_KEY, reviews);
    document.getElementById('reviewText').value = '';
    document.getElementById('reviewStatus').textContent = 'Review posted in this browser.';
    renderReviews(art.id);
  });
  const offerForm = document.getElementById('offerForm');
  if (offerForm) offerForm.addEventListener('submit', event => {
    event.preventDefault();
    const amount = Number(document.getElementById('offerAmount').value);
    const offers = readStoredList(OFFERS_KEY);
    offers.unshift({ artworkId: art.id, amount, createdAt: new Date().toISOString() });
    writeStoredList(OFFERS_KEY, offers);
    document.getElementById('offerStatus').textContent = `Offer of ${formatArtworkPrice(amount)} saved locally.`;
  });
  if (art.auctionEnd) startCountdown(art.auctionEnd);
}

function renderReviews(artworkId) {
  const list = document.getElementById('reviewList');
  if (!list) return;
  const reviews = readStoredList(REVIEWS_KEY).filter(review => review.artworkId === artworkId);
  list.innerHTML = reviews.length
    ? reviews.map(review => `<blockquote>${escapeHtml(review.text)}</blockquote>`).join('')
    : '<p>No reviews yet. Be the first to share an impression.</p>';
}

function startCountdown(end) {
  const target = new Date(end).getTime();
  const el = document.getElementById('artCountdown');
  if (!el || !Number.isFinite(target)) return;
  function tick() {
    const distance = target - Date.now();
    if (distance <= 0) {
      el.textContent = 'Auction ended';
      return;
    }
    const days = Math.floor(distance / 86400000);
    const hours = Math.floor((distance % 86400000) / 3600000);
    const minutes = Math.floor((distance % 3600000) / 60000);
    el.textContent = `Ends in ${days}d ${hours}h ${minutes}m`;
  }
  tick();
  setInterval(tick, 60000);
}

function setupExhibitionReminders() {
  const body = document.getElementById('exhibitionBody');
  if (!body) return;
  const reminders = readStoredList(REMINDERS_KEY);
  getGalleryExhibitions().forEach(exhibition => {
    const rowName = Array.from(body.querySelectorAll('tr')).find(row =>
      row.textContent.includes(exhibition.name));
    if (!rowName || rowName.querySelector('.exhibition-reminder')) return;
    const actionCell = rowName.insertCell();
    actionCell.innerHTML = `
      <button type="button" class="exhibition-reminder link-btn" data-name="${escapeHtml(exhibition.name)}"
        aria-pressed="${reminders.includes(exhibition.name)}">${reminders.includes(exhibition.name) ? 'Reminder set' : 'Remind me'}</button>
      <a class="text-link" href="booking.html">Book a visit</a>`;
  });
  document.addEventListener('click', event => {
    const reminder = event.target.closest('.exhibition-reminder');
    if (!reminder) return;
    const name = reminder.dataset.name;
    let ids = readStoredList(REMINDERS_KEY);
    const on = !ids.includes(name);
    ids = on ? ids.concat(name) : ids.filter(item => item !== name);
    writeStoredList(REMINDERS_KEY, ids);
    reminder.setAttribute('aria-pressed', String(on));
    reminder.textContent = on ? 'Reminder set' : 'Remind me';
  });
}

function setupAccessibilityTools() {
  if (document.getElementById('accessibilityTools')) return;
  const panel = document.createElement('aside');
  panel.id = 'accessibilityTools';
  panel.className = 'accessibility-tools';
  panel.innerHTML = `
    <button type="button" class="accessibility-toggle" id="accessibilityToggle" aria-expanded="false" aria-controls="accessibilityPanel">Accessibility</button>
    <div id="accessibilityPanel" class="accessibility-panel" hidden>
      <strong>Display</strong>
      <button type="button" data-access="large-text">Large text</button>
      <button type="button" data-access="contrast">High contrast</button>
      <button type="button" data-access="reset">Reset</button>
    </div>`;
  document.body.appendChild(panel);
  const toggle = document.getElementById('accessibilityToggle');
  const options = document.getElementById('accessibilityPanel');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    options.hidden = !open;
  });
  options.addEventListener('click', event => {
    const button = event.target.closest('[data-access]');
    if (!button) return;
    document.body.classList.remove('large-text-mode', 'high-contrast-mode');
    if (button.dataset.access === 'large-text') document.body.classList.add('large-text-mode');
    if (button.dataset.access === 'contrast') document.body.classList.add('high-contrast-mode');
  });
}

function setupLiveChat() {
  if (document.getElementById('galleryChat')) return;
  const chat = document.createElement('aside');
  chat.id = 'galleryChat';
  chat.className = 'gallery-chat';
  chat.innerHTML = `
    <button type="button" id="chatToggle" class="chat-toggle" aria-expanded="false" aria-controls="chatPanel">Curator chat</button>
    <div id="chatPanel" class="chat-panel" hidden>
      <div id="chatMessages" class="chat-messages" aria-live="polite"><p><strong>Curator:</strong> Hello! Ask me about artists, artworks, or exhibition dates.</p></div>
      <form id="chatForm" class="chat-form"><label class="sr-only" for="chatInput">Message</label><input id="chatInput" required maxlength="300" placeholder="Type a message"><button type="submit" class="btn">Send</button></form>
    </div>`;
  document.body.appendChild(chat);
  document.getElementById('chatToggle').addEventListener('click', event => {
    const open = event.currentTarget.getAttribute('aria-expanded') !== 'true';
    event.currentTarget.setAttribute('aria-expanded', String(open));
    document.getElementById('chatPanel').hidden = !open;
  });
  document.getElementById('chatForm').addEventListener('submit', event => {
    event.preventDefault();
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    if (!message) return;
    const messages = document.getElementById('chatMessages');
    messages.insertAdjacentHTML('beforeend', `<p><strong>You:</strong> ${escapeHtml(message)}</p><p><strong>Curator:</strong> Thanks for your message. A local demo response: explore the artwork detail page or exhibition calendar for more information.</p>`);
    input.value = '';
  });
}

function setupEnhancedFeatures() {
  setupCollections();
  setupRecommendations();
  setupFollowButtons();
  setupArtworkExtras();
  setupExhibitionReminders();
  setupAccessibilityTools();
  setupLiveChat();
  updateCompareBar();

  document.addEventListener('click', event => {
    const share = event.target.closest('.share-art');
    if (share) {
      const art = getGalleryArtworks().find(item => item.id === Number(share.dataset.id));
      if (art) shareArtwork(art);
    }
    const compare = event.target.closest('.compare-art');
    if (compare) toggleCompare(Number(compare.dataset.id));
    const preview = event.target.closest('.room-preview');
    if (preview) {
      const art = getGalleryArtworks().find(item => item.id === Number(preview.dataset.id));
      if (art) openRoomPreview(art);
    }
  });

  document.addEventListener('click', event => {
    if (event.target.closest('#openCompare')) openComparison();
    if (event.target.closest('#clearCompare')) {
      writeStoredList(COMPARE_KEY, []);
      updateCompareBar();
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const modal = document.getElementById('enhancedModal');
      if (modal) modal.classList.remove('open');
    }
  });
}