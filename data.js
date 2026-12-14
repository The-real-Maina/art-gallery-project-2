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
    key: 'Janny',
    name: 'Janny Akinyi',
    location: 'Nyeri, Kenya',
    medium: 'Contemporary painting',
    bio: 'Janny Akinyi creates colourful contemporary works inspired by Kenyan landscapes, culture, and everyday life.'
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
  },
  {
    key: 'Amina',
    name: 'Amina Njoroge',
    location: 'Nairobi, Kenya',
    medium: 'Digital illustration and collage',
    bio: 'Amina Njoroge combines digital drawing and layered collage to explore memory, movement, and everyday city life.'
  },
  {
    key: 'Zanele',
    name: 'Zanele Dlamini',
    location: 'Cape Town, South Africa',
    medium: 'Sculpture and ceramics',
    bio: 'Zanele Dlamini creates tactile forms in clay and reclaimed materials, balancing organic shapes with clean lines.'
  },
  {
    key: 'Kofi',
    name: 'Kofi Mensah',
    location: 'Accra, Ghana',
    medium: 'Photography',
    bio: 'Kofi Mensah makes carefully observed photographs of changing landscapes, architecture, and daily life.'
  },
  {
    key: 'Leila',
    name: 'Leila Haddad',
    location: 'Casablanca, Morocco',
    medium: 'Textile art and ceramics',
    bio: 'Leila Haddad works with woven fibres and glazed surfaces to create contemporary pieces shaped by colour and texture.'
  },
  {
    key: 'Maya',
    name: 'Maya Rivera',
    location: 'Oaxaca, Mexico',
    medium: 'Printmaking',
    bio: 'Maya Rivera uses linocut and screen printing to build graphic compositions from botanical forms and bold geometry.'
  },
  {
    key: 'Sora',
    name: 'Sora Tanaka',
    location: 'Kyoto, Japan',
    medium: 'Ink and watercolour',
    bio: 'Sora Tanaka brings ink, watercolour, and open space together in quietly expressive works on paper.'
  },
  {
    key: 'Ravi',
    name: 'Ravi Patel',
    location: 'Ahmedabad, India',
    medium: 'Watercolour and mixed media',
    bio: 'Ravi Patel layers transparent washes and fine marks to study light, colour, and the rhythm of built spaces.'
  }
];

const ARTWORKS = [
   {
    id: 101,
    title: 'Nyeri Highlands in Colour',
    artistKey: 'Janny',
    image: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=500',
    featured: true,
    medium: 'Acrylic on canvas',
    description: 'A vibrant contemporary painting inspired by the green hills and changing light of Nyeri.',
    price: 38000,
    available: true,
    style: 'Contemporary',
    color: 'Multicolour',
    dimensions: '90 x 70 cm',
    auctionEnd: '2027-02-15T18:00:00'
  },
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
  },
  {
    id: 5,
    title: 'After the Rain',
    artistKey: 'Amina',
    image: 'https://images.unsplash.com/photo-1549490349-8643362247b5?w=500',
    featured: true,
    medium: 'Digital illustration on archival paper',
    description: 'A layered city scene built from expressive shapes and reflections after a passing shower.',
    price: 42000,
    available: true,
    style: 'Digital illustration',
    color: 'Teal',
    dimensions: '60 x 80 cm'
  },
  {
    id: 6,
    title: 'Between Two Streets',
    artistKey: 'Amina',
    image: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=500',
    medium: 'Paper collage',
    description: 'Cut paper forms create a playful map of movement through a busy neighbourhood.',
    price: 36000,
    available: true,
    style: 'Collage',
    color: 'Multicolour',
    dimensions: '50 x 70 cm'
  },
  {
    id: 7,
    title: 'Rooted Form',
    artistKey: 'Zanele',
    image: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=500',
    featured: true,
    medium: 'Hand-built ceramic sculpture',
    description: 'A sculptural vessel with a softly irregular silhouette and a richly textured surface.',
    price: 78000,
    available: true,
    style: 'Sculpture',
    color: 'Terracotta',
    dimensions: '35 x 48 cm'
  },
  {
    id: 8,
    title: 'Quiet Geometry',
    artistKey: 'Zanele',
    image: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=500',
    medium: 'Reclaimed wood and metal sculpture',
    description: 'Contrasting natural grain and clean metal lines form a compact, balanced composition.',
    price: 92000,
    available: true,
    style: 'Sculpture',
    color: 'Brown',
    dimensions: '42 x 55 cm'
  },
  {
    id: 9,
    title: 'First Light, Accra',
    artistKey: 'Kofi',
    image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=500',
    featured: true,
    medium: 'Archival pigment photograph',
    description: 'A calm early-morning view that draws attention to changing light and distant detail.',
    price: 48000,
    available: true,
    style: 'Photography',
    color: 'Gold',
    dimensions: '50 x 70 cm'
  },
  {
    id: 10,
    title: 'Lines of the Coast',
    artistKey: 'Kofi',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=500',
    medium: 'Landscape photography',
    description: 'A study of shoreline, water, and land in a quiet, layered composition.',
    price: 52000,
    available: true,
    style: 'Photography',
    color: 'Blue',
    dimensions: '60 x 90 cm'
  },
  {
    id: 11,
    title: 'Woven Passage',
    artistKey: 'Leila',
    image: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=500',
    featured: true,
    medium: 'Handwoven textile',
    description: 'A wall textile built from interlaced bands of colour and varied fibre textures.',
    price: 68000,
    available: true,
    style: 'Textile art',
    color: 'Multicolour',
    dimensions: '80 x 110 cm'
  },
  {
    id: 12,
    title: 'Blue Vessel Study',
    artistKey: 'Leila',
    image: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=500',
    medium: 'Glazed stoneware',
    description: 'A hand-finished ceramic vessel with a deep blue glaze and a softly rounded profile.',
    price: 39000,
    available: true,
    style: 'Ceramics',
    color: 'Blue',
    dimensions: '24 x 32 cm'
  },
  {
    id: 13,
    title: 'Garden at Dusk',
    artistKey: 'Maya',
    image: 'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?w=500',
    medium: 'Linocut print on paper',
    description: 'Carved lines and layered ink create a graphic garden scene at the edge of evening.',
    price: 28000,
    available: true,
    style: 'Printmaking',
    color: 'Green',
    dimensions: '42 x 59 cm'
  },
  {
    id: 14,
    title: 'Sun Through Leaves',
    artistKey: 'Maya',
    image: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=500',
    medium: 'Two-colour screen print',
    description: 'A limited-palette print that uses repeated shapes to suggest shifting sunlight.',
    price: 32000,
    available: true,
    style: 'Printmaking',
    color: 'Yellow',
    dimensions: '40 x 50 cm'
  },
  {
    id: 15,
    title: 'Still Water, Open Sky',
    artistKey: 'Sora',
    image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=500',
    medium: 'Ink wash on paper',
    description: 'A spare ink composition that leaves room for the viewer to imagine the surrounding landscape.',
    price: 57000,
    available: true,
    style: 'Ink wash',
    color: 'Black and white',
    dimensions: '55 x 75 cm'
  },
  {
    id: 16,
    title: 'Mountain in Soft Light',
    artistKey: 'Sora',
    image: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=500',
    medium: 'Watercolour and ink on paper',
    description: 'Transparent washes and fine ink marks describe a distant ridge in changing light.',
    price: 61000,
    available: true,
    style: 'Watercolour',
    color: 'Blue',
    dimensions: '60 x 80 cm'
  },
  {
    id: 17,
    title: 'Courtyard in Ochre',
    artistKey: 'Ravi',
    image: 'https://images.unsplash.com/photo-1561214115-f2f134cc4912?w=500',
    medium: 'Watercolour on cotton paper',
    description: 'Warm washes and precise lines frame a sunlit architectural space.',
    price: 46000,
    available: true,
    style: 'Watercolour',
    color: 'Ochre',
    dimensions: '48 x 64 cm'
  },
  {
    id: 18,
    title: 'Blue Grid, Open Window',
    artistKey: 'Ravi',
    image: 'https://images.unsplash.com/photo-1536924940846-227afb31e2a5?w=500',
    medium: 'Mixed media on paper',
    description: 'A study of windows and repeating forms, combining translucent washes with fine drawn lines.',
    price: 51000,
    available: true,
    style: 'Geometric',
    color: 'Blue',
    dimensions: '58 x 76 cm'
  }
];

// EXHIBITIONS (dates are YYYY-MM-DD; the status badge is worked out from today's date)
const EXHIBITIONS = [
  { name: 'African Expressions', artistKey: 'John', start: '2026-11-20', end: '2026-12-15', location: 'Main Hall' },
  { name: 'The Art of Stillness', artistKey: 'Jane', start: '2026-12-05', end: '2026-12-28', location: 'West Wing' },
  { name: 'Modern Perspectives', artistKey: 'David', start: '2027-01-10', end: '2027-02-10', location: 'East Gallery' }
];