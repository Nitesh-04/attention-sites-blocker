// popup.js - manage UI for block list and quick-add current site
const STORAGE_KEY = 'blockedList';

function getBlockedList() {
  return new Promise((resolve) => {
    chrome.storage.sync.get({ [STORAGE_KEY]: [] }, (res) => {
      resolve(Array.isArray(res[STORAGE_KEY]) ? res[STORAGE_KEY] : []);
    });
  });
}

function setBlockedList(list) {
  return new Promise((resolve) => {
    chrome.storage.sync.set({ [STORAGE_KEY]: list }, () => resolve());
  });
}

function renderList(list) {
  const ul = document.getElementById('list');
  ul.innerHTML = '';
  if (!list.length) {
    const li = document.createElement('li');
    const code = document.createElement('code');
    code.textContent = 'No sites blocked yet';
    li.appendChild(code);
    ul.appendChild(li);
    return;
  }
  list.forEach((pat, idx) => {
    const li = document.createElement('li');
    const code = document.createElement('code');
    code.textContent = pat;
    const btn = document.createElement('button');
    btn.className = 'remove';
    btn.setAttribute('aria-label', `Remove ${pat}`);
    btn.title = 'Remove';
    btn.textContent = '✕';
    btn.addEventListener('click', async () => {
      const updated = (await getBlockedList()).filter((_, i) => i !== idx);
      await setBlockedList(updated);
      renderList(updated);
    });
    li.appendChild(code);
    li.appendChild(btn);
    ul.appendChild(li);
  });
}

async function addPattern(pat) {
  const trimmed = (pat || '').trim();
  if (!trimmed) return;
  const list = await getBlockedList();
  if (list.includes(trimmed)) return;
  list.push(trimmed);
  await setBlockedList(list);
  renderList(list);
}

async function init() {
  const list = await getBlockedList();
  renderList(list);

  document.getElementById('open-options').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  const form = document.getElementById('add-form');
  const input = document.getElementById('pattern');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await addPattern(input.value);
    input.value = '';
    input.focus();
  });

  // Show current tab URL and quick-add hostname
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      document.getElementById('current-url').textContent = tab.url;
      document.getElementById('block-current').addEventListener('click', async () => {
        try {
          const u = new URL(tab.url);
          // Add wildcard around hostname to catch subpaths
          await addPattern(`*${u.hostname}*`);
        } catch {
          await addPattern(`*${tab.url}*`);
        }
      });
    }
  } catch (e) {
    // ignore
  }
}

document.addEventListener('DOMContentLoaded', init);
