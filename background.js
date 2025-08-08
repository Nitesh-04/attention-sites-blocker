// background.js - service worker for Attention Sites Blocker
// List management is stored in chrome.storage.sync under key 'blockedList'
// Each entry is a pattern string; we'll support simple substring match and wildcard '*' (e.g., *facebook.com*, https://twitter.com/*)

const STORAGE_KEY = 'blockedList';

// Normalize a URL string to something comparable (hostname + path)
function getComparableUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    // Keep full href without hash to allow path-based blocking; strip trailing slash normalization
    return u.origin + u.pathname + (u.search || '');
  } catch (e) {
    return urlStr;
  }
}

function wildcardToRegex(pattern) {
  // Escape regex special chars except '*', then replace '*' with '.*'
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  const regexStr = '^' + escaped.replace(/\*/g, '.*') + '$';
  return new RegExp(regexStr, 'i');
}

function matchUrl(patterns, url) {
  const comparable = getComparableUrl(url);
  return patterns.some((p) => {
    const pat = (p || '').trim();
    if (!pat) return false;
    // If user didn't include scheme or slashes, allow substring match on full URL
    if (pat.includes('*')) {
      return wildcardToRegex(pat).test(comparable) || wildcardToRegex(pat).test(url);
    }
    // Simple case-insensitive substring match on hostname+path or full url
    return comparable.toLowerCase().includes(pat.toLowerCase()) || url.toLowerCase().includes(pat.toLowerCase());
  });
}

async function getBlockedList() {
  return new Promise((resolve) => {
    chrome.storage.sync.get({ [STORAGE_KEY]: [] }, (res) => {
      resolve(Array.isArray(res[STORAGE_KEY]) ? res[STORAGE_KEY] : []);
    });
  });
}

async function shouldClose(url) {
  const list = await getBlockedList();
  if (!list || list.length === 0) return false;
  return matchUrl(list, url);
}

// Close a tab if it matches the block list
async function maybeCloseTab(tabId, url) {
  try {
    if (!url) return;
    const block = await shouldClose(url);
    if (block) {
      // Attempt to close; ignore if fails
      chrome.tabs.remove(tabId, () => void chrome.runtime.lastError);
    }
  } catch (e) {
    // noop
  }
}

// Listen for when a tab updates to a new URL
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'loading' && changeInfo.url) {
    // URL changing
    maybeCloseTab(tabId, changeInfo.url);
  } else if (changeInfo.status === 'complete' && tab && tab.url) {
    // Fallback after load
    maybeCloseTab(tabId, tab.url);
  }
});

// Also handle newly created tabs with a URL (like middle-click open)
chrome.tabs.onCreated.addListener((tab) => {
  if (tab.pendingUrl) {
    maybeCloseTab(tab.id, tab.pendingUrl);
  } else if (tab.url) {
    maybeCloseTab(tab.id, tab.url);
  }
});

// Optional: respond to messages for testing
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'TEST_MATCH' && msg.url) {
    shouldClose(msg.url).then((ans) => sendResponse({ close: ans }));
    return true; // async
  }
});

// --- Toolbar Icon (cool programmatic icon) ---
async function createIconImageData(size) {
  try {
    // Use OffscreenCanvas in service worker
    const c = new OffscreenCanvas(size, size);
    const ctx = c.getContext('2d');
    // Background rounded square with subtle gradient
    const r = Math.round(size * 0.22);
    ctx.beginPath();
    const w = size, h = size;
    ctx.moveTo(r, 0);
    ctx.arcTo(w, 0, w, r, r);
    ctx.arcTo(w, h, w - r, h, r);
    ctx.arcTo(0, h, 0, h - r, r);
    ctx.arcTo(0, 0, r, 0, r);
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#2a3a67');
    grad.addColorStop(1, '#4f8cff');
    ctx.fillStyle = grad;
    ctx.fill();

    // Draw a "no" symbol (block sign)
    const cx = size / 2, cy = size / 2;
    const radius = size * 0.34;
    // Outer circle
    ctx.lineWidth = Math.max(2, Math.round(size * 0.10));
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    // Diagonal slash
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(-radius, 0);
    ctx.lineTo(radius, 0);
    ctx.strokeStyle = '#ff4d4f';
    ctx.lineWidth = Math.max(2, Math.round(size * 0.16));
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    return ctx.getImageData(0, 0, size, size);
  } catch (e) {
    return null;
  }
}

async function setCoolActionIcon() {
  const sizes = [16, 24, 32, 64];
  const images = {};
  for (const s of sizes) {
    const img = await createIconImageData(s);
    if (img) images[s] = img;
  }
  if (Object.keys(images).length) {
    try {
      await chrome.action.setIcon({ imageData: images });
    } catch (e) {
      // ignore
    }
  }
}

// Set the icon on startup/installed
chrome.runtime.onInstalled.addListener(() => { setCoolActionIcon(); });
chrome.runtime.onStartup.addListener(() => { setCoolActionIcon(); });
