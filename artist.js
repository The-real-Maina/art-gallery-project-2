function loadArtistDrafts(accountId) {
  try {
    const drafts = JSON.parse(localStorage.getItem(`artisanArtistDrafts:${accountId}`) || '[]');
    return Array.isArray(drafts) ? drafts : [];
  } catch (error) {
    return [];
  }
}

function renderArtistDrafts(account) {
  const drafts = loadArtistDrafts(account.id);
  const list = document.getElementById('submissionList');
  document.getElementById('submissionsEmpty').hidden = drafts.length > 0;
  list.innerHTML = drafts.map(draft => `
    <li class="submission-item">
      <strong>${escapeHtml(draft.title)}</strong>
      <span>${escapeHtml(draft.artist)} · ${escapeHtml(draft.medium)}</span>
      <p>${escapeHtml(draft.description)}</p>
      <small>Saved ${escapeHtml(draft.savedAt)}</small>
    </li>`).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('submissionForm');
  if (!form) return;
  const account = requireAccountRole('artist');
  if (!account) return;
  document.getElementById('accountGreeting').textContent = `Welcome, ${account.name}.`;

  form.addEventListener('submit', event => {
    event.preventDefault();
    const draft = {
      artist: document.getElementById('artistName').value.trim(),
      title: document.getElementById('artTitle').value.trim(),
      medium: document.getElementById('artMedium').value.trim(),
      description: document.getElementById('artDescription').value.trim(),
      savedAt: new Date().toLocaleDateString()
    };
    const drafts = loadArtistDrafts(account.id);
    drafts.unshift(draft);
    try {
      localStorage.setItem(`artisanArtistDrafts:${account.id}`, JSON.stringify(drafts));
    } catch (error) {
      document.getElementById('submissionStatus').textContent = 'Could not save this draft in your browser.';
      return;
    }

    form.reset();
    document.getElementById('submissionStatus').textContent = 'Draft saved in this browser only.';
    renderArtistDrafts(account);
  });

  renderArtistDrafts(account);
});
