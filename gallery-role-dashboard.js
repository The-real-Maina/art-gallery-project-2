function roleDashboardBookings() {
  try {
    const bookings = JSON.parse(localStorage.getItem('artisanBookings') || '[]');
    return Array.isArray(bookings) ? bookings : [];
  } catch (error) {
    return [];
  }
}

function saveRoleDashboardBookings(bookings) {
  try {
    localStorage.setItem('artisanBookings', JSON.stringify(bookings));
    return true;
  } catch (error) {
    return false;
  }
}

function roleDashboardTours() {
  try {
    const tours = JSON.parse(localStorage.getItem('artisanGuidedTours') || '[]');
    return Array.isArray(tours) ? tours : [];
  } catch (error) {
    return [];
  }
}

function saveRoleDashboardTours(tours) {
  try {
    localStorage.setItem('artisanGuidedTours', JSON.stringify(tours));
    return true;
  } catch (error) {
    return false;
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

function curatorArtistOptions(selectedKey) {
  return getGalleryArtists().map(artist =>
    `<option value="${escapeHtml(artist.key)}" ${artist.key === selectedKey ? 'selected' : ''}>${escapeHtml(artist.name)}</option>`
  ).join('');
}

function renderCuratorExhibitions() {
  const exhibitions = getGalleryExhibitions();
  const container = document.getElementById('curatorExhibitions');
  document.getElementById('curatorExhibitionsEmpty').hidden = exhibitions.length > 0;
  container.innerHTML = exhibitions.map((exhibition, index) => `
    <details class="admin-record">
      <summary>${escapeHtml(exhibition.name)} — ${escapeHtml(getArtistName(exhibition.artistKey))} · ${escapeHtml(exhibition.location)}</summary>
      <form class="admin-edit-form" data-curator-exhibition="${index}">
        <div class="form-row">
          <div class="form-group"><label>Title<input name="name" value="${escapeHtml(exhibition.name)}" maxlength="100" required></label></div>
          <div class="form-group"><label>Artist<select name="artistKey" required>${curatorArtistOptions(exhibition.artistKey)}</select></label></div>
          <div class="form-group"><label>Start date<input name="start" type="date" value="${escapeHtml(exhibition.start)}" required></label></div>
          <div class="form-group"><label>End date<input name="end" type="date" value="${escapeHtml(exhibition.end)}" required></label></div>
          <div class="form-group"><label>Location<input name="location" value="${escapeHtml(exhibition.location)}" maxlength="100" required></label></div>
        </div>
        <button type="submit" class="btn">Save exhibition</button>
        <button type="button" class="link-btn" data-delete-curator-exhibition="${index}">Remove exhibition</button>
      </form>
    </details>`).join('');
}

function setupCuratorWorkspace() {
  const form = document.getElementById('curatorExhibitionForm');
  const artistSelect = document.getElementById('curatorExhibitionArtist');
  const startInput = document.getElementById('curatorExhibitionStart');
  startInput.min = todayString();
  artistSelect.innerHTML = '<option value="">Choose an artist</option>' + curatorArtistOptions('');

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!hasPermission('exhibitions:manage')) return;
    const status = document.getElementById('curatorStatus');
    const start = startInput.value;
    const end = document.getElementById('curatorExhibitionEnd').value;
    if (start < todayString()) {
      status.textContent = 'Choose today or a future date for a new exhibition.';
      return;
    }
    if (end < start) {
      status.textContent = 'The end date must be on or after the start date.';
      return;
    }

    const exhibitions = getGalleryExhibitions();
    exhibitions.push({
      name: document.getElementById('curatorExhibitionName').value.trim(),
      artistKey: artistSelect.value,
      start,
      end,
      location: document.getElementById('curatorExhibitionLocation').value.trim()
    });

    try {
      saveGalleryExhibitions(exhibitions);
      form.reset();
      startInput.min = todayString();
      refreshCuratorWorkspace();
      status.textContent = 'Exhibition added to the public schedule in this browser.';
    } catch (error) {
      status.textContent = 'Could not save the exhibition in this browser.';
    }
  });

  const list = document.getElementById('curatorExhibitions');
  list.addEventListener('submit', event => {
    const editForm = event.target.closest('form[data-curator-exhibition]');
    if (!editForm) return;
    event.preventDefault();
    if (!hasPermission('exhibitions:manage')) return;
    const values = new FormData(editForm);
    const start = String(values.get('start'));
    const end = String(values.get('end'));
    if (end < start) {
      document.getElementById('curatorStatus').textContent =
        'The end date must be on or after the start date.';
      return;
    }

    const index = Number(editForm.dataset.curatorExhibition);
    const exhibitions = getGalleryExhibitions();
    if (!Number.isInteger(index) || !exhibitions[index]) return;
    const previous = exhibitions[index];
    const updatedName = String(values.get('name')).trim();
    const relatedTours = roleDashboardTours().filter(tour =>
      tour.exhibitionName === previous.name && tour.status !== 'Cancelled' &&
      tour.date >= todayString()
    );
    if (relatedTours.some(tour => tour.date < start || tour.date > end) ||
        (updatedName !== previous.name && relatedTours.length > 0)) {
      document.getElementById('curatorStatus').textContent =
        'Cancel or reschedule the upcoming guided tours before changing these exhibition dates or title.';
      return;
    }
    exhibitions[index] = {
      name: updatedName,
      artistKey: String(values.get('artistKey')),
      start,
      end,
      location: String(values.get('location')).trim()
    };

    try {
      saveGalleryExhibitions(exhibitions);
      refreshCuratorWorkspace();
      document.getElementById('curatorStatus').textContent =
        'Exhibition details updated in this browser.';
    } catch (error) {
      document.getElementById('curatorStatus').textContent =
        'Could not update the exhibition in this browser.';
    }
  });

  list.addEventListener('click', event => {
    const button = event.target.closest('[data-delete-curator-exhibition]');
    if (!button || !hasPermission('exhibitions:manage')) return;
    const index = Number(button.dataset.deleteCuratorExhibition);
    const exhibitions = getGalleryExhibitions();
    if (!Number.isInteger(index) || !exhibitions[index]) return;
    const exhibition = exhibitions[index];
    const hasUpcomingTours = roleDashboardTours().some(tour =>
      tour.exhibitionName === exhibition.name && tour.status !== 'Cancelled' &&
      tour.date >= todayString()
    );
    if (hasUpcomingTours) {
      document.getElementById('curatorStatus').textContent =
        'Cancel upcoming guided tours before removing this exhibition.';
      return;
    }
    if (!window.confirm(`Remove "${exhibition.name}" from the public schedule?`)) return;
    exhibitions.splice(index, 1);
    try {
      saveGalleryExhibitions(exhibitions);
      refreshCuratorWorkspace();
      document.getElementById('curatorStatus').textContent =
        'Exhibition removed from the public schedule.';
    } catch (error) {
      document.getElementById('curatorStatus').textContent =
        'Could not remove the exhibition in this browser.';
    }
  });

  renderCuratorExhibitions();
}

function refreshCuratorWorkspace() {
  document.getElementById('curatorExhibitionCount').textContent =
    String(getGalleryExhibitions().length);
  renderCuratorExhibitions();
}

function renderGuideTours(account) {
  const tours = roleDashboardTours()
    .filter(tour => tour.guideId === account.id)
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const upcoming = tours.filter(tour => tour.status !== 'Cancelled' && tour.date >= todayString());
  document.getElementById('guideTourCount').textContent = String(upcoming.length);
  document.getElementById('guideToursEmpty').hidden = tours.length > 0;
  document.getElementById('guideTours').innerHTML = tours.map(tour => {
    const status = tour.status === 'Cancelled'
      ? 'Cancelled'
      : tour.date < todayString() ? 'Completed' : 'Scheduled';
    const cancelButton = status === 'Scheduled'
      ? `<button type="button" class="link-btn" data-cancel-tour="${escapeHtml(tour.id)}">Cancel tour</button>`
      : '—';
    return `<tr>
      <td>${escapeHtml(tour.exhibitionName)}</td>
      <td>${escapeHtml(tour.date)}</td>
      <td>${escapeHtml(tour.time)}</td>
      <td>${Number(tour.duration) || 60} minutes</td>
      <td>${escapeHtml(tour.meetingPoint)}</td>
      <td>${Number(tour.capacity) || 0}</td>
      <td>${status}</td>
      <td>${cancelButton}</td>
    </tr>`;
  }).join('');
}

function setupTourGuideWorkspace(account) {
  const select = document.getElementById('tourExhibition');
  const exhibitions = getGalleryExhibitions()
    .filter(exhibition => exhibition.end >= todayString());
  select.innerHTML = '<option value="">Choose an exhibition</option>' + exhibitions
    .map((exhibition, index) =>
      `<option value="${index}">${escapeHtml(exhibition.name)} — ${escapeHtml(exhibition.location)}</option>`
    ).join('');
  select.disabled = exhibitions.length === 0;
  const dateInput = document.getElementById('tourDate');
  dateInput.min = todayString();

  const form = document.getElementById('guidedTourForm');
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!hasPermission('tours:manage')) return;
    const status = document.getElementById('tourStatus');
    const exhibition = select.value === '' ? null : exhibitions[Number(select.value)];
    const date = dateInput.value;
    const capacity = Number(document.getElementById('tourCapacity').value);
    if (!exhibition) {
      status.textContent = 'Choose an upcoming exhibition before scheduling a tour.';
      return;
    }
    if (date < todayString() || date < exhibition.start || date > exhibition.end) {
      status.textContent = 'Choose a tour date within the exhibition dates.';
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10) {
      status.textContent = 'Tour capacity must be between 1 and 10 visitors.';
      return;
    }

    const tours = roleDashboardTours();
    tours.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      guideId: account.id,
      guideName: account.name,
      exhibitionName: exhibition.name,
      date,
      time: document.getElementById('tourTime').value,
      duration: Number(document.getElementById('tourDuration').value),
      meetingPoint: document.getElementById('tourMeetingPoint').value.trim(),
      capacity,
      status: 'Scheduled',
      createdAt: new Date().toISOString()
    });
    if (!saveRoleDashboardTours(tours)) {
      status.textContent = 'Could not save the tour in this browser.';
      return;
    }

    form.reset();
    dateInput.min = todayString();
    renderGuideTours(account);
    status.textContent = 'Tour added to your schedule in this browser.';
  });

  document.getElementById('guideTours').addEventListener('click', event => {
    const button = event.target.closest('[data-cancel-tour]');
    if (!button || !hasPermission('tours:manage')) return;
    const tours = roleDashboardTours();
    const tour = tours.find(item => item.id === button.dataset.cancelTour &&
      item.guideId === account.id);
    if (!tour || tour.status === 'Cancelled' ||
        !window.confirm(`Cancel the tour for ${tour.exhibitionName} on ${tour.date}?`)) return;
    tour.status = 'Cancelled';
    if (!saveRoleDashboardTours(tours)) {
      document.getElementById('tourStatus').textContent =
        'Could not cancel the tour in this browser.';
      return;
    }
    renderGuideTours(account);
    document.getElementById('tourStatus').textContent = 'Tour cancelled.';
  });

  renderGuideTours(account);
}

function renderCollectorDashboard(account) {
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

  let inquiries = [];
  try {
    const savedInquiries = JSON.parse(localStorage.getItem('artisanArtworkInquiries') || '[]');
    inquiries = hasPermission('inquiries:view-own') && Array.isArray(savedInquiries)
      ? savedInquiries.filter(inquiry => inquiry.accountId === account.id)
      : [];
  } catch (error) {
    document.getElementById('collectorInquiriesEmpty').hidden = false;
    document.getElementById('collectorInquiriesEmpty').textContent =
      'Could not read your enquiries from this browser.';
  }
  document.getElementById('collectorInquiryCount').textContent = String(inquiries.length);
  document.getElementById('collectorInquiriesEmpty').hidden = inquiries.length > 0;
  document.getElementById('collectorInquiries').innerHTML = inquiries.map(inquiry => `
    <tr>
      <td>${escapeHtml(inquiry.artworkTitle || 'Artwork')}</td>
      <td>${escapeHtml(inquiry.message || '')}</td>
      <td>${escapeHtml(new Date(inquiry.createdAt).toLocaleDateString())}</td>
      <td>${escapeHtml(inquiry.status || 'New')}</td>
      <td><a href="artwork.html?id=${encodeURIComponent(inquiry.artworkId)}">View artwork</a></td>
    </tr>`).join('');
}

function renderBookingOfficerDashboard() {
  const bookings = roleDashboardBookings().sort((a, b) =>
    `${a.date || ''}${a.time || ''}`.localeCompare(`${b.date || ''}${b.time || ''}`)
  );
  const activeBookings = bookings.filter(booking => booking.status !== 'Cancelled');
  document.getElementById('officerBookingCount').textContent = String(activeBookings.length);
  document.getElementById('officerBookingsEmpty').hidden = bookings.length > 0;
  document.getElementById('officerBookings').innerHTML = bookings.map(booking => {
    const status = booking.status || 'Confirmed';
    const checkInAction = booking.date === todayString() || status === 'Checked in'
      ? `<button type="button" class="link-btn" data-check-in="${escapeHtml(booking.ref || '')}">
          ${status === 'Checked in' ? 'Undo check-in' : 'Check in'}
        </button>`
      : '';
    const actions = status === 'Cancelled' ? '—' : `${checkInAction}
      <button type="button" class="link-btn" data-cancel-booking="${escapeHtml(booking.ref || '')}">Cancel</button>`;
    return `<tr>
      <td>${escapeHtml(booking.name || 'Visitor')}</td>
      <td>${escapeHtml(booking.email || '—')}</td>
      <td>${escapeHtml(booking.date || '—')}</td>
      <td>${escapeHtml(booking.time || '—')}</td>
      <td>${Number(booking.visitors) || 0}</td>
      <td>${escapeHtml(booking.type || 'General visit')}</td>
      <td data-booking-ref="${escapeHtml(booking.ref || '')}">${escapeHtml(booking.ref || '—')}</td>
      <td>${escapeHtml(status)}</td>
      <td>${actions}</td>
    </tr>`;
  }).join('');
}

function setupBookingOfficerWorkspace() {
  const table = document.getElementById('officerBookings');
  document.getElementById('ticketLookupForm').addEventListener('submit', event => {
    event.preventDefault();
    const ref = document.getElementById('ticketLookup').value.trim().toUpperCase();
    const status = document.getElementById('officerBookingStatus');
    table.querySelectorAll('.ticket-match').forEach(row => row.classList.remove('ticket-match'));
    if (!ref) {
      status.textContent = 'Scan a ticket or enter a booking reference.';
      return;
    }
    const row = Array.from(table.querySelectorAll('tr')).find(item =>
      item.querySelector('[data-booking-ref]')?.dataset.bookingRef.toUpperCase() === ref
    );
    if (!row) {
      status.textContent = `No booking found for ${ref} on this browser.`;
      return;
    }
    row.classList.add('ticket-match');
    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const bookingStatus = row.children[7].textContent;
    status.textContent = bookingStatus === 'Cancelled'
      ? `Booking ${ref} was cancelled.`
      : bookingStatus === 'Checked in'
        ? `Booking ${ref} is already checked in.`
        : `Booking ${ref} found. Confirm the visit date, then use Check in on this row.`;
  });
  table.addEventListener('click', event => {
    const checkInButton = event.target.closest('[data-check-in]');
    const cancelButton = event.target.closest('[data-cancel-booking]');
    if (!checkInButton && !cancelButton) return;
    if (checkInButton && !hasPermission('bookings:check-in')) return;
    if (cancelButton && !hasPermission('bookings:cancel')) return;
    const bookings = roleDashboardBookings();
    const ref = (checkInButton || cancelButton).dataset[
      checkInButton ? 'checkIn' : 'cancelBooking'
    ];
    const booking = bookings.find(item => item.ref === ref);
    if (!booking || booking.status === 'Cancelled') return;

    const status = document.getElementById('officerBookingStatus');
    if (checkInButton) {
      if (booking.status !== 'Checked in' && booking.date !== todayString()) {
        status.textContent = 'Visitors can only be checked in on their booking date.';
        return;
      }
      booking.status = booking.status === 'Checked in' ? 'Confirmed' : 'Checked in';
      if (!saveRoleDashboardBookings(bookings)) {
        status.textContent = 'Could not update the booking in this browser.';
        return;
      }
      status.textContent = booking.status === 'Checked in' ? 'Visitor checked in.' : 'Check-in undone.';
    } else {
      if (!window.confirm(`Cancel booking ${ref}?`)) return;
      booking.status = 'Cancelled';
      if (!saveRoleDashboardBookings(bookings)) {
        status.textContent = 'Could not cancel the booking in this browser.';
        return;
      }
      status.textContent = 'Booking cancelled.';
    }
    renderBookingOfficerDashboard();
  });
}

function renderRoleDashboard(account) {
  document.getElementById('accountGreeting').textContent = `Welcome, ${account.name}.`;

  if (account.role === 'curator') {
    document.getElementById('curatorArtworkCount').textContent = String(getGalleryArtworks().length);
    document.getElementById('curatorExhibitionCount').textContent = String(getGalleryExhibitions().length);
    setupCuratorWorkspace();
  } else if (account.role === 'tour-guide') {
    document.getElementById('guideShowCount').textContent =
      String(renderRoleExhibitions('guideExhibitions', true));
    setupTourGuideWorkspace(account);
  } else if (account.role === 'collector') {
    renderCollectorDashboard(account);
  } else if (account.role === 'booking-officer') {
    renderBookingOfficerDashboard();
    setupBookingOfficerWorkspace();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const main = document.querySelector('[data-role-page]');
  if (!main) return;
  const account = requireAccountRole(main.dataset.rolePage);
  if (account) renderRoleDashboard(account);
});
