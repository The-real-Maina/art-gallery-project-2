# art-gallery-project-2
A web-based art gallery to showcase and browse artwork" helps people (and future you) understand the project at a glance.
# Artisan Gallery

A multi-page art gallery website built with HTML, CSS, and vanilla JavaScript. No build step or backend needed.

## Features
- Artworks stored in one data file (`data.js`) and rendered with JavaScript
- Search, artist filter, and sorting on the Artists page
- Lightbox viewer with previous/next buttons, arrow-key navigation, and Esc to close
- Exhibition schedule table
- Visit booking form with validation (blocks past dates)
- Mobile-friendly menu and responsive layout
- About page with opening hours and links
- Customer and artist dashboard previews, plus an admin overview
- Browser-local customer and artist sign-in and registration

## Pages
- `index.html`: Home and featured artworks
- `exhibitions.html`: Exhibition schedule
- `artists.html`: Browse, search, filter, and sort artworks
- `booking.html`: Booking form
- `about.html`: About the gallery
- `login.html` and `register.html`: Browser-local account flow
- `customer.html`: Customer bookings and saved-artwork overview
- `artist.html`: Artist submission workspace
- `admin.html`: Gallery administration overview

## Accounts and dashboards
This project is a static front-end demo. Customer and artist accounts, salted PBKDF2 password hashes, and the active session are stored in the current browser; the password itself is not stored or sent. This is not server authentication or trustworthy access control, and there is no email verification or account recovery. Do not reuse real passwords or use these pages to protect private data. Customer bookings and favourites and artist drafts are also browser-local. The admin page is an unrestricted preview. Connect a trusted backend before using real accounts, admin access, or shared data.

## Adding an artwork
Open `data.js` and add an object to `ARTWORKS`. If the artist is new, add them to `ARTISTS` first. Every page updates automatically.

## Run locally
Open `index.html` in your browser.