document.addEventListener('DOMContentLoaded', async () => {
  if (window.AppCommon) {
    await AppCommon.init();
  } else {
    I18n.init();
  }

  const totalBookmarksElement = document.getElementById('totalBookmarks');
  
  const versionElement = document.getElementById('app-version');
  if (versionElement) {
    const manifest = chrome.runtime.getManifest();
    versionElement.textContent = `v${manifest.version}`;
  }

  const checkInvalidBtn = document.getElementById('checkInvalid');
  const stopScanBtn = document.getElementById('stopScan');
  const progressBar = document.querySelector('.progress');
  const resultsContainer = document.querySelector('.results');
  const invalidList = document.getElementById('invalidList');
  const actionButtons = document.querySelector('.action-buttons');
  const selectAllInvalid = document.getElementById('selectAllInvalid');
  const deleteSelectedBtn = document.getElementById('deleteSelected');
  const cancelBtn = document.getElementById('cancel');

  const navInvalid = document.getElementById('nav-invalid');
  const invalidTabContent = document.getElementById('invalid-tab-content');
  
  function switchTab(tab) {
    if (navInvalid) navInvalid.classList.remove('active');
    if (invalidTabContent) invalidTabContent.style.display = 'none';

    if (tab === 'invalid') {
      if (navInvalid) navInvalid.classList.add('active');
      if (invalidTabContent) invalidTabContent.style.display = 'block';
    }
  }

  if (navInvalid) {
    navInvalid.addEventListener('click', (e) => {
      e.preventDefault();
      switchTab('invalid');
    });
  }

  const scanDurationEl = document.getElementById('scan-duration');
  const totalBookmarksEl = document.getElementById('total-bookmarks');
  const scannedBookmarksEl = document.getElementById('scanned-bookmarks');
  const invalidLinksEl = document.getElementById('invalid-links');
  const emptyFoldersEl = document.getElementById('empty-folders');

  try {
    const bookmarks = await chrome.bookmarks.getTree();
    const allBookmarks = getAllBookmarks(bookmarks);
    const totalCount = allBookmarks.filter(b => b.url).length;
    if (totalBookmarksEl) totalBookmarksEl.textContent = totalCount;
  } catch (error) {
    console.error(error);
  }

  let currentBookmarks = [];
  let allResults = [];
  let startTime;
  let scannedCount = 0;
  let invalidCount = 0;
  let emptyFolderCount = 0;
  let isScanning = false;
  let lastInvalidScanId = null;

  function updateStats() {
    const duration = startTime ? ((Date.now() - startTime) / 1000).toFixed(1) : 0;
    if (scanDurationEl) scanDurationEl.textContent = `${duration}${I18n.t('seconds')}`;
    if (scannedBookmarksEl) scannedBookmarksEl.textContent = scannedCount;
    if (invalidLinksEl) invalidLinksEl.textContent = invalidCount;
    if (emptyFoldersEl) emptyFoldersEl.textContent = emptyFolderCount;
  }

  function getErrorMessage(code) {
    switch (code) {
      case 400: return I18n.t('errorCode_badRequest');
      case 401: return I18n.t('errorCode_unauthorized');
      case 403: return I18n.t('errorCode_forbidden');
      case 404: return I18n.t('errorCode_notFound');
      case 405: return I18n.t('errorCode_methodNotAllowed');
      case 406: return I18n.t('errorCode_notAcceptable');
      case 408: return I18n.t('errorCode_requestTimeout');
      case 413: return I18n.t('errorCode_payloadTooLarge');
      case 414: return I18n.t('errorCode_urlTooLong');
      case 429: return I18n.t('errorCode_tooManyRequests');
      case 500: return I18n.t('errorCode_internalServerError');
      case 502: return I18n.t('errorCode_badGateway');
      case 503: return I18n.t('errorCode_serviceUnavailable');
      case 504: return I18n.t('errorCode_gatewayTimeout');
      default: return `${I18n.t('httpError')}: ${code}`;
    }
  }

  function getStatusDisplay(result) {
    const statusMap = {
      'ok': { class: 'state-success', text: I18n.t('statusOk') || '正常' },
      'whitelisted': { class: 'state-success', text: I18n.t('statusWhitelisted') || '白名单' },
      'ignored': { class: 'state-warning', text: I18n.t('statusIgnored') || '已忽略' },
      'internal': { class: 'state-success', text: I18n.t('statusInternal') || '内部页面' },
      'unknown': { class: 'state-warning', text: I18n.t('statusUnknown') || '未知状态' },
      'auth': { class: 'state-warning', text: I18n.t('statusAuth') || '需要认证' },
      'warning': { class: 'state-warning', text: I18n.t('statusWarning') || '警告' },
      'error': { class: 'state-invalid', text: I18n.t('statusError') || '错误' },
      'notfound': { class: 'state-invalid', text: I18n.t('statusNotFound') || '404未找到' },
      'timeout': { class: 'state-invalid', text: I18n.t('statusTimeout') || '请求超时' },
      'network': { class: 'state-invalid', text: I18n.t('statusNetwork') || '网络错误' }
    };
    return statusMap[result.status] || statusMap['error'];
  }

  function renderBookmarkItem(item, type = 'bookmark') {
    if (type === 'folder') {
      return `
        <div class="bookmark-item" data-id="${item.id}" data-type="folder">
          <input type="checkbox" data-id="${item.id}" data-type="folder">
          <div class="bookmark-info">
            <div class="bookmark-title">📁 ${item.title}</div>
            <div class="bookmark-path">${item.path}</div>
            <div class="bookmark-state state-invalid">${I18n.t('emptyFolders')}</div>
          </div>
        </div>
      `;
    }

    const status = getStatusDisplay(item);
    return `
      <div class="bookmark-item" data-id="${item.id}" data-type="invalid" data-status="${item.status}" data-title="${item.title || ''}" data-url="${item.url || ''}">
        <input type="checkbox" data-id="${item.id}" data-type="invalid">
        <div class="bookmark-info">
          <div class="bookmark-title">${item.title || I18n.t('untitled') || '无标题'}</div>
          <div class="bookmark-url">
            <a target="_blank" href="${item.url}">${item.url}</a>
          </div>
          <div class="bookmark-path">${item.path ? item.path.replace(/>[^>]*$/, '') : ''}</div>
          <div class="bookmark-state ${status.class}">${status.text}${item.statusCode ? ` (${item.statusCode})` : ''}</div>
          ${item.message ? `<div class="bookmark-url" style="color: var(--text-tertiary); font-size: 12px;">${item.message}</div>` : ''}
        </div>
      </div>
    `;
  }

  function renderResults(results, emptyFolders = []) {
    invalidList.innerHTML = '';
    
    for (const folder of emptyFolders) {
      invalidList.insertAdjacentHTML('beforeend', renderBookmarkItem(folder, 'folder'));
    }
    
    for (const result of results) {
      invalidList.insertAdjacentHTML('beforeend', renderBookmarkItem(result, 'bookmark'));
    }

    if (results.length === 0 && emptyFolders.length === 0) {
      invalidList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🎉</div>
          <h3>${I18n.t('noInvalidFound')}</h3>
          <p>${I18n.t('noInvalidFoundDesc') || '所有书签都工作正常！'}</p>
        </div>
      `;
    }
  }

  async function checkBookmarksConcurrently(bookmarks, concurrency = 5) {
    const results = [];
    let activeRequests = 0;
    let index = 0;
    const total = bookmarks.length;

    return new Promise((resolve) => {
      function processNext() {
        if (!isScanning || index >= total) {
          if (activeRequests === 0) {
            resolve(results);
          }
          return;
        }

        while (activeRequests < concurrency && index < total && isScanning) {
          const bookmark = bookmarks[index++];
          activeRequests++;

          AppCommon.checkUrlValidity(bookmark.url).then((result) => {
            activeRequests--;
            scannedCount++;

            if (!result.valid) {
              invalidCount++;
              results.push({
                ...bookmark,
                ...result
              });
            }

            updateProgress(scannedCount / total);
            updateStats();

            processNext();
          }).catch((error) => {
            activeRequests--;
            scannedCount++;
            console.error('Check error:', error);
            
            results.push({
              ...bookmark,
              valid: false,
              status: 'error',
              message: error.message || '检测失败'
            });
            invalidCount++;

            updateProgress(scannedCount / total);
            updateStats();

            processNext();
          });
        }
      }

      processNext();
    });
  }

  checkInvalidBtn.addEventListener('click', async () => {
    switchTab('invalid');
    resetUI();
    
    isScanning = true;
    checkInvalidBtn.style.display = 'none';
    stopScanBtn.style.display = 'inline-flex';

    startTime = Date.now();
    
    const scopeCheckboxes = document.querySelectorAll('input[name="scanScope"]:checked');
    const selectedIds = Array.from(scopeCheckboxes).map(cb => cb.value);
    
    if (selectedIds.length === 0) {
      AppCommon.showToast(I18n.t('selectScope'), 'warning');
      isScanning = false;
      checkInvalidBtn.style.display = 'inline-flex';
      stopScanBtn.style.display = 'none';
      return;
    }

    const tree = await chrome.bookmarks.getTree();
    const targets = tree[0].children.filter(node => selectedIds.includes(node.id));
    const allBookmarks = getAllBookmarks(targets);

    currentBookmarks = allBookmarks.filter(b => b.url);

    progressBar.style.display = 'block';
    resultsContainer.style.display = 'block';
    
    const searchBar = document.getElementById('searchBar');
    if (searchBar) searchBar.style.display = 'block';
    
    scannedCount = 0;
    invalidCount = 0;
    emptyFolderCount = 0;
    updateStats();
    actionButtons.style.display = 'flex';
    
    invalidList.innerHTML = ''; 
    
    const emptyFolders = getEmptyFolders(targets);
    emptyFolderCount = emptyFolders.length;
    updateStats();

    const concurrency = (window.AppCommon && AppCommon.concurrency) || 5;
    
    if (window.AppCommon) {
        AppCommon.showToast(`${I18n.t('scanning')} (${concurrency}并发)`, 'info');
    }

    allResults = await checkBookmarksConcurrently(currentBookmarks, concurrency);

    renderResults(allResults, emptyFolders);

    checkInvalidBtn.style.display = 'inline-flex';
    stopScanBtn.style.display = 'none';
    isScanning = false;

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(1);
    updateStats();
    
    let statusText = I18n.t('scanCompleted');
    if (scannedCount < currentBookmarks.length) {
        statusText = I18n.t('scanCancelled');
    }
    
    if (statusText === I18n.t('scanCompleted')) {
      if (window.AppCommon) {
        lastInvalidScanId = AppCommon.addScanHistory('invalid', scannedCount, invalidCount + emptyFolderCount, duration);
        AppCommon.showToast(`${I18n.t('scanCompleted')} - 发现 ${invalidCount} 个失效书签, ${emptyFolderCount} 个空文件夹`, 'success');
      }
    }
  });

  stopScanBtn.addEventListener('click', () => {
    isScanning = false;
    if (window.AppCommon) {
        AppCommon.showToast(I18n.t('scanCancelled'), 'info');
    }
  });

  selectAllInvalid.addEventListener('change', () => {
    const checkboxes = invalidList.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
      checkbox.checked = selectAllInvalid.checked;
    });
  });

  async function initScanScope() {
    try {
      const tree = await chrome.bookmarks.getTree();
      const rootChildren = tree[0].children;
      const container = document.getElementById('scanScopeContainer');
      if (!container) return;
      
      let html = `<span class="scope-label">${I18n.t('scanScopeLabel')}</span>`;
      rootChildren.forEach(node => {
        html += `
          <label class="scope-item">
            <input type="checkbox" name="scanScope" value="${node.id}" checked>
            ${node.title || I18n.t('rootFolder')}
          </label>
        `;
      });
      container.innerHTML = html;
    } catch (e) {
      console.error('Failed to init scan scope', e);
    }
  }

  async function updateTotalBookmarks() {
    const bookmarks = await chrome.bookmarks.getTree();
    const allBookmarks = getAllBookmarks(bookmarks);
    const totalCount = allBookmarks.filter(b => b.url).length;
    if (totalBookmarksElement) totalBookmarksElement.textContent = I18n.t('totalBookmarksLabel') + totalCount;
  }

  updateTotalBookmarks();
  initScanScope();

  document.addEventListener('keydown', (e) => {
    if (window.AppCommon && AppCommon.checkShortcut(e, 'checkInvalid')) {
      e.preventDefault();
      if (checkInvalidBtn && checkInvalidBtn.offsetParent !== null) {
        checkInvalidBtn.click();
      }
    }
    if (window.AppCommon && AppCommon.checkShortcut(e, 'deleteSelected')) {
      e.preventDefault();
      if (actionButtons && actionButtons.style.display !== 'none') {
        deleteSelectedBtn.click();
      }
    }
  });

  deleteSelectedBtn.addEventListener('click', async () => {
    let currentList = invalidList;
    let selectAllBox = selectAllInvalid;

    const selectedCheckboxes = Array.from(currentList.querySelectorAll('input[type="checkbox"]:checked'));
    if (selectedCheckboxes.length === 0) {
      if (window.AppCommon) {
        AppCommon.showToast(I18n.t('selectItem'), 'warning');
      }
      return;
    }

    const itemsToDelete = selectedCheckboxes.map(checkbox => ({
      id: checkbox.dataset.id,
      type: checkbox.dataset.type || 'bookmark',
      checkbox
    }));

    itemsToDelete.forEach(item => {
      const bookmarkItem = item.checkbox.closest('.bookmark-item');
      if (bookmarkItem) {
        bookmarkItem.remove();
      }

      if (item.type === 'folder') {
        emptyFolderCount = Math.max(0, emptyFolderCount - 1);
      } else if (item.type === 'invalid') {
        invalidCount = Math.max(0, invalidCount - 1);
      }
    });

    const itemsForCommon = itemsToDelete.map(i => ({ id: i.id }));
    const successCount = window.AppCommon ? await AppCommon.moveToRecycleBin(itemsForCommon) : itemsToDelete.length;
      
    itemsToDelete.forEach(item => {
      const index = currentBookmarks.findIndex(b => b.id === item.id);
      if (index !== -1) {
        currentBookmarks.splice(index, 1);
      }
    });

    updateStats();
    
    if (lastInvalidScanId && window.AppCommon) {
        AppCommon.updateHistoryCleaned(lastInvalidScanId, successCount);
    }
    if (window.AppCommon) {
        AppCommon.showToast(I18n.t('moveToRecycleSuccess', { count: successCount }), 'success');
    }
    selectAllBox.checked = false;
  });

  cancelBtn.addEventListener('click', resetUI);

  function getAllBookmarks(bookmarkItems, path = [], result = []) {
    for (const item of bookmarkItems) {
      const currentPath = [...path, item.title];
      if (item.url) {
        result.push({
          ...item,
          path: currentPath.join(' > ')
        });
      }
      if (item.children) {
        getAllBookmarks(item.children, currentPath, result);
      }
    }
    return result;
  }

  function getEmptyFolders(bookmarkItems, path = [], result = []) {
    for (const item of bookmarkItems) {
      const currentPath = [...path, item.title];
      if (item.children) {
        if (item.children.length === 0) {
           result.push({
             id: item.id,
             title: item.title,
             path: currentPath.join(' > ')
           });
        } else {
          getEmptyFolders(item.children, currentPath, result);
        }
      }
    }
    return result;
  }

  function updateProgress(percentage) {
    const progress = Math.round(percentage * 100);
    const progressCircle = document.querySelector('.progress-circle-fill');
    const progressText = document.querySelector('.progress-percentage');
    if (progressCircle) {
        const circumference = 2 * Math.PI * 45;
        const offset = circumference - (progress / 100) * circumference;
        progressCircle.style.strokeDashoffset = offset;
    }
    if (progressText) {
        progressText.textContent = `${progress}%`;
    }
  }

  function resetUI() {
    progressBar.style.display = 'none';
    resultsContainer.style.display = 'none';
    actionButtons.style.display = 'none';
    const searchBar = document.getElementById('searchBar');
    if (searchBar) searchBar.style.display = 'none';
    if (selectAllInvalid) selectAllInvalid.checked = false;
  }

  function initSearchAndFilter() {
    const searchBar = document.getElementById('searchInput');
    const filterButtons = document.querySelectorAll('.filter-btn');

    if (searchBar) {
      searchBar.addEventListener('input', () => {
        applyFilters();
      });
    }

    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        btn.classList.toggle('active');
        applyFilters();
      });
    });
  }

  function applyFilters() {
    const searchInput = document.getElementById('searchInput');
    const searchText = searchInput ? searchInput.value.toLowerCase() : '';
    
    const activeFilters = Array.from(document.querySelectorAll('.filter-btn.active'))
      .map(btn => btn.dataset.filter);

    const items = invalidList.querySelectorAll('.bookmark-item');
    
    items.forEach(item => {
      const title = (item.dataset.title || '').toLowerCase();
      const url = (item.dataset.url || '').toLowerCase();
      const status = item.dataset.status;
      const type = item.dataset.type;

      const matchesSearch = !searchText || 
        title.includes(searchText) || 
        url.includes(searchText);

      let matchesFilter = true;
      if (activeFilters.length > 0) {
        matchesFilter = activeFilters.some(filter => {
          if (filter === 'folder') return type === 'folder';
          if (filter === 'invalid') return status === 'error' || status === 'notfound' || status === 'timeout' || status === 'network';
          if (filter === 'warning') return status === 'warning' || status === 'auth' || status === 'unknown';
          return false;
        });
      }

      item.style.display = (matchesSearch && matchesFilter) ? 'flex' : 'none';
    });
  }

  initSearchAndFilter();
});
