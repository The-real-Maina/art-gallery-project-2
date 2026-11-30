function safeReadList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch (error) {
    return [];
  }
}

function renderCustomerDashboard(account) {
  document.getElementById('accountGreeting').textContent = `Welcome, ${account.name}.`;
  const savedIds = safeReadList('artisanFavourites').map(Number);
  const favouriteWorks = getGalleryArtworks().filter(art => savedIds.includes(art.id));
  const bookings = safeReadList('artisanBookings')
    .filter(booking => booking.accountId === account.id ||
      String(booking.email || '').toLowerCase() === account.email)
    .sort((a, b) => `${a.date || ''}${a.time || ''}`.localeCompare(`${b.date || ''}${b.time || ''}`));
  const favouriteContainer = document.getElementById('customerFavourites');
  document.getElementById('customerFavCount').textContent = String(favouriteWorks.length);
  document.getElementById('customerBookingCount').textContent = String(bookings.length);

  if (favouriteWorks.length) {
    renderGallery(favouriteContainer, favouriteWorks);
    bindGalleryClicks(favouriteContainer);
  } else {
    favouriteContainer.innerHTML = '<p class="empty-state">No saved artworks yet. <a href="artists.html">Explore the collection</a>.</p>';
  }

  const tableBody = document.getElementById('customerBookings');
  const empty = document.getElementById('customerBookingsEmpty');
  empty.hidden = bookings.length > 0;
  tableBody.innerHTML = bookings.map(booking => `
    <tr>
      <td>${escapeHtml(booking.date || '—')}</td>
      <td>${escapeHtml(booking.time || '—')}</td>
      <td>${Number(booking.visitors) || 0}</td>
      <td>${escapeHtml(booking.type || 'General visit')}</td>
      <td>${escapeHtml(booking.ref || '—')}</td>
    </tr>`).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  const account = requireAccountRole('customer');
  if (account) renderCustomerDashboard(account);
});
