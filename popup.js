// --- Defaults ---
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

const BADGE_COLORS = [
  '#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316'
];

// --- Storage Helper wrapper ---
const Storage = {
  isExtension: typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local,

  get: function(keys, callback) {
    if (this.isExtension) {
      chrome.storage.local.get(keys, callback);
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
  }
};

// --- DOM Elements ---
const popupGrid = document.getElementById('popupGrid');

document.addEventListener('DOMContentLoaded', () => {
  loadAndRenderPopup();
});

function loadAndRenderPopup() {
  Storage.get({ dials: null, settings: null }, (result) => {
    // Load Dials
    const dialsList = (result.dials && Array.isArray(result.dials)) ? result.dials : DEFAULT_DIALS;
    
    // Load Settings
    const settings = result.settings ? { ...DEFAULT_SETTINGS, ...result.settings } : DEFAULT_SETTINGS;

    // Apply theme
    document.body.className = '';
    document.body.classList.add(settings.theme);

    // Render Grid
    renderPopupGrid(dialsList);
  });
}

function renderPopupGrid(dials) {
  popupGrid.innerHTML = '';

  dials.forEach(dial => {
    const { domain, initial } = getDomainMeta(dial.url);
    const fallbackColor = getFallbackStyle(domain);

    const dialCard = document.createElement('a');
    dialCard.className = 'popup-dial-card';
    dialCard.href = dial.url;
    dialCard.setAttribute('aria-label', dial.name);

    // Icon
    const iconContainer = document.createElement('div');
    iconContainer.className = 'icon-container';

    const imgEl = document.createElement('img');
    imgEl.className = 'dial-icon';
    imgEl.alt = `${dial.name} Favicon`;
    
    if (dial.customIconUrl) {
      imgEl.src = dial.customIconUrl;
    } else {
      imgEl.src = `https://${domain}/favicon.ico`;
    }
    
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

    // Label
    const textLabel = document.createElement('div');
    textLabel.className = 'dial-name';
    textLabel.textContent = dial.name;

    dialCard.appendChild(iconContainer);
    dialCard.appendChild(textLabel);

    // Click handler to open tab and close popup
    dialCard.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof chrome !== 'undefined' && chrome.tabs) {
        chrome.tabs.create({ url: dial.url });
      } else {
        window.open(dial.url, '_blank');
      }
      window.close();
    });

    popupGrid.appendChild(dialCard);
  });
}

function getFallbackStyle(domainName) {
  let hash = 0;
  for (let i = 0; i < domainName.length; i++) {
    hash = domainName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colorIndex = Math.abs(hash) % BADGE_COLORS.length;
  return BADGE_COLORS[colorIndex];
}

function getDomainMeta(urlStr) {
  try {
    const url = new URL(urlStr);
    const domain = url.hostname.replace('www.', '');
    const initial = domain.charAt(0);
    return { domain, initial };
  } catch (e) {
    const cleanStr = urlStr.replace(/(^\w+:|^)\/\//, '').replace('www.', '');
    return { domain: cleanStr || '?', initial: cleanStr ? cleanStr.charAt(0) : '?' };
  }
}
