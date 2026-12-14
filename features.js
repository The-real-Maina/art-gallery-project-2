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
    const reminded = readStoredList(REMINDERS_KEY).includes(ex.name);

    return `<tr>
      <td>${name}</td>
      <td>${escapeHtml(getArtistName(ex.artistKey))}</td>
      <td>${shortDate(ex.start)} to ${shortDate(ex.end)}</td>
      <td>${escapeHtml(ex.location)}</td>
      <td><span class="badge badge-${status.cls}">${status.label}</span></td>
      <td><button type="button" class="exhibition-reminder link-btn" data-name="${escapeHtml(ex.name)}"
        aria-pressed="${reminded}">${reminded ? 'Reminder set' : 'Remind me'}</button>
        <button type="button" class="download-ics link-btn" data-name="${escapeHtml(ex.name)}">Add to calendar</button>
        <a class="text-link" href="booking.html">Book a visit</a></td>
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
  const roster = document.getElementById('artistRoster');
  let followedPanel = null;
  if (roster) {
    followedPanel = document.createElement('section');
    followedPanel.className = 'followed-artists-panel';
    followedPanel.setAttribute('aria-live', 'polite');
    roster.before(followedPanel);
  }

  if (profile) {
    const key = new URLSearchParams(window.location.search).get('artist');
    const heading = profile.querySelector('.artist-profile-card');
    if (key && heading) {
      heading.insertAdjacentHTML('beforeend', `<button type="button" class="btn btn-secondary follow-artist-button" data-follow-artist="${escapeHtml(key)}" aria-pressed="false">Follow artist</button>`);
    }
  }

  function renderFollowedArtists() {
    const validKeys = new Set(getGalleryArtists().map(artist => artist.key));
    const followed = readStoredList(FOLLOW_KEY).filter(key => validKeys.has(key));
    document.querySelectorAll('.follow-artist-button').forEach(button => {
      const on = followed.includes(button.dataset.followArtist);
      button.setAttribute('aria-pressed', String(on));
      button.textContent = on ? 'Following' : 'Follow artist';
    });
    if (!followedPanel) return;
    const artists = getGalleryArtists().filter(artist => followed.includes(artist.key));
    followedPanel.innerHTML = `<h2>Artists you follow</h2>${artists.length
      ? `<ul class="followed-artist-list">${artists.map(artist => {
        const shows = getGalleryExhibitions()
          .filter(exhibition => exhibition.artistKey === artist.key && exhibition.end >= todayString())
          .sort((a, b) => a.start.localeCompare(b.start));
        return `<li>
          <div><a href="artist-profile.html?artist=${encodeURIComponent(artist.key)}">${escapeHtml(artist.name)}</a>
            ${shows.length ? `<ul>${shows.map(show => `<li>${escapeHtml(show.name)} — ${escapeHtml(shortDate(show.start))} to ${escapeHtml(shortDate(show.end))}, ${escapeHtml(show.location)}</li>`).join('')}</ul>` : '<p>No upcoming exhibitions listed.</p>'}
          </div>
          <button type="button" class="link-btn" data-follow-artist="${escapeHtml(artist.key)}">Unfollow</button>
        </li>`;
      }).join('')}</ul>`
      : '<p>No followed artists yet. Follow an artist to keep their upcoming exhibitions here.</p>'}`;
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-follow-artist]');
    if (!button) return;
    const key = button.dataset.followArtist;
    const followed = readStoredList(FOLLOW_KEY);
    const updated = followed.includes(key)
      ? followed.filter(item => item !== key)
      : followed.concat(key);
    if (!writeStoredList(FOLLOW_KEY, updated)) {
      button.textContent = 'Could not save follow';
      return;
    }
    renderFollowedArtists();
  });
  renderFollowedArtists();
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
      <button type="button" class="btn btn-secondary qr-art" data-id="${art.id}">QR label</button>
    </div>
    ${renderArtworkTimeline(art)}
    ${renderArtworkSizeVisualizer(art)}
    <section class="review-panel artwork-notes">
      <h2>My private notes</h2>
      <label for="artworkNote">Notes saved only in this browser</label>
      <textarea id="artworkNote" maxlength="1000" rows="4">${escapeHtml(getArtworkNote(art.id))}</textarea>
      <button type="button" id="saveArtworkNote" class="btn btn-secondary">Save note</button>
      <p id="artworkNoteStatus" class="form-status" aria-live="polite"></p>
    </section>
    ${art.auctionEnd ? `<section class="auction-panel"><h2>Auction / offer</h2><p id="artCountdown" class="countdown"></p><form id="offerForm" class="inline-form"><label for="offerAmount">Your offer (KES)</label><input id="offerAmount" type="number" min="1" required><button class="btn" type="submit">Submit offer</button></form><p id="offerStatus" class="form-status"></p></section>` : ''}
    <section class="review-panel"><h2>Collector reviews</h2><div id="reviewList"></div><form id="reviewForm" class="review-form"><label for="reviewText">Write a review</label><textarea id="reviewText" required minlength="3" maxlength="500"></textarea><button type="submit" class="btn btn-secondary">Post review</button><p id="reviewStatus" class="form-status"></p></form></section>`);

  renderReviews(art.id);
  document.getElementById('saveArtworkNote').addEventListener('click', () => {
    const notes = readStoredObject('artisanArtworkNotes');
    notes[String(art.id)] = document.getElementById('artworkNote').value.trim();
    if (writeStoredObject('artisanArtworkNotes', notes)) {
      document.getElementById('artworkNoteStatus').textContent = 'Note saved in this browser.';
    } else {
      document.getElementById('artworkNoteStatus').textContent = 'Could not save your note. Check browser storage settings.';
    }
  });
  const scaleInput = document.getElementById('sizeScale');
  if (scaleInput) {
    scaleInput.addEventListener('input', () => {
      const factor = Number(scaleInput.value);
      const visual = document.querySelector('.size-artwork');
      visual.style.width = `${Math.min(Number(scaleInput.dataset.width) * 2 * factor, 420)}px`;
      visual.style.height = `${Math.min(Number(scaleInput.dataset.height) * 2 * factor, 300)}px`;
      document.getElementById('sizeScaleOutput').textContent = `${factor.toFixed(1)}×`;
    });
  }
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
  document.addEventListener('click', event => {
    const reminder = event.target.closest('.exhibition-reminder');
    if (reminder) {
      const name = reminder.dataset.name;
      let ids = readStoredList(REMINDERS_KEY);
      const on = !ids.includes(name);
      ids = on ? ids.concat(name) : ids.filter(item => item !== name);
      writeStoredList(REMINDERS_KEY, ids);
      reminder.setAttribute('aria-pressed', String(on));
      reminder.textContent = on ? 'Reminder set' : 'Remind me';
    }
    const calendarButton = event.target.closest('.download-ics');
    if (calendarButton) {
      const exhibition = getGalleryExhibitions().find(item => item.name === calendarButton.dataset.name);
      if (exhibition) addExhibitionCalendarFile(exhibition);
    }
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
  setupRecentArtworks();
  setupHomeShowcases();
  setupStyleQuiz();
  setupSlideshow();
  setupCatalogPrinting();
  setupFavouritesTools();
  setupGalleryWallPlanner();
  setupExhibitionExtras();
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
    const qr = event.target.closest('.qr-art');
    if (qr) {
      const art = getGalleryArtworks().find(item => item.id === Number(qr.dataset.id));
      if (art) openArtworkQrLabel(art);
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

const RECENT_ART_KEY = 'artisanRecentlyViewed';
const ARTWORK_NOTES_KEY = 'artisanArtworkNotes';
const WALL_PLAN_KEY = 'artisanGalleryWallPlan';

function readStoredObject(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch (error) {
    return {};
  }
}

function writeStoredObject(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

function getArtworkNote(id) {
  const notes = readStoredObject(ARTWORK_NOTES_KEY);
  return typeof notes[String(id)] === 'string' ? notes[String(id)] : '';
}

function featureGallery(container, artworks) {
  if (!container) return;
  container._galleryArtworks = artworks;
  currentList = artworks;
  renderGallery(container, artworks);
  if (container.dataset.galleryBound) return;
  container.dataset.galleryBound = 'true';
  container.addEventListener('click', event => {
    const image = event.target.closest('img[data-index]');
    if (!image) return;
    currentList = container._galleryArtworks || [];
    openLightbox(Number(image.dataset.index));
  });
  container.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('img[data-index]')) {
      event.preventDefault();
      currentList = container._galleryArtworks || [];
      openLightbox(Number(event.target.dataset.index));
    }
  });
}

function setupRecentArtworks() {
  const detail = document.getElementById('artworkDetail');
  if (detail) {
    const id = Number(new URLSearchParams(window.location.search).get('id'));
    if (getGalleryArtworks().some(art => art.id === id)) {
      const recent = readStoredList(RECENT_ART_KEY).map(Number).filter(value => value !== id);
      recent.unshift(id);
      writeStoredList(RECENT_ART_KEY, recent.slice(0, 8));
    }
  }

  const main = document.querySelector('main.container');
  if (!main || document.getElementById('featuredContainer') || document.getElementById('artworkDetail')) return;
  const ids = readStoredList(RECENT_ART_KEY).map(Number);
  const recent = ids.map(id => getGalleryArtworks().find(art => art.id === id)).filter(Boolean);
  if (!recent.length) return;
  const section = document.createElement('section');
  section.innerHTML = '<h2 class="section-title">Recently viewed</h2><div class="grid-layout" id="recentArtworkGrid"></div>';
  main.appendChild(section);
  featureGallery(document.getElementById('recentArtworkGrid'), recent);
}

function setupHomeShowcases() {
  const main = document.querySelector('main.container');
  if (!main || !document.getElementById('featuredContainer')) return;

  const artworks = getGalleryArtworks();
  if (artworks.length) {
    const day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
    const daily = artworks[day % artworks.length];
    const dailySection = document.createElement('section');
    dailySection.className = 'daily-artwork';
    dailySection.innerHTML = `<h2 class="section-title">Artwork of the day</h2><div class="grid-layout" id="dailyArtworkGrid"></div>`;
    main.appendChild(dailySection);
    featureGallery(document.getElementById('dailyArtworkGrid'), [daily]);
  }

  const trailSection = document.createElement('section');
  trailSection.className = 'curated-trails';
  trailSection.innerHTML = `
    <h2 class="section-title">Curated art trails</h2>
    <p>Explore a small selection arranged around a theme.</p>
    <div class="trail-buttons">
      <button type="button" class="btn btn-secondary" data-trail="colour">Colour stories</button>
      <button type="button" class="btn btn-secondary" data-trail="quiet">Quiet and minimal</button>
      <button type="button" class="btn btn-secondary" data-trail="kenyan">Contemporary Kenyan art</button>
    </div>
    <div class="grid-layout" id="trailArtworkGrid"></div>`;
  main.appendChild(trailSection);
  trailSection.addEventListener('click', event => {
    const button = event.target.closest('[data-trail]');
    if (!button) return;
    const allWorks = getGalleryArtworks();
    const trails = {
      colour: allWorks.filter(art => ['Multicolour', 'Orange', 'Red'].includes(art.color)),
      quiet: allWorks.filter(art => art.style === 'Minimalist' || /still|quiet/i.test(art.title)),
      kenyan: allWorks.filter(art => getGalleryArtist(art.artistKey)?.location?.includes('Kenya'))
    };
    featureGallery(document.getElementById('trailArtworkGrid'), trails[button.dataset.trail] || []);
  });
}

function setupStyleQuiz() {
  const main = document.querySelector('main.container');
  if (!main || !document.getElementById('featuredContainer')) return;
  const section = document.createElement('section');
  section.className = 'style-quiz';
  section.innerHTML = `
    <h2 class="section-title">Find your art style</h2>
    <form id="artStyleQuiz" class="inline-form">
      <label for="quizMood">What are you drawn to?</label>
      <select id="quizMood">
        <option value="colour">Bold colour</option>
        <option value="calm">Calm, simple scenes</option>
        <option value="modern">Modern forms</option>
      </select>
      <button class="btn btn-secondary" type="submit">Show my matches</button>
    </form>
    <div class="grid-layout" id="quizArtworkGrid"></div>`;
  main.appendChild(section);
  document.getElementById('artStyleQuiz').addEventListener('submit', event => {
    event.preventDefault();
    const mood = document.getElementById('quizMood').value;
    const matches = getGalleryArtworks().filter(art => {
      if (mood === 'colour') return ['Multicolour', 'Orange', 'Red'].includes(art.color);
      if (mood === 'calm') return art.style === 'Minimalist' || /still|quiet/i.test(art.title);
      return art.style === 'Modern' || /modern|perspective/i.test(art.title);
    });
    featureGallery(document.getElementById('quizArtworkGrid'), matches);
  });
}

function setupSlideshow() {
  const main = document.querySelector('main.container');
  if (!main || !document.getElementById('featuredContainer')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'startGallerySlideshow';
  button.className = 'btn btn-secondary slideshow-start';
  button.textContent = 'Start full-screen slideshow';
  main.insertBefore(button, document.getElementById('featuredContainer').parentElement);

  button.addEventListener('click', () => {
    const works = getGalleryArtworks();
    if (!works.length) return;
    let index = 0;
    let timer = null;
    const overlay = document.createElement('div');
    overlay.className = 'slideshow-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
      <button type="button" class="slideshow-close" aria-label="Close slideshow">&times;</button>
      <button type="button" class="slideshow-prev" aria-label="Previous artwork">&lsaquo;</button>
      <figure><img alt=""><figcaption></figcaption></figure>
      <button type="button" class="slideshow-next" aria-label="Next artwork">&rsaquo;</button>
      <button type="button" class="slideshow-play">Pause</button>`;
    document.body.appendChild(overlay);
    const image = overlay.querySelector('img');
    const caption = overlay.querySelector('figcaption');
    const display = () => {
      const art = works[index];
      image.src = art.image.replace('w=500', 'w=1400');
      image.alt = `${art.title} by ${getArtistName(art.artistKey)}`;
      caption.textContent = `${art.title} — ${getArtistName(art.artistKey)}`;
    };
    const close = () => {
      window.clearInterval(timer);
      overlay.remove();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
    overlay.querySelector('.slideshow-close').addEventListener('click', close);
    overlay.querySelector('.slideshow-prev').addEventListener('click', () => {
      index = (index - 1 + works.length) % works.length;
      display();
    });
    overlay.querySelector('.slideshow-next').addEventListener('click', () => {
      index = (index + 1) % works.length;
      display();
    });
    overlay.querySelector('.slideshow-play').addEventListener('click', event => {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
        event.currentTarget.textContent = 'Play';
      } else {
        timer = window.setInterval(() => {
          index = (index + 1) % works.length;
          display();
        }, 5000);
        event.currentTarget.textContent = 'Pause';
      }
    });
    overlay.addEventListener('keydown', event => {
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowRight') overlay.querySelector('.slideshow-next').click();
      if (event.key === 'ArrowLeft') overlay.querySelector('.slideshow-prev').click();
    });
    display();
    timer = window.setInterval(() => {
      index = (index + 1) % works.length;
      display();
    }, 5000);
    overlay.querySelector('.slideshow-close').focus();
    if (overlay.requestFullscreen) overlay.requestFullscreen().catch(() => {});
  });
}

function setupCatalogPrinting() {
  const button = document.getElementById('printCatalog');
  if (!button) return;
  button.addEventListener('click', () => {
    let catalog = document.getElementById('printCatalogContent');
    if (!catalog) {
      catalog = document.createElement('section');
      catalog.id = 'printCatalogContent';
      catalog.className = 'print-catalog-content';
      document.body.appendChild(catalog);
    }
    const works = Array.from(document.querySelectorAll('#artworkContainer .art-card')).map(card => {
      const link = card.querySelector('h3 a');
      const artistLink = card.querySelector('p a');
      const image = card.querySelector('img');
      return { title: link?.textContent || '', href: link?.getAttribute('href') || '#',
        artist: artistLink?.textContent || '', image: image?.src || '' };
    });
    catalog.innerHTML = `<h1>Artisan Gallery — Collection</h1><div class="print-catalog-grid">${works.map(work => `
      <article><img src="${escapeHtml(work.image)}" alt=""><h2><a href="${escapeHtml(work.href)}">${escapeHtml(work.title)}</a></h2>
      <p>By ${escapeHtml(work.artist)}</p></article>`).join('')}</div>`;
    document.body.classList.add('print-catalog-mode');
    window.addEventListener('afterprint', () => document.body.classList.remove('print-catalog-mode'), { once: true });
    window.print();
  });
}

function setupFavouritesTools() {
  const container = document.getElementById('favContainer');
  if (!container) return;
  const panel = document.createElement('section');
  panel.className = 'favourites-tools';
  panel.innerHTML = `
    <button type="button" class="btn btn-secondary" id="exportFavourites">Export favourites</button>
    <label class="btn btn-secondary import-favourites" for="importFavouritesFile">Import favourites</label>
    <input id="importFavouritesFile" type="file" accept="application/json,.json" hidden>
    <p class="form-status" id="favouritesFileStatus" aria-live="polite"></p>`;
  container.before(panel);
  document.getElementById('exportFavourites').addEventListener('click', () => {
    const payload = JSON.stringify({ version: 1, artworkIds: getFavs() }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'artisan-gallery-favourites.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  document.getElementById('importFavouritesFile').addEventListener('change', async event => {
    const file = event.target.files[0];
    const status = document.getElementById('favouritesFileStatus');
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const ids = Array.isArray(parsed) ? parsed : parsed.artworkIds;
      if (!Array.isArray(ids) || !ids.every(id => Number.isInteger(Number(id)))) {
        throw new Error('The file must contain an artworkIds list.');
      }
      const availableIds = new Set(getGalleryArtworks().map(art => art.id));
      const validIds = Array.from(new Set(ids.map(Number))).filter(id => availableIds.has(id));
      localStorage.setItem(currentFavouritesKey(), JSON.stringify(validIds));
      renderFavourites();
      status.textContent = `Imported ${validIds.length} favourite${validIds.length === 1 ? '' : 's'}.`;
    } catch (error) {
      status.textContent = `Could not import favourites: ${error.message}`;
    } finally {
      event.target.value = '';
    }
  });
}

function setupGalleryWallPlanner() {
  const favs = document.getElementById('favContainer');
  if (!favs) return;
  const section = document.createElement('section');
  section.className = 'wall-planner-section';
  section.innerHTML = `
    <h2 class="section-title">Gallery wall planner</h2>
    <p>Choose an artwork to place on your wall. Drag artworks to arrange them; layout is saved in this browser.</p>
    <div class="wall-planner-toolbar"><label for="wallArtSelect">Favourite artwork</label><select id="wallArtSelect"></select>
      <button type="button" id="addWallArt" class="btn btn-secondary">Add to wall</button>
      <button type="button" id="clearWallPlan" class="link-btn">Clear layout</button></div>
    <div id="galleryWall" class="gallery-wall" aria-label="Draggable gallery wall layout"></div>`;
  favs.after(section);
  const select = document.getElementById('wallArtSelect');
  const wall = document.getElementById('galleryWall');
  const favoriteWorks = getGalleryArtworks().filter(art => getFavs().includes(art.id));
  select.innerHTML = favoriteWorks.map(art => `<option value="${art.id}">${escapeHtml(art.title)}</option>`).join('');
  const saved = readStoredObject(WALL_PLAN_KEY);
  Object.keys(saved).forEach(id => addWallArtwork(wall, favoriteWorks, Number(id), saved[id]));
  document.getElementById('addWallArt').addEventListener('click', () => {
    const id = Number(select.value);
    if (!id || wall.querySelector(`[data-wall-id="${id}"]`)) return;
    addWallArtwork(wall, favoriteWorks, id, null);
    saveWallPlan(wall);
  });
  document.getElementById('clearWallPlan').addEventListener('click', () => {
    wall.replaceChildren();
    writeStoredObject(WALL_PLAN_KEY, {});
  });
  wall.addEventListener('dragover', event => event.preventDefault());
  wall.addEventListener('drop', event => {
    event.preventDefault();
    const id = Number(event.dataTransfer.getData('text/plain'));
    if (!id) return;
    const rect = wall.getBoundingClientRect();
    const position = {
      x: Math.max(0, event.clientX - rect.left - 70),
      y: Math.max(0, event.clientY - rect.top - 50)
    };
    const existing = wall.querySelector(`[data-wall-id="${id}"]`);
    if (existing) {
      existing.style.left = `${position.x}px`;
      existing.style.top = `${position.y}px`;
    } else {
      addWallArtwork(wall, favoriteWorks, id, position);
    }
    saveWallPlan(wall);
  });
  wall.addEventListener('pointerup', event => {
    if (!event.target.closest('.wall-artwork')) return;
    saveWallPlan(wall);
  });
}

function addWallArtwork(wall, artworks, id, position) {
  const art = artworks.find(item => item.id === id);
  if (!art || wall.querySelector(`[data-wall-id="${id}"]`)) return;
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'wall-artwork';
  item.dataset.wallId = String(id);
  item.draggable = true;
  item.setAttribute('aria-label', `${art.title}, draggable`);
  item.innerHTML = `<img src="${escapeHtml(art.image)}" alt=""><span>${escapeHtml(art.title)}</span>`;
  const existing = wall.children.length;
  item.style.left = `${position ? position.x : 30 + (existing % 4) * 145}px`;
  item.style.top = `${position ? position.y : 30 + Math.floor(existing / 4) * 150}px`;
  item.addEventListener('dragstart', event => {
    event.dataTransfer.setData('text/plain', String(id));
    item.classList.add('being-dragged');
  });
  item.addEventListener('dragend', () => {
    item.classList.remove('being-dragged');
    saveWallPlan(wall);
  });
  item.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse') return;
    item.setPointerCapture(event.pointerId);
    const startX = event.clientX;
    const startY = event.clientY;
    const left = parseFloat(item.style.left);
    const top = parseFloat(item.style.top);
    const move = moveEvent => {
      item.style.left = `${Math.max(0, left + moveEvent.clientX - startX)}px`;
      item.style.top = `${Math.max(0, top + moveEvent.clientY - startY)}px`;
    };
    const done = () => {
      item.removeEventListener('pointermove', move);
      item.removeEventListener('pointerup', done);
      saveWallPlan(wall);
    };
    item.addEventListener('pointermove', move);
    item.addEventListener('pointerup', done, { once: true });
  });
  wall.appendChild(item);
}

function saveWallPlan(wall) {
  const plan = {};
  wall.querySelectorAll('.wall-artwork').forEach(item => {
    plan[item.dataset.wallId] = {
      x: Math.round(parseFloat(item.style.left) || 0),
      y: Math.round(parseFloat(item.style.top) || 0)
    };
  });
  writeStoredObject(WALL_PLAN_KEY, plan);
}

function setupExhibitionExtras() {
  const body = document.getElementById('exhibitionBody');
  if (!body) return;

  const section = document.createElement('section');
  section.className = 'exhibition-feedback';
  section.innerHTML = `
    <h2 class="section-title">Exhibition reviews</h2>
    <p>Reviews are stored only in this browser and are not submitted to the gallery.</p>
    <form id="exhibitionFeedbackForm" class="inline-form">
      <label for="feedbackExhibition">Exhibition</label><select id="feedbackExhibition"></select>
      <label for="feedbackRating">Rating</label><select id="feedbackRating">
        <option value="5">5 — Excellent</option><option value="4">4 — Very good</option>
        <option value="3">3 — Good</option><option value="2">2 — Fair</option><option value="1">1 — Needs work</option>
      </select>
      <label for="feedbackText">Review</label><textarea id="feedbackText" rows="3" maxlength="300" placeholder="Share your experience (optional)"></textarea>
      <button type="submit" class="btn">Post review</button>
    </form>
    <p id="feedbackSummary" class="form-status" aria-live="polite"></p>
    <div id="feedbackReviews" class="exhibition-review-list" aria-live="polite"></div>`;
  body.closest('.table-responsive').after(section);
  const select = document.getElementById('feedbackExhibition');
  select.innerHTML = getGalleryExhibitions().map(ex => `<option value="${escapeHtml(ex.name)}">${escapeHtml(ex.name)}</option>`).join('');
  const refresh = () => {
    const feedback = readStoredList('artisanExhibitionFeedback')
      .filter(item => item.name === select.value);
    const summary = document.getElementById('feedbackSummary');
    if (!feedback.length) {
      summary.textContent = 'No local reviews for this exhibition yet.';
      document.getElementById('feedbackReviews').innerHTML = '<p>No reviews yet.</p>';
      return;
    }
    const average = feedback.reduce((sum, item) => sum + Number(item.rating), 0) / feedback.length;
    summary.textContent = `This browser has ${feedback.length} review${feedback.length === 1 ? '' : 's'}; average ${average.toFixed(1)} / 5.`;
    document.getElementById('feedbackReviews').innerHTML = feedback.slice()
      .sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')))
      .map(item =>
        `<article class="exhibition-review"><strong>${Number(item.rating)} / 5</strong>
        ${item.comment ? `<p>${escapeHtml(item.comment)}</p>` : '<p>Rating only</p>'}</article>`
      ).join('');
  };
  select.addEventListener('change', refresh);
  document.getElementById('exhibitionFeedbackForm').addEventListener('submit', event => {
    event.preventDefault();
    const feedback = readStoredList('artisanExhibitionFeedback');
    feedback.unshift({
      name: select.value,
      rating: Number(document.getElementById('feedbackRating').value),
      comment: document.getElementById('feedbackText').value.trim(),
      savedAt: new Date().toISOString()
    });
    if (!writeStoredList('artisanExhibitionFeedback', feedback)) {
      document.getElementById('feedbackSummary').textContent = 'Could not save your review. Check browser storage settings.';
      return;
    }
    document.getElementById('feedbackText').value = '';
    refresh();
  });
  refresh();
}

function addExhibitionCalendarFile(exhibition) {
  const toDate = value => value.replace(/-/g, '');
  const endDate = new Date(`${exhibition.end}T00:00:00`);
  endDate.setDate(endDate.getDate() + 1);
  const end = `${endDate.getFullYear()}${String(endDate.getMonth() + 1).padStart(2, '0')}${String(endDate.getDate()).padStart(2, '0')}`;
  const escapeIcs = value => String(value).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
  const content = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Artisan Gallery//Exhibition//EN',
    'BEGIN:VEVENT', `UID:${Date.now()}-${encodeURIComponent(exhibition.name)}@artisan-gallery`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART;VALUE=DATE:${toDate(exhibition.start)}`, `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${escapeIcs(exhibition.name)}`, `LOCATION:${escapeIcs(exhibition.location)}`,
    `DESCRIPTION:${escapeIcs(`Exhibition by ${getArtistName(exhibition.artistKey)}`)}`,
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${exhibition.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderArtworkTimeline(art) {
  const exhibitions = getGalleryExhibitions().filter(ex => ex.name === art.title);
  const entries = [
    `<li><strong>Artist:</strong> ${escapeHtml(getArtistName(art.artistKey))}</li>`,
    `<li><strong>Medium:</strong> ${escapeHtml(art.medium || 'Not specified')}</li>`
  ];
  exhibitions.forEach(ex => entries.push(
    `<li><strong>Exhibition:</strong> ${escapeHtml(ex.location)}, ${shortDate(ex.start)} to ${shortDate(ex.end)}</li>`
  ));
  entries.push(`<li><strong>Current listing:</strong> ${art.available === false ? 'Unavailable' : 'Available'}</li>`);
  return `<section class="provenance-timeline"><h2>Artwork history</h2>
    <p>Timeline based on information currently listed by the gallery.</p><ol>${entries.join('')}</ol></section>`;
}

function renderArtworkSizeVisualizer(art) {
  const dimensions = String(art.dimensions || '').match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/i);
  if (!dimensions) return '';
  const width = Number(dimensions[1]);
  const height = Number(dimensions[2]);
  return `<section class="size-visualizer">
    <h2>Artwork size visualizer</h2>
    <p>Actual dimensions: ${escapeHtml(`${width} x ${height} cm`)}. Adjust the display scale to visualize its proportions.</p>
    <label for="sizeScale">Display scale <output id="sizeScaleOutput">1×</output></label>
    <input id="sizeScale" type="range" min="0.5" max="2" step="0.1" value="1" data-width="${width}" data-height="${height}">
    <div class="size-wall"><div class="size-artwork" style="--art-width:${Math.min(width * 2, 420)}px;--art-height:${Math.min(height * 2, 300)}px"
      aria-label="Artwork scaled representation"></div></div></section>`;
}

function loadQrLibrary() {
  if (window.QRCode) return Promise.resolve();
  if (window.qrLibraryPromise) return window.qrLibraryPromise;
  window.qrLibraryPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    script.onload = () => window.QRCode ? resolve() : reject(new Error('QR generator did not initialize.'));
    script.onerror = () => reject(new Error('Could not load the QR generator library.'));
    document.head.appendChild(script);
  });
  return window.qrLibraryPromise;
}

async function openBookingTicket(booking) {
  if (!booking || !booking.ref) return;
  enhancedModal('Printable visit ticket', `
    <div class="qr-label booking-ticket">
      <h3>Artisan Gallery visit</h3>
      <div id="bookingTicketQr" aria-label="Booking reference QR code"></div>
      <p><strong>${escapeHtml(booking.ref)}</strong></p>
      <p>${escapeHtml(formatDate(booking.date))} at ${escapeHtml(booking.time)}</p>
      <p>${Number(booking.visitors)} visitor${Number(booking.visitors) === 1 ? '' : 's'} · ${escapeHtml(booking.type)}</p>
      <p id="bookingTicketStatus" class="form-status" aria-live="polite">Creating your QR ticket…</p>
      <button type="button" class="btn btn-secondary" id="printBookingTicket">Print ticket</button>
    </div>`);
  try {
    await loadQrLibrary();
    new window.QRCode(document.getElementById('bookingTicketQr'), {
      text: String(booking.ref), width: 180, height: 180, correctLevel: window.QRCode.CorrectLevel.M
    });
    document.getElementById('bookingTicketStatus').textContent =
      'QR ticket ready. The code contains only your booking reference.';
    document.getElementById('printBookingTicket').addEventListener('click', () => {
      document.body.classList.add('print-qr-mode');
      window.addEventListener('afterprint', () => document.body.classList.remove('print-qr-mode'), { once: true });
      window.print();
    });
  } catch (error) {
    document.getElementById('bookingTicketStatus').textContent =
      `${error.message} This feature needs an internet connection to load the client-side QR library.`;
  }
}

async function openArtworkQrLabel(art) {
  enhancedModal('Printable artwork QR label', `
    <div class="qr-label"><div id="artworkQrCode" aria-label="Artwork page QR code"></div>
    <h3>${escapeHtml(art.title)}</h3><p>${escapeHtml(getArtistName(art.artistKey))}</p>
    <p id="qrStatus" class="form-status" aria-live="polite">Creating QR code in your browser…</p>
    <button type="button" class="btn btn-secondary" id="printQrLabel">Print label</button>
    </div>`);
  try {
    await loadQrLibrary();
    const url = new URL(`artwork.html?id=${encodeURIComponent(art.id)}`, window.location.href).href;
    new window.QRCode(document.getElementById('artworkQrCode'), {
      text: url, width: 180, height: 180, correctLevel: window.QRCode.CorrectLevel.M
    });
    document.getElementById('qrStatus').textContent = 'QR code generated locally. The artwork URL is encoded in the code.';
    document.getElementById('printQrLabel').addEventListener('click', () => {
      document.body.classList.add('print-qr-mode');
      window.addEventListener('afterprint', () => document.body.classList.remove('print-qr-mode'), { once: true });
      window.print();
    });
  } catch (error) {
    document.getElementById('qrStatus').textContent = `${error.message} This feature needs an internet connection to load the client-side QR library.`;
  }
}