// options.js - extracted from inline script to satisfy MV3 CSP
const STORAGE_KEY = 'blockedList';

function getList(){
  return new Promise((resolve)=>{
    chrome.storage.sync.get({ [STORAGE_KEY]: [] }, (res)=>{
      resolve(Array.isArray(res[STORAGE_KEY]) ? res[STORAGE_KEY] : []);
    });
  });
}

function setList(list){
  return new Promise((resolve)=>{
    chrome.storage.sync.set({ [STORAGE_KEY]: list }, ()=> resolve());
  });
}

async function init(){
  const list = await getList();
  document.getElementById('patterns').value = list.join('\n');
  document.getElementById('save').addEventListener('click', async ()=>{
    const raw = document.getElementById('patterns').value || '';
    const next = raw.split('\n').map(s=>s.trim()).filter(Boolean);
    await setList(next);
    const status = document.getElementById('status');
    status.style.display = 'inline';
    setTimeout(()=> status.style.display = 'none', 1200);
  });
}

document.addEventListener('DOMContentLoaded', init);
