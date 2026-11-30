function readLocalBookings() {
  try {
    const bookings = JSON.parse(localStorage.getItem('artisanBookings') || '[]');
    return Array.isArray(bookings) ? bookings : [];
  } catch (error) {
    return [];
  }
}

function readArtworkInquiries() {
  try {
    const inquiries = JSON.parse(localStorage.getItem('artisanArtworkInquiries') || '[]');
    return Array.isArray(inquiries) ? inquiries : [];
  } catch (error) {
    return [];
  }
}

function readArtistSubmissions() {
  try {
    const submissions = JSON.parse(localStorage.getItem('artisanArtistSubmissions') || '[]');
    return Array.isArray(submissions) ? submissions : [];
  } catch (error) {
    return [];
  }
}

function renderAdminDashboard(account) {
  document.getElementById('accountGreeting').textContent = `Welcome, ${account.name}.`;
  const artworks = getGalleryArtworks();
  const exhibitions = getGalleryExhibitions();
  const artists = getGalleryArtists();
  document.getElementById('adminArtworkCount').textContent = String(artworks.length);
  document.getElementById('adminExhibitionCount').textContent = String(exhibitions.length);
  document.getElementById('adminArtistCount').textContent = String(artists.length);

  const artistOptions = artists.map(artist =>
    `<option value="${escapeHtml(artist.key)}">${escapeHtml(artist.name)}</option>`
  ).join('');
  document.getElementById('newArtArtist').innerHTML = artistOptions;
  document.getElementById('newExhibitionArtist').innerHTML = artistOptions;

  renderAdminArtworks(artworks);
  renderAdminSubmissions();
  renderAdminExhibitions(exhibitions);
  renderAdminBookings();
  renderAdminInquiries();
  bindAdminForms(account);
}

function renderAdminSubmissions() {
  const submissions = readArtistSubmissions();
  document.getElementById('adminSubmissionsEmpty').hidden = submissions.length > 0;
  document.getElementById('adminSubmissions').innerHTML = submissions.map(submission => `
    <tr>
      <td>${escapeHtml(submission.title)}</td>
      <td>${escapeHtml(submission.artist)}</td>
      <td>${escapeHtml(submission.medium)}</td>
      <td>${escapeHtml(new Date(submission.createdAt).toLocaleDateString())}</td>
      <td>${escapeHtml(submission.status)}</td>
      <td>${submission.status === 'Pending review' ? `
        <button class="link-btn" type="button" data-review-submission="${escapeHtml(submission.id)}" data-decision="approve">Approve</button>
        <button class="link-btn" type="button" data-review-submission="${escapeHtml(submission.id)}" data-decision="decline">Decline</button>` : '—'}</td>
    </tr>`).join('');
}

function renderAdminArtworks(artworks) {
  const container = document.getElementById('adminArtworkList');
  container.innerHTML = artworks.map(art => `
    <details class="admin-record">
      <summary>${escapeHtml(art.title)} — ${escapeHtml(getArtistName(art.artistKey))} · ${escapeHtml(formatArtworkPrice(art.price))}</summary>
      <form class="admin-edit-form" data-edit-artwork="${Number(art.id)}">
        <div class="form-row">
          <div class="form-group"><label>Title<input name="title" value="${escapeHtml(art.title)}" maxlength="100" required></label></div>
          <div class="form-group"><label>Artist<select name="artistKey">${getGalleryArtists().map(artist => `<option value="${escapeHtml(artist.key)}" ${artist.key === art.artistKey ? 'selected' : ''}>${escapeHtml(artist.name)}</option>`).join('')}</select></label></div>
          <div class="form-group"><label>Medium<input name="medium" value="${escapeHtml(art.medium || '')}" maxlength="80" required></label></div>
          <div class="form-group"><label>Price (KES)<input name="price" type="number" min="0" step="1" value="${Number(art.price) || 0}" required></label></div>
        </div>
        <div class="form-group"><label>Image URL<input name="image" type="url" value="${escapeHtml(art.image)}" required></label></div>
        <div class="form-group"><label>Description<textarea name="description" rows="2" maxlength="500">${escapeHtml(art.description || '')}</textarea></label></div>
        <label class="checkbox-label"><input name="available" type="checkbox" ${art.available === false ? '' : 'checked'}> Available for enquiries</label>
        <label class="checkbox-label"><input name="featured" type="checkbox" ${art.featured ? 'checked' : ''}> Featured artwork</label>
        <button class="btn" type="submit">Save changes</button>
        <button class="link-btn" type="button" data-delete-artwork="${Number(art.id)}">Delete artwork</button>
      </form>
    </details>`).join('');
}

function renderAdminExhibitions(exhibitions) {
  const container = document.getElementById('adminExhibitions');
  container.innerHTML = exhibitions.map((exhibition, index) => `
    <details class="admin-record">
      <summary>${escapeHtml(exhibition.name)} — ${escapeHtml(exhibition.location)}</summary>
      <form class="admin-edit-form" data-edit-exhibition="${index}">
        <div class="form-row">
          <div class="form-group"><label>Title<input name="name" value="${escapeHtml(exhibition.name)}" maxlength="100" required></label></div>
          <div class="form-group"><label>Artist<select name="artistKey">${getGalleryArtists().map(artist => `<option value="${escapeHtml(artist.key)}" ${artist.key === exhibition.artistKey ? 'selected' : ''}>${escapeHtml(artist.name)}</option>`).join('')}</select></label></div>
          <div class="form-group"><label>Start date<input name="start" type="date" value="${escapeHtml(exhibition.start)}" required></label></div>
          <div class="form-group"><label>End date<input name="end" type="date" value="${escapeHtml(exhibition.end)}" required></label></div>
          <div class="form-group"><label>Location<input name="location" value="${escapeHtml(exhibition.location)}" maxlength="100" required></label></div>
        </div>
        <button class="btn" type="submit">Save changes</button>
        <button class="link-btn" type="button" data-delete-exhibition="${index}">Delete exhibition</button>
      </form>
    </details>`).join('');
}

function renderAdminBookings() {
  const bookings = readLocalBookings().sort((a, b) =>
    `${a.date || ''}${a.time || ''}`.localeCompare(`${b.date || ''}${b.time || ''}`)
  );
  document.getElementById('adminBookingCount').textContent =
    String(bookings.filter(booking => booking.status !== 'Cancelled').length);
  document.getElementById('adminBookingsEmpty').hidden = bookings.length > 0;
  document.getElementById('adminBookings').innerHTML = bookings.map(booking => {
    const status = booking.status || 'Confirmed';
    const action = status === 'Cancelled'
      ? '—'
      : `<button class="link-btn" type="button" data-delete-booking="${escapeHtml(booking.ref || '')}">Cancel booking</button>`;
    return `
      <tr>
        <td>${escapeHtml(booking.name || 'Visitor')}</td>
        <td>${escapeHtml(booking.date || '—')}</td>
        <td>${escapeHtml(booking.time || '—')}</td>
        <td>${Number(booking.visitors) || 0}</td>
        <td>${escapeHtml(booking.ref || '—')}</td>
        <td>${escapeHtml(status)}</td>
        <td>${action}</td>
      </tr>`;
  }).join('');
}

function renderAdminInquiries() {
  const inquiries = readArtworkInquiries();
  document.getElementById('adminInquiriesEmpty').hidden = inquiries.length > 0;
  document.getElementById('adminInquiries').innerHTML = inquiries.map(inquiry => `
    <tr>
      <td>${escapeHtml(inquiry.artworkTitle)}</td>
      <td>${escapeHtml(inquiry.name)}</td>
      <td>${escapeHtml(inquiry.email)}</td>
      <td>${escapeHtml(inquiry.message)}</td>
      <td>${escapeHtml(new Date(inquiry.createdAt).toLocaleDateString())}</td>
      <td><select aria-label="Enquiry status" data-inquiry-status="${escapeHtml(inquiry.id)}">
        ${['New', 'Contacted', 'Closed'].map(status => `<option ${status === inquiry.status ? 'selected' : ''}>${status}</option>`).join('')}
      </select></td>
    </tr>`).join('');
}

function bindAdminForms() {
  const newArtworkForm = document.getElementById('newArtworkForm');
  if (newArtworkForm.dataset.adminBound) return;
  newArtworkForm.dataset.adminBound = 'true';
  newArtworkForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!hasPermission('artwork:manage')) return;
    const form = event.currentTarget;
    const artworks = getGalleryArtworks();
    const image = document.getElementById('newArtImage').value.trim();
    if (!/^https?:\/\//i.test(image)) {
      document.getElementById('artworkAdminStatus').textContent = 'Use an https:// or http:// image URL.';
      return;
    }

    artworks.push({
      id: artworks.reduce((max, art) => Math.max(max, Number(art.id) || 0), 0) + 1,
      title: document.getElementById('newArtTitle').value.trim(),
      artistKey: document.getElementById('newArtArtist').value,
      medium: document.getElementById('newArtMedium').value.trim(),
      price: Number(document.getElementById('newArtPrice').value),
      image,
      description: document.getElementById('newArtDescription').value.trim(),
      available: document.getElementById('newArtAvailable').checked,
      featured: false
    });

    try {
      saveGalleryArtworks(artworks);
      form.reset();
      refreshAdmin();
      document.getElementById('artworkAdminStatus').textContent = 'Artwork added to this browser’s catalog.';
    } catch (error) {
      document.getElementById('artworkAdminStatus').textContent = 'Could not save artwork in this browser.';
    }
  });

  document.getElementById('newExhibitionForm').addEventListener('submit', event => {
    event.preventDefault();
    if (!hasPermission('exhibitions:manage')) return;
    const form = event.currentTarget;
    const start = document.getElementById('newExhibitionStart').value;
    const end = document.getElementById('newExhibitionEnd').value;
    const status = document.getElementById('exhibitionAdminStatus');
    if (end < start) {
      status.textContent = 'End date must be on or after the start date.';
      return;
    }

    const exhibitions = getGalleryExhibitions();
    exhibitions.push({
      name: document.getElementById('newExhibitionName').value.trim(),
      artistKey: document.getElementById('newExhibitionArtist').value,
      start,
      end,
      location: document.getElementById('newExhibitionLocation').value.trim()
    });

    try {
      saveGalleryExhibitions(exhibitions);
      form.reset();
      refreshAdmin();
      status.textContent = 'Exhibition added to this browser’s schedule.';
    } catch (error) {
      status.textContent = 'Could not save exhibition in this browser.';
    }
  });

  document.getElementById('adminArtworkList').addEventListener('submit', event => {
    const form = event.target.closest('form[data-edit-artwork]');
    if (!form) return;
    event.preventDefault();
    if (!hasPermission('artwork:manage')) return;
    const formData = new FormData(form);
    const id = Number(form.dataset.editArtwork);
    const image = String(formData.get('image')).trim();
    if (!/^https?:\/\//i.test(image)) {
      window.alert('Use an https:// or http:// image URL.');
      return;
    }
    const updated = getGalleryArtworks().map(art => art.id === id ? {
      ...art,
      title: String(formData.get('title')).trim(),
      artistKey: String(formData.get('artistKey')),
      medium: String(formData.get('medium')).trim(),
      price: Number(formData.get('price')),
      image,
      description: String(formData.get('description')).trim(),
      available: formData.has('available'),
      featured: formData.has('featured')
    } : art);
    saveGalleryArtworks(updated);
    refreshAdmin();
  });

  document.getElementById('adminExhibitions').addEventListener('submit', event => {
    const form = event.target.closest('form[data-edit-exhibition]');
    if (!form) return;
    event.preventDefault();
    if (!hasPermission('exhibitions:manage')) return;
    const formData = new FormData(form);
    const start = String(formData.get('start'));
    const end = String(formData.get('end'));
    if (end < start) {
      window.alert('End date must be on or after the start date.');
      return;
    }
    const index = Number(form.dataset.editExhibition);
    const exhibitions = getGalleryExhibitions();
    exhibitions[index] = {
      name: String(formData.get('name')).trim(),
      artistKey: String(formData.get('artistKey')),
      start,
      end,
      location: String(formData.get('location')).trim()
    };
    saveGalleryExhibitions(exhibitions);
    refreshAdmin();
  });

  document.getElementById('adminArtworkList').addEventListener('click', event => {
    const button = event.target.closest('[data-delete-artwork]');
    if (!button || !hasPermission('artwork:manage') ||
        !window.confirm('Delete this artwork from this browser’s catalog?')) return;
    saveGalleryArtworks(getGalleryArtworks().filter(art => art.id !== Number(button.dataset.deleteArtwork)));
    refreshAdmin();
  });

  document.getElementById('adminExhibitions').addEventListener('click', event => {
    const button = event.target.closest('[data-delete-exhibition]');
    if (!button || !hasPermission('exhibitions:manage') ||
        !window.confirm('Delete this exhibition from this browser’s schedule?')) return;
    const exhibitions = getGalleryExhibitions();
    exhibitions.splice(Number(button.dataset.deleteExhibition), 1);
    saveGalleryExhibitions(exhibitions);
    refreshAdmin();
  });

  document.getElementById('adminBookings').addEventListener('click', event => {
    const button = event.target.closest('[data-delete-booking]');
    if (!button || !hasPermission('bookings:manage')) return;
    const ref = button.dataset.deleteBooking;
    const bookings = readLocalBookings();
    const booking = bookings.find(item => item.ref === ref);
    if (!booking || booking.status === 'Cancelled' ||
        !window.confirm('Cancel this booking?')) return;
    booking.status = 'Cancelled';
    try {
      localStorage.setItem('artisanBookings', JSON.stringify(bookings));
    } catch (error) {
      document.getElementById('adminBookingStatus').textContent =
        'Could not cancel the booking in this browser.';
      return;
    }
    renderAdminBookings();
    document.getElementById('adminBookingStatus').textContent = 'Booking cancelled.';
  });

  document.getElementById('adminInquiries').addEventListener('change', event => {
    const select = event.target.closest('[data-inquiry-status]');
    if (!select || !hasPermission('inquiries:manage')) return;
    const inquiries = readArtworkInquiries().map(inquiry =>
      inquiry.id === select.dataset.inquiryStatus ? { ...inquiry, status: select.value } : inquiry
    );
    localStorage.setItem('artisanArtworkInquiries', JSON.stringify(inquiries));
  });

  document.getElementById('adminSubmissions').addEventListener('click', event => {
    const button = event.target.closest('[data-review-submission]');
    if (!button || !hasPermission('submissions:review')) return;
    const status = document.getElementById('adminSubmissionStatus');
    const submissions = readArtistSubmissions();
    const submission = submissions.find(item => item.id === button.dataset.reviewSubmission);
    if (!submission || submission.status !== 'Pending review') return;

    if (button.dataset.decision === 'decline') {
      submission.status = 'Declined';
      try {
        localStorage.setItem('artisanArtistSubmissions', JSON.stringify(submissions));
        refreshAdmin();
        status.textContent = 'Submission declined.';
      } catch (error) {
        status.textContent = 'Could not save the review decision in this browser.';
      }
      return;
    }

    const artworks = getGalleryArtworks();
    if (artworks.some(artwork => artwork.submissionId === submission.id)) {
      status.textContent = 'This submission has already been published.';
      return;
    }

    const artists = getGalleryArtists();
    if (!artists.some(artist => artist.key === submission.artistKey)) {
      artists.push({
        key: submission.artistKey,
        name: submission.artist,
        location: 'Artisan Gallery',
        medium: submission.medium,
        bio: `${submission.artist} is an exhibiting artist at Artisan Gallery.`
      });
    }

    artworks.push({
      id: artworks.reduce((max, artwork) => Math.max(max, Number(artwork.id) || 0), 0) + 1,
      submissionId: submission.id,
      title: submission.title,
      artistKey: submission.artistKey,
      medium: submission.medium,
      description: submission.description,
      image: submission.image,
      price: 0,
      available: true,
      featured: false
    });
    submission.status = 'Approved';

    try {
      saveGalleryArtists(artists);
      saveGalleryArtworks(artworks);
      localStorage.setItem('artisanArtistSubmissions', JSON.stringify(submissions));
      refreshAdmin();
      status.textContent = 'Submission approved and published in this browser’s catalog.';
    } catch (error) {
      status.textContent = 'Could not publish the submission in this browser.';
    }
  });
}

function refreshAdmin() {
  const account = getCurrentAccount();
  renderAdminDashboard(account);
}

document.addEventListener('DOMContentLoaded', () => {
  const account = requireAccountRole('administrator');
  if (account) renderAdminDashboard(account);
});
