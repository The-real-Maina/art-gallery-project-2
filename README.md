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
- Dashboards for customers, artists, administrators, curators, tour guides, art collectors, and booking officers
- Role-specific workflows: visitors manage bookings and favourites; artists submit works; curators manage exhibitions; guides schedule tours; collectors track enquiries; booking officers check in or cancel visitors
- Browser-local account registration and sign-in for demo roles
- Central role-permission rules for dashboard access and role-specific actions
- Artwork pricing, availability, and local inquiry tracking (no payment processing)
- Artist profiles and searchable monthly exhibition calendar
- Browser-local admin tools for artwork, exhibition, booking, and inquiry management
- Artist-submission review and publishing workflow
- Price and availability filters, booking-slot capacity, and account-specific favourites
- Accessible keyboard navigation and a responsive collapsible menu
- Contextual sidebars for role workspaces and collection filters, with a mobile-friendly stacked layout
- Recently viewed artworks, daily artwork, curated trails, and a client-side style quiz
- QR artwork labels, dimension visualizer, artwork-history timeline, and printable collection catalogue
- Calendar downloads for exhibitions, locally stored feedback and private artwork notes
- Browser-local exhibition reviews, followed-artist lists with upcoming shows, and printable QR booking tickets with booking-desk reference lookup
- Gallery-wall planner, favourites import/export, fullscreen slideshow, and medium filtering
- Expanded artist roster featuring painting, photography, sculpture, ceramics, textiles, printmaking, ink, and digital illustration

## Pages
- `index.html`: Home and featured artworks
- `exhibitions.html`: Exhibition schedule
- `artists.html`: Browse, search, filter, and sort artworks
- `booking.html`: Booking form
- `about.html`: About the gallery
- `login.html` and `register.html`: Browser-local account flow
- `customer.html`: Customer bookings, cancellations, and saved-artwork overview
- `artist.html`: Submit artwork for review and track decisions
- `admin.html`: Manage artworks, exhibitions, enquiries, bookings, and artist submissions
- `curator.html`: Create, edit, and remove exhibitions
- `tour-guide.html`: Plan and cancel guided tours for scheduled exhibitions
- `collector.html`: Saved-artwork shortlist and enquiry tracking
- `booking-officer.html`: Review bookings, check visitors in, and cancel reservations
- `artist-profile.html`: Artist biography and artwork portfolio

## Accounts and dashboards
This project is a static front-end class demo. Role choices, accounts, salted PBKDF2 password hashes, the active session, catalog edits, exhibitions, bookings and their check-in/cancellation status, guided tours, favourites, artist submissions, and artwork inquiries are stored in the current browser only. The app applies a role-permission matrix to dashboard access and role-specific actions, but anyone can choose a role or edit browser storage; this demonstrates RBAC and is not secure authorization. Booking capacity is limited to 30 visitors per hourly slot in this demo. Inquiries do not send email, sales do not take payment, and there is no email verification or account recovery. Use test data and made-up passwords only. A server/backend and payment provider would be required for real accounts, permissions, shared data, communications, or purchases.

The additional visitor features are frontend-only and use browser APIs, generated downloads, and `localStorage`; ratings, reviews, notes, followed artists, wall layouts, and favourites do not sync to the gallery. QR artwork labels and booking tickets load the QRCode.js browser library from cdnjs when requested; booking tickets encode only the booking reference, which the booking desk checks against bookings saved in that browser.

New starter artworks are added once to existing browser-saved catalogues without replacing their existing edits. Artist profiles and artwork metadata are defined in `data.js`.

## Adding an artwork
Open `data.js` and add an object to `ARTWORKS`. If the artist is new, add them to `ARTISTS` first. Every page updates automatically.

## Run locally
Open `index.html` in your browser.