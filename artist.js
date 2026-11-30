const ARTIST_SUBMISSIONS_KEY = 'artisanArtistSubmissions';

function loadArtistSubmissions() {
  try {
    const submissions = JSON.parse(localStorage.getItem(ARTIST_SUBMISSIONS_KEY) || '[]');
    return Array.isArray(submissions) ? submissions : [];
  } catch (error) {
    return [];
  }
}

function renderArtistSubmissions(account) {
  const submissions = loadArtistSubmissions().filter(submission => submission.accountId === account.id);
  const list = document.getElementById('submissionList');
  document.getElementById('submissionsEmpty').hidden = submissions.length > 0;
  list.innerHTML = submissions.map(submission => `
    <li class="submission-item">
      <strong>${escapeHtml(submission.title)}</strong>
      <span>${escapeHtml(submission.medium)} · ${escapeHtml(submission.status)}</span>
      <p>${escapeHtml(submission.description)}</p>
      <small>Submitted ${escapeHtml(new Date(submission.createdAt).toLocaleDateString())}</small>
    </li>`).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('submissionForm');
  if (!form) return;
  const account = requireAccountRole('artist');
  if (!account) return;
  document.getElementById('accountGreeting').textContent = `Welcome, ${account.name}.`;
  document.getElementById('artistName').value = account.name;

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!hasPermission('submissions:create')) return;
    const status = document.getElementById('submissionStatus');
    const image = document.getElementById('artImage').value.trim();
    if (!/^https:\/\//i.test(image)) {
      status.textContent = 'Use a secure https:// image URL for your artwork.';
      return;
    }

    const submission = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      accountId: account.id,
      artistKey: `artist-${account.id}`,
      artist: account.name,
      title: document.getElementById('artTitle').value.trim(),
      medium: document.getElementById('artMedium').value.trim(),
      description: document.getElementById('artDescription').value.trim(),
      image,
      status: 'Pending review',
      createdAt: new Date().toISOString()
    };

    try {
      const submissions = loadArtistSubmissions();
      submissions.unshift(submission);
      localStorage.setItem(ARTIST_SUBMISSIONS_KEY, JSON.stringify(submissions));
    } catch (error) {
      status.textContent = 'Could not save your submission in this browser.';
      return;
    }

    form.reset();
    document.getElementById('artistName').value = account.name;
    status.textContent = 'Submitted for gallery review. This demo stores it in the current browser.';
    renderArtistSubmissions(account);
  });

  renderArtistSubmissions(account);
});
