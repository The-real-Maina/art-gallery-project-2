const GALLERY_ARTWORKS_KEY = 'artisanGalleryArtworkCatalog';
const GALLERY_EXHIBITIONS_KEY = 'artisanGalleryExhibitionSchedule';
const GALLERY_ARTISTS_KEY = 'artisanGalleryArtistProfiles';

function readGalleryList(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback.slice();
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) throw new Error('Stored gallery data is not a list.');
    return value;
  } catch (error) {
    throw new Error(`Could not load gallery data: ${error.message}`);
  }
}

function getGalleryArtworks() {
  return readGalleryList(GALLERY_ARTWORKS_KEY, ARTWORKS);
}

function getGalleryExhibitions() {
  return readGalleryList(GALLERY_EXHIBITIONS_KEY, EXHIBITIONS);
}

function getGalleryArtists() {
  const profiles = readGalleryList(GALLERY_ARTISTS_KEY, []);
  const artists = ARTISTS.slice();
  profiles.forEach(profile => {
    const index = artists.findIndex(artist => artist.key === profile.key);
    if (index === -1) artists.push(profile);
    else artists[index] = Object.assign({}, artists[index], profile);
  });
  return artists;
}

function saveGalleryArtworks(artworks) {
  localStorage.setItem(GALLERY_ARTWORKS_KEY, JSON.stringify(artworks));
}

function saveGalleryExhibitions(exhibitions) {
  localStorage.setItem(GALLERY_EXHIBITIONS_KEY, JSON.stringify(exhibitions));
}

function saveGalleryArtists(artists) {
  localStorage.setItem(GALLERY_ARTISTS_KEY, JSON.stringify(artists));
}

function formatArtworkPrice(price) {
  const amount = Number(price);
  if (price === null || price === undefined || price === '' || !Number.isFinite(amount) || amount < 0) {
    return 'Price on request';
  }
  return `KES ${amount.toLocaleString('en-KE')}`;
}

function getGalleryArtist(key) {
  return getGalleryArtists().find(artist => artist.key === key);
}
