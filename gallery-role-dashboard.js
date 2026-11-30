function roleDashboardBookings() {
  try {
    const bookings = JSON.parse(localStorage.getItem('artisanBookings') || '[]');
    return Array.isArray(bookings) ? bookings : [];
  } catch (error) {
    return [];
  }
}

function renderRoleExhibitions(containerId, upcomingOnly) {
  const exhibitionList = getGalleryExhibitions();
  const exhibitions = upcomingOnly
    ? exhibitionList.filter(exhibition => exhibition.end >= todayString())
    : exhibitionList;
  const container = document.getElementById(containerId);

  container.innerHTML = exhibitions.map(exhibition => {
    const status = exhibitionStatus(exhibition);
    return `<tr>
      <td>${escapeHtml(exhibition.name)}</td>
      <td>${escapeHtml(getArtistName(exhibition.artistKey))}</td>
      <td>${escapeHtml(exhibition.start)} to ${escapeHtml(exhibition.end)}</td>
      <td>${escapeHtml(exhibition.location)}</td>
      <td><span class="badge badge-${status.cls}">${status.label}</span></td>
    </tr>`;
  }).join('');
  return exhibitions.length;
}

function renderRoleDashboard(account) {
  document.getElementById('accountGreeting').textContent = `Welcome, ${account.name}.`;

  if (account.role === 'curator') {
    document.getElementById('curatorArtworkCount').textContent = String(getGalleryArtworks().length);
    document.getElementById('curatorExhibitionCount').textContent = String(getGalleryExhibitions().length);
    renderRoleExhibitions('curatorExhibitions', false);
  } else if (account.role === 'tour-guide') {
    document.getElementById('guideShowCount').textContent =
      String(renderRoleExhibitions('guideExhibitions', true));
  } else if (account.role === 'collector') {
    const savedIds = new Set(getFavs().map(Number));
    const savedWorks = getGalleryArtworks().filter(artwork => savedIds.has(artwork.id));
    document.getElementById('collectorFavouriteCount').textContent = String(savedWorks.length);
    const container = document.getElementById('collectorFavourites');
    if (savedWorks.length) {
      renderGallery(container, savedWorks);
      bindGalleryClicks(container);
    } else {
      container.innerHTML = '<p class="empty-state">No saved works yet. <a href="artists.html">Browse the collection</a> and save a few favourites.</p>';
    }
  } else if (account.role === 'booking-officer') {
    const bookings = roleDashboardBookings().sort((a, b) =>
      `${a.date || ''}${a.time || ''}`.localeCompare(`${b.date || ''}${b.time || ''}`)
    );
    document.getElementById('officerBookingCount').textContent = String(bookings.length);
    document.getElementById('officerBookingsEmpty').hidden = bookings.length > 0;
    document.getElementById('officerBookings').innerHTML = bookings.map(booking => `
      <tr>
        <td>${escapeHtml(booking.name || 'Visitor')}</td>
        <td>${escapeHtml(booking.email || '—')}</td>
        <td>${escapeHtml(booking.date || '—')}</td>
        <td>${escapeHtml(booking.time || '—')}</td>
        <td>${Number(booking.visitors) || 0}</td>
        <td>${escapeHtml(booking.type || 'General visit')}</td>
        <td>${escapeHtml(booking.ref || '—')}</td>
      </tr>`).join('');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const main = document.querySelector('[data-role-page]');
  if (!main) return;
  const account = requireAccountRole(main.dataset.rolePage);
  if (account) renderRoleDashboard(account);
});
