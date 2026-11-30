const AUTH_USERS_KEY = 'artisanUsers';
const AUTH_SESSION_KEY = 'artisanSession';
const PASSWORD_ITERATIONS = 120000;
const ACCOUNT_ROLES = [
  'customer',
  'artist',
  'administrator',
  'curator',
  'tour-guide',
  'collector',
  'booking-officer'
];
const ROLE_DASHBOARDS = {
  customer: 'customer.html',
  artist: 'artist.html',
  administrator: 'admin.html',
  curator: 'curator.html',
  'tour-guide': 'tour-guide.html',
  collector: 'collector.html',
  'booking-officer': 'booking-officer.html'
};
const ROLE_PERMISSIONS = {
  customer: ['dashboard:customer', 'bookings:cancel-own', 'artworks:favourite'],
  artist: ['dashboard:artist', 'submissions:create', 'submissions:view-own', 'artworks:favourite'],
  administrator: [
    'dashboard:administrator',
    'artwork:manage',
    'exhibitions:manage',
    'bookings:view-all',
    'bookings:manage',
    'inquiries:manage',
    'submissions:review'
  ],
  curator: ['dashboard:curator', 'exhibitions:manage'],
  'tour-guide': ['dashboard:tour-guide', 'tours:manage'],
  collector: ['dashboard:collector', 'artworks:favourite', 'inquiries:view-own'],
  'booking-officer': [
    'dashboard:booking-officer',
    'bookings:view-all',
    'bookings:check-in',
    'bookings:cancel'
  ]
};

function readAuthUsers() {
  const saved = localStorage.getItem(AUTH_USERS_KEY);
  if (!saved) return [];

  let users;
  try {
    users = JSON.parse(saved);
  } catch (error) {
    throw new Error('Saved account data could not be read. Clear this site’s local storage and try again.');
  }

  if (!Array.isArray(users)) {
    throw new Error('Saved account data is invalid. Clear this site’s local storage and try again.');
  }
  return users;
}

function randomHex(byteCount) {
  const bytes = crypto.getRandomValues(new Uint8Array(byteCount));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function toBase64(bytes) {
  return btoa(String.fromCharCode.apply(null, Array.from(bytes)));
}

async function hashPassword(password, salt) {
  if (!crypto.subtle) {
    throw new Error('Password hashing is unavailable in this browser. Open the site through HTTPS or localhost.');
  }

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2',
    hash: 'SHA-256',
    salt: Uint8Array.from(salt.match(/.{2}/g), byte => parseInt(byte, 16)),
    iterations: PASSWORD_ITERATIONS
  }, key, 256);
  return toBase64(new Uint8Array(bits));
}

function setCurrentAccount(user) {
  const account = { id: user.id, name: user.name, email: user.email, role: user.role };
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(account));
  return account;
}

function getCurrentAccount() {
  try {
    const account = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || 'null');
    if (!account || !ACCOUNT_ROLES.includes(account.role)) return null;
    return account;
  } catch (error) {
    return null;
  }
}

function hasPermission(permission) {
  const account = getCurrentAccount();
  return Boolean(account && ROLE_PERMISSIONS[account.role].includes(permission));
}

function requirePermission(permission) {
  const account = getCurrentAccount();
  if (account && ROLE_PERMISSIONS[account.role].includes(permission)) return account;
  window.location.replace('login.html');
  return null;
}

function requireAccountRole(role) {
  return requirePermission(`dashboard:${role}`);
}

function showAuthError(status, error) {
  status.textContent = error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.';
}

function setupRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  const status = document.getElementById('registerStatus');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    status.textContent = '';

    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim().toLowerCase();
    const role = document.getElementById('registerRole').value;
    const password = document.getElementById('registerPassword').value;

    if (!ACCOUNT_ROLES.includes(role)) {
      status.textContent = 'Choose one of the listed gallery roles.';
      return;
    }

    try {
      const users = readAuthUsers();
      if (users.some(user => user.email === email)) {
        status.textContent = 'An account with this email already exists. Sign in instead.';
        return;
      }

      const alreadySignedIn = typeof getCurrentAccount === 'function' && getCurrentAccount();
      const guestFavourites = !alreadySignedIn && typeof getFavs === 'function' ? getFavs() : [];
      const salt = randomHex(16);
      const user = {
        id: randomHex(16),
        name,
        email,
        role,
        salt,
        passwordHash: await hashPassword(password, salt)
      };
      users.push(user);
      localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
      localStorage.setItem(`artisanFavourites:${user.id}`, JSON.stringify(guestFavourites));

      try {
        setCurrentAccount(user);
      } catch (error) {
        status.textContent = 'Your account was created, but this browser could not start a session. Please sign in.';
        return;
      }

      window.location.href = ROLE_DASHBOARDS[role];
    } catch (error) {
      showAuthError(status, error);
    }
  });
}

function setupLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  const status = document.getElementById('loginStatus');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    status.textContent = '';

    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;

    try {
      const user = readAuthUsers().find(account => account.email === email);
      if (!user || !user.salt || !user.passwordHash) {
        status.textContent = 'Email or password does not match an account. You can register for a new account.';
        return;
      }

      const candidate = await hashPassword(password, user.salt);
      if (candidate !== user.passwordHash) {
        status.textContent = 'Email or password does not match an account. You can register for a new account.';
        return;
      }

      setCurrentAccount(user);
      window.location.href = ROLE_DASHBOARDS[user.role] || 'login.html';
    } catch (error) {
      showAuthError(status, error);
    }
  });
}

function setupLogout() {
  const button = document.getElementById('logoutButton');
  if (!button) return;

  button.addEventListener('click', () => {
    localStorage.removeItem(AUTH_SESSION_KEY);
    window.location.href = 'login.html';
  });
}

function setupAccountNavigation() {
  const account = getCurrentAccount();
  if (!account) return;

  const signInLink = document.querySelector('.main-nav a[href="login.html"]');
  if (!signInLink) return;

  signInLink.href = ROLE_DASHBOARDS[account.role];
  signInLink.textContent = 'My account';
  signInLink.setAttribute('aria-label', 'Open your account dashboard');
}

function setupRoleSidebar() {
  document.querySelectorAll('.workspace-sidebar [data-permission]').forEach(link => {
    if (!hasPermission(link.dataset.permission)) link.remove();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  setupRegisterForm();
  setupLoginForm();
  setupAccountNavigation();
  setupRoleSidebar();
  setupLogout();
});
