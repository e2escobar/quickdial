// --- Constants & Defaults ---
const DEFAULT_DIALS = [
  { name: 'Google', url: 'https://www.google.com' },
  { name: 'YouTube', url: 'https://www.youtube.com' },
  { name: 'GitHub', url: 'https://github.com' },
  { name: 'Reddit', url: 'https://www.reddit.com' },
  { name: 'Wikipedia', url: 'https://www.wikipedia.org' }
];

const DEFAULT_SETTINGS = {
  theme: 'theme-material-dark',
  showSearch: true
};

// Colors for fallback initials badge
const BADGE_COLORS = [
  '#6366f1', // Indigo
  '#ec4899', // Pink
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#3b82f6', // Blue
  '#ef4444', // Red
  '#8b5cf6', // Violet
  '#06b6d4', // Cyan
  '#f97316'  // Orange
];

// --- Storage Helper wrapper ---
const Storage = {
  isExtension: typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local,

  get: function(keys, callback) {
    if (this.isExtension) {
      chrome.storage.local.get(keys, (result) => {
        // chrome.storage.local.get returns an object with the requested keys
        callback(result);
      });
    } else {
      const result = {};
      if (Array.isArray(keys)) {
        keys.forEach(k => {
          const val = localStorage.getItem(k);
          result[k] = val ? JSON.parse(val) : null;
        });
      } else if (typeof keys === 'object') {
        Object.keys(keys).forEach(k => {
          const val = localStorage.getItem(k);
          result[k] = val ? JSON.parse(val) : keys[k];
        });
      } else {
        const val = localStorage.getItem(keys);
        result[keys] = val ? JSON.parse(val) : null;
      }
      callback(result);
    }
  },

  set: function(items, callback) {
    if (this.isExtension) {
      chrome.storage.local.set(items, callback);
    } else {
      Object.keys(items).forEach(k => {
        localStorage.setItem(k, JSON.stringify(items[k]));
      });
      if (callback) callback();
    }
  }
};

// --- State Variables ---
let dialsList = [];
let currentSettings = { ...DEFAULT_SETTINGS };

// --- DOM Elements ---
const dialGrid = document.getElementById('dialGrid');
const searchSection = document.getElementById('searchSection');
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');

// Settings Drawer Elements
const settingsToggleBtn = document.getElementById('settingsToggleBtn');
const settingsDrawer = document.getElementById('settingsDrawer');
const settingsCloseBtn = document.getElementById('settingsCloseBtn');
const themeOptions = document.querySelectorAll('.theme-option');
const toggleSearchShow = document.getElementById('toggleSearchShow');
const exportConfigBtn = document.getElementById('exportConfigBtn');
const importConfigBtn = document.getElementById('importConfigBtn');
const importConfigInput = document.getElementById('importConfigInput');

// Dial Modal Elements
const dialModal = document.getElementById('dialModal');
const dialModalCloseBtn = document.getElementById('dialModalCloseBtn');
const dialForm = document.getElementById('dialForm');
const dialNameInput = document.getElementById('dialName');
const dialUrlInput = document.getElementById('dialUrl');
const dialIconUrlInput = document.getElementById('dialIconUrl');
const editDialIndexInput = document.getElementById('editDialIndex');
const dialDeleteBtn = document.getElementById('dialDeleteBtn');
const dialCancelBtn = document.getElementById('dialCancelBtn');
const modalTitle = document.getElementById('modalTitle');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  loadDataAndRender();
  setupEventListeners();
});

// --- Core Logic ---

// Fetch data from storage (dials and settings) and render UI
function loadDataAndRender() {
  Storage.get({ dials: null, settings: null }, (result) => {
    // Load Dials
    if (result.dials && Array.isArray(result.dials)) {
      dialsList = result.dials;
    } else {
      dialsList = [...DEFAULT_DIALS];
      Storage.set({ dials: dialsList });
    }

    // Load Settings
    if (result.settings) {
      currentSettings = { ...DEFAULT_SETTINGS, ...result.settings };
    } else {
      currentSettings = { ...DEFAULT_SETTINGS };
      Storage.set({ settings: currentSettings });
    }

    applySettings(currentSettings);
    renderGrid();
  });
}

// Apply settings state to the DOM
function applySettings(settings) {
  // Apply theme class to body
  document.body.className = '';
  document.body.classList.add(settings.theme || 'theme-deep-space');

  // Highlight active theme button in drawer
  themeOptions.forEach(btn => {
    if (btn.dataset.theme === settings.theme) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Toggle search bar visibility
  if (settings.showSearch) {
    searchSection.classList.remove('hidden');
    searchInput.focus();
  } else {
    searchSection.classList.add('hidden');
  }
  toggleSearchShow.checked = settings.showSearch;
}

// Generate colored background for fallback initials badge
function getFallbackStyle(domainName) {
  let hash = 0;
  for (let i = 0; i < domainName.length; i++) {
    hash = domainName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colorIndex = Math.abs(hash) % BADGE_COLORS.length;
  return BADGE_COLORS[colorIndex];
}

// Extract domain string (e.g. "github.com") and initial char
function getDomainMeta(urlStr) {
  try {
    const url = new URL(urlStr);
    const domain = url.hostname.replace('www.', '');
    const initial = domain.charAt(0);
    return { domain, initial };
  } catch (e) {
    // If not a valid URL (e.g. local file paths or relative URLs)
    const cleanStr = urlStr.replace(/(^\w+:|^)\/\//, '').replace('www.', '');
    return { domain: cleanStr || '?', initial: cleanStr ? cleanStr.charAt(0) : '?' };
  }
}

// Render the speed dial grid
function renderGrid() {
  // Clear grid
  dialGrid.innerHTML = '';

  // Render each dial card
  dialsList.forEach((dial, index) => {
    const { domain, initial } = getDomainMeta(dial.url);
    const fallbackColor = getFallbackStyle(domain);

    const dialWrapper = document.createElement('div');
    dialWrapper.className = 'dial-item-wrapper';

    // Edit button inside the wrapper
    const editTrigger = document.createElement('button');
    editTrigger.className = 'dial-edit-trigger';
    editTrigger.setAttribute('aria-label', `Edit ${dial.name}`);
    editTrigger.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="1"></circle>
        <circle cx="12" cy="5" r="1"></circle>
        <circle cx="12" cy="19" r="1"></circle>
      </svg>
    `;
    // Prevent navigating to the URL when edit trigger is clicked
    editTrigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openDialModal(index);
    });

    // Main dial card anchor
    const dialCard = document.createElement('a');
    dialCard.className = 'dial-card';
    dialCard.href = dial.url;
    dialCard.setAttribute('aria-label', dial.name);

    // Icon container
    const iconContainer = document.createElement('div');
    iconContainer.className = 'dial-icon-container';

    // Direct favicon loading from website or custom icon URL
    const imgEl = document.createElement('img');
    imgEl.className = 'dial-icon';
    imgEl.alt = `${dial.name} Favicon`;
    
    if (dial.customIconUrl) {
      imgEl.src = dial.customIconUrl;
    } else {
      imgEl.src = `https://${domain}/favicon.ico`;
    }

    // Handle image load error: try Google favicon service fallback first, then initials badge
    imgEl.onerror = () => {
      if (!imgEl.dataset.triedFallback) {
        imgEl.dataset.triedFallback = 'true';
        // Fall back to Google favicon cache
        imgEl.src = `https://www.google.com/s2/favicons?sz=64&domain=${domain}`;
      } else {
        imgEl.style.display = 'none';
        const fallbackBadge = document.createElement('div');
        fallbackBadge.className = 'dial-fallback-badge';
        fallbackBadge.style.backgroundColor = fallbackColor;
        fallbackBadge.textContent = initial;
        iconContainer.appendChild(fallbackBadge);
      }
    };

    iconContainer.appendChild(imgEl);

    // Text Label
    const textLabel = document.createElement('div');
    textLabel.className = 'dial-name';
    textLabel.textContent = dial.name;

    // Assemble Dial card
    dialCard.appendChild(iconContainer);
    dialCard.appendChild(textLabel);

    dialWrapper.appendChild(editTrigger);
    dialWrapper.appendChild(dialCard);
    dialGrid.appendChild(dialWrapper);
  });

  // Render "Add Dial" card at the end of the grid
  const addCard = document.createElement('div');
  addCard.className = 'dial-card add-card';
  addCard.setAttribute('role', 'button');
  addCard.setAttribute('aria-label', 'Add new shortcut');
  addCard.innerHTML = `
    <div class="add-icon-container">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="12" y1="5" x2="12" y2="19"></line>
        <line x1="5" y1="12" x2="19" y2="12"></line>
      </svg>
    </div>
    <div class="dial-name" style="opacity: 0.8;">Add Shortcut</div>
  `;
  addCard.addEventListener('click', () => openDialModal());
  dialGrid.appendChild(addCard);
}

// --- Modals and Settings Functionality ---

function setupEventListeners() {
  // Search Form Submission
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = searchInput.value.trim();
    if (query) {
      window.location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    }
  });

  // Settings Panel Toggles
  settingsToggleBtn.addEventListener('click', () => {
    settingsDrawer.classList.remove('hidden');
  });

  settingsCloseBtn.addEventListener('click', () => {
    settingsDrawer.classList.add('hidden');
  });

  // Close Settings drawer when clicking outside
  settingsDrawer.addEventListener('click', (e) => {
    if (e.target === settingsDrawer) {
      settingsDrawer.classList.add('hidden');
    }
  });

  // Theme selector functionality
  themeOptions.forEach(btn => {
    btn.addEventListener('click', () => {
      const selectedTheme = btn.dataset.theme;
      currentSettings.theme = selectedTheme;
      Storage.set({ settings: currentSettings }, () => {
        applySettings(currentSettings);
      });
    });
  });

  // Show/Hide Google Search input checkbox
  toggleSearchShow.addEventListener('change', (e) => {
    currentSettings.showSearch = e.target.checked;
    Storage.set({ settings: currentSettings }, () => {
      applySettings(currentSettings);
    });
  });

  // Shortcut add/edit modal events
  dialModalCloseBtn.addEventListener('click', closeDialModal);
  dialCancelBtn.addEventListener('click', closeDialModal);
  dialModal.addEventListener('click', (e) => {
    if (e.target === dialModal) closeDialModal();
  });

  // Submit shortcut form (Create or Update)
  dialForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = dialNameInput.value.trim();
    let url = dialUrlInput.value.trim();
    const customIconInputVal = dialIconUrlInput.value.trim();
    const indexStr = editDialIndexInput.value;

    const saveBtn = document.getElementById('dialSaveBtn');
    const originalBtnText = saveBtn.textContent;
    saveBtn.textContent = 'Saving...';
    saveBtn.disabled = true;

    // Ensure url starts with a protocol
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
    }

    // Process icon URL (download and convert to Base64)
    const customIconUrl = await processIconUrl(customIconInputVal);

    if (indexStr === '') {
      // Add new dial
      dialsList.push({ name, url, customIconUrl });
    } else {
      // Edit existing dial
      const index = parseInt(indexStr, 10);
      dialsList[index] = { name, url, customIconUrl };
    }

    Storage.set({ dials: dialsList }, () => {
      renderGrid();
      saveBtn.textContent = originalBtnText;
      saveBtn.disabled = false;
      closeDialModal();
    });
  });

  // Delete dial button click handler
  dialDeleteBtn.addEventListener('click', () => {
    const indexStr = editDialIndexInput.value;
    if (indexStr !== '') {
      const index = parseInt(indexStr, 10);
      dialsList.splice(index, 1);
      Storage.set({ dials: dialsList }, () => {
        renderGrid();
        closeDialModal();
      });
    }
  });

  // Export config to JSON file
  exportConfigBtn.addEventListener('click', () => {
    const dataStr = JSON.stringify({ dials: dialsList, settings: currentSettings }, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = url;
    downloadAnchor.download = 'quickdial_backup.json';
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    
    // Clean up
    document.body.removeChild(downloadAnchor);
    URL.revokeObjectURL(url);
  });

  // Trigger import input click
  importConfigBtn.addEventListener('click', () => {
    importConfigInput.click();
  });

  // Handle selected configuration file upload
  importConfigInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = JSON.parse(evt.target.result);
        if (data && Array.isArray(data.dials)) {
          dialsList = data.dials;
          if (data.settings) {
            currentSettings = { ...currentSettings, ...data.settings };
          }
          Storage.set({ dials: dialsList, settings: currentSettings }, () => {
            loadDataAndRender();
            alert('Configuration imported successfully!');
            settingsDrawer.classList.add('hidden');
          });
        } else {
          alert('Invalid backup file. Dials list not found.');
        }
      } catch (err) {
        alert('Failed to parse backup JSON file.');
      }
    };
    reader.readAsText(file);
    // Reset file input value so same file can be imported again
    importConfigInput.value = '';
  });
}

// Open shortcut Add/Edit Modal
function openDialModal(index = null) {
  dialModal.classList.remove('hidden');
  dialNameInput.focus();

  if (index === null) {
    // Add mode
    modalTitle.textContent = 'Add Shortcut';
    dialNameInput.value = '';
    dialUrlInput.value = '';
    dialIconUrlInput.value = '';
    editDialIndexInput.value = '';
    dialDeleteBtn.classList.add('hidden');
  } else {
    // Edit mode
    modalTitle.textContent = 'Edit Shortcut';
    const dial = dialsList[index];
    dialNameInput.value = dial.name;
    dialUrlInput.value = dial.url;
    dialIconUrlInput.value = dial.customIconUrl || '';
    editDialIndexInput.value = index;
    dialDeleteBtn.classList.remove('hidden');
  }
}

// Close shortcut Add/Edit Modal
function closeDialModal() {
  dialModal.classList.add('hidden');
  dialForm.reset();
  editDialIndexInput.value = '';
}

// Helper to download the icon and save it as Base64 data URI if possible, falling back to raw URL
async function processIconUrl(url) {
  if (!url) return '';
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = () => resolve(url); // Fallback to raw URL
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    console.warn("CORS block or error fetching custom icon, saving raw URL:", e);
    return url; // Fallback to raw URL
  }
}
