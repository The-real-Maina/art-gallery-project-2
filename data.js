// ARTWORK DATA
// To add a new artwork, add one object to ARTWORKS below.
// To add a new artist, add one object to ARTISTS first, then use its key in ARTWORKS.
// Every page (home, artists, lightbox, filter, search) updates automatically.

const ARTISTS = [
  {
    key: 'Jane',
    name: 'Jane Doe',
    location: 'Nairobi, Kenya',
    medium: 'Contemporary painting',
    bio: 'Jane Doe explores colour, memory, and everyday life through expressive contemporary paintings.'
  },
  {
    key: 'John',
    name: 'John Smith',
    location: 'Mombasa, Kenya',
    medium: 'Mixed media',
    bio: 'John Smith brings together bold forms and mixed-media techniques inspired by East African culture.'
  },
  {
    key: 'David',
    name: 'David Ochieng',
    location: 'Kisumu, Kenya',
    medium: 'Modern painting',
    bio: 'David Ochieng creates modern works that pair thoughtful composition with a vivid sense of place.'
  }
];

const ARTWORKS = [
  {
    id: 1,
    title: 'Colours of Expression',
    artistKey: 'Jane',
    image: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=500',
    featured: true,
    medium: 'Acrylic on canvas',
    description: 'A vibrant study of colour, gesture, and everyday inspiration.',
    price: 45000,
    available: true,
    style: 'Abstract',
    color: 'Multicolour',
    dimensions: '80 x 60 cm',
    auctionEnd: '2027-01-15T18:00:00'
  },
  {
    id: 2,
    title: 'African Expressions',
    artistKey: 'John',
    image: 'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?w=500',
    featured: true,
    medium: 'Mixed media on canvas',
    description: 'Layered forms celebrate contemporary African visual culture.',
    price: 62000,
    available: true,
    style: 'African contemporary',
    color: 'Orange',
    dimensions: '100 x 70 cm',
    auctionEnd: '2027-01-22T18:00:00'
  },
  {
    id: 3,
    title: 'The Art of Stillness',
    artistKey: 'Jane',
    image: 'https://images.unsplash.com/photo-1580136579312-94651dfd596d?w=500',
    featured: true,
    medium: 'Oil on canvas',
    description: 'A quiet composition inviting a slower look.',
    price: 38000,
    available: false,
    style: 'Minimalist',
    color: 'Blue',
    dimensions: '70 x 50 cm'
  },
  {
    id: 4,
    title: 'Modern Perspectives',
    artistKey: 'David',
    image: 'https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=500',
    featured: true,
    medium: 'Acrylic on canvas',
    description: 'A contemporary view of shape, rhythm, and city life.',
    price: 54000,
    available: true,
    style: 'Modern',
    color: 'Red',
    dimensions: '90 x 65 cm',
    auctionEnd: '2027-02-01T18:00:00'
  }
];

// EXHIBITIONS (dates are YYYY-MM-DD; the status badge is worked out from today's date)
const EXHIBITIONS = [
  { name: 'African Expressions', artistKey: 'John', start: '2026-11-20', end: '2026-12-15', location: 'Main Hall' },
  { name: 'The Art of Stillness', artistKey: 'Jane', start: '2026-12-05', end: '2026-12-28', location: 'West Wing' },
  { name: 'Modern Perspectives', artistKey: 'David', start: '2027-01-10', end: '2027-02-10', location: 'East Gallery' }
];