function readLocalBookings() {
  try {
    const bookings = JSON.parse(localStorage.getItem('artisanBookings') || '[]');
    return Array.isArray(bookings) ? bookings : [];
  } catch (error) {
    return [];
  }
}

function renderAdminDashboard() {
  document.getElementById('adminArtworkCount').textContent = String(ARTWORKS.length);
  document.getElementById('adminExhibitionCount').textContent = String(EXHIBITIONS.length);
  document.getElementById('adminArtistCount').textContent = String(ARTISTS.length);

  document.getElementById('adminExhibitions').innerHTML = EXHIBITIONS.map(exhibition => `
    <tr>
      <td>${escapeHtml(exhibition.name)}</td>
      <td>${escapeHtml(getArtistName(exhibition.artistKey))}</td>
      <td>${escapeHtml(exhibition.start)} to ${escapeHtml(exhibition.end)}</td>
      <td>${escapeHtml(exhibition.location)}</td>
    </tr>`).join('');

  const bookings = readLocalBookings();
  document.getElementById('adminBookingCount').textContent = String(bookings.length);
  document.getElementById('adminBookingsEmpty').hidden = bookings.length > 0;
  document.getElementById('adminBookings').innerHTML = bookings.map(booking => `
    <tr>
      <td>${escapeHtml(booking.name || 'Visitor')}</td>
      <td>${escapeHtml(booking.date || '—')}</td>
      <td>${escapeHtml(booking.time || '—')}</td>
      <td>${Number(booking.visitors) || 0}</td>
      <td>${escapeHtml(booking.ref || '—')}</td>
    </tr>`).join('');
}

document.addEventListener('DOMContentLoaded', renderAdminDashboard);
