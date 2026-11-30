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
  const savedIds = getFavs().map(Number);
  const favouriteWorks = getGalleryArtworks().filter(art => savedIds.includes(art.id));
  const bookings = safeReadList('artisanBookings')
    .filter(booking => booking.accountId === account.id ||
      String(booking.email || '').toLowerCase() === account.email)
    .sort((a, b) => `${a.date || ''}${a.time || ''}`.localeCompare(`${b.date || ''}${b.time || ''}`));
  const favouriteContainer = document.getElementById('customerFavourites');
  document.getElementById('customerFavCount').textContent = String(favouriteWorks.length);
  document.getElementById('customerBookingCount').textContent =
    String(bookings.filter(booking => booking.status !== 'Cancelled').length);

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
      <td>${escapeHtml(booking.status || 'Confirmed')}</td>
      <td>${canCancelBooking(booking)
        ? `<button type="button" class="link-btn" data-cancel-customer-booking="${escapeHtml(booking.ref || '')}">Cancel</button>`
        : '—'}</td>
    </tr>`).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  const account = requireAccountRole('customer');
  if (!account) return;
  const bookings = document.getElementById('customerBookings');
  bookings.addEventListener('click', event => {
    const button = event.target.closest('[data-cancel-customer-booking]');
    if (!button || !hasPermission('bookings:cancel-own')) return;
    const status = document.getElementById('customerBookingStatus');
    const allBookings = safeReadList('artisanBookings');
    const booking = allBookings.find(item =>
      item.ref === button.dataset.cancelCustomerBooking &&
      (item.accountId === account.id ||
        String(item.email || '').toLowerCase() === account.email)
    );
    if (!booking || !canCancelBooking(booking)) return;
    if (!window.confirm(`Cancel your visit on ${booking.date} at ${booking.time}?`)) return;
    booking.status = 'Cancelled';
    try {
      localStorage.setItem('artisanBookings', JSON.stringify(allBookings));
    } catch (error) {
      status.textContent = 'Could not cancel this booking in the browser.';
      return;
    }
    renderCustomerDashboard(account);
    status.textContent = 'Booking cancelled. Its visitor spaces are available again.';
  });
  renderCustomerDashboard(account);
});
