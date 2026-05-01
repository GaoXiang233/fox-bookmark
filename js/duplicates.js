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

  const checkDuplicateBtn = document.getElementById('checkDuplicate');
  const resultsContainer = document.querySelector('.results');
  const duplicateList = document.getElementById('duplicateList');
  const actionButtons = document.querySelector('.action-buttons');
  const selectAllDuplicate = document.getElementById('selectAllDuplicate');
  const deleteSelectedBtn = document.getElementById('deleteSelected');
  const smartSelectBtn = document.getElementById('smartSelect');
  const cancelBtn = document.getElementById('cancel');

  const scanDurationEl = document.getElementById('scan-duration');
  const totalBookmarksEl = document.getElementById('total-bookmarks');
  const scannedBookmarksEl = document.getElementById('scanned-bookmarks');
  const duplicateUrlsEl = document.getElementById('duplicate-urls');
  const duplicateBookmarksEl = document.getElementById('duplicate-bookmarks');

  try {
    const bookmarks = await chrome.bookmarks.getTree();
    const allBookmarks = getAllBookmarks(bookmarks);
    const totalCount = allBookmarks.filter(b => b.url).length;
    if (totalBookmarksEl) totalBookmarksEl.textContent = totalCount;
  } catch (error) {
    console.error(error);
  }

  let currentBookmarks = [];
  let currentDuplicateGroups = [];
  let startTime;
  let scannedCount = 0;
  let duplicateUrlsCount = 0;
  let duplicateBookmarksCount = 0;
  let lastDuplicateScanId = null;

  function updateStats() {
    const duration = startTime ? ((Date.now() - startTime) / 1000).toFixed(1) : 0;

    if (scanDurationEl) scanDurationEl.textContent = `${duration}${I18n.t('seconds')}`;
    if (scannedBookmarksEl) scannedBookmarksEl.textContent = scannedCount;
    if (duplicateUrlsEl) duplicateUrlsEl.textContent = duplicateUrlsCount;
    if (duplicateBookmarksEl) duplicateBookmarksEl.textContent = duplicateBookmarksCount;
  }

  function getMatchTypeDisplay(matchType) {
    const typeMap = {
      'url': { class: 'match-url', text: I18n.t('matchUrl') || 'URL匹配' },
      'title': { class: 'match-title', text: I18n.t('matchTitle') || '标题匹配' },
      'domain': { class: 'match-domain', text: I18n.t('matchDomain') || '域名匹配' },
      'title-domain': { class: 'match-title-domain', text: I18n.t('matchTitleDomain') || '标题+域名' }
    };
    return typeMap[matchType] || typeMap['url'];
  }

  function getMatchModeDisplay() {
    const mode = (window.AppCommon && AppCommon.matchMode) || 'all';
    const modeMap = {
      'url': I18n.t('modeUrl') || '仅URL',
      'title': I18n.t('modeTitle') || '仅标题',
      'domain': I18n.t('modeDomain') || '仅域名',
      'title-domain': I18n.t('modeTitleDomain') || '标题+域名',
      'all': I18n.t('modeAll') || '全部匹配'
    };
    return modeMap[mode] || modeMap['all'];
  }

  function renderDuplicateGroup(group, groupIndex) {
    const primaryBookmark = group.bookmarks[0];
    const similarity = group.similarity || 100;
    
    let groupHeader = '';
    if (group.type === 'url') {
      groupHeader = `<div class="group-header">URL：<a target="_blank" href="${group.url}">${group.url}</a></div>`;
    } else if (group.type === 'title') {
      groupHeader = `<div class="group-header">标题：${group.title}</div>`;
    } else if (group.type === 'domain') {
      groupHeader = `<div class="group-header">域名：${group.domain} (相似度: ${similarity}%)</div>`;
    } else if (group.type === 'title-domain') {
      groupHeader = `<div class="group-header">标题+域名：${group.domain} (相似度: ${similarity}%)</div>`;
    }

    const bookmarksHtml = group.bookmarks.map((bookmark, index) => {
      const matchType = getMatchTypeDisplay(bookmark.matchType || group.type);
      const isOriginal = index === 0;
      
      return `
        <div class="bookmark-item" data-id="${bookmark.id}" data-group="${groupIndex}" data-title="${bookmark.title || ''}" data-url="${bookmark.url || ''}" data-match-type="${bookmark.matchType || group.type}">
          <input type="checkbox" data-id="${bookmark.id}" data-date-added="${bookmark.dateAdded || 0}" data-group="${groupIndex}" ${isOriginal ? '' : 'checked'}>
          <div class="bookmark-info">
            <div class="bookmark-title">
              ${bookmark.title || I18n.t('untitled') || '无标题'}
              ${isOriginal ? `<span class="tag tag-success">${I18n.t('original') || '原始'}</span>` : ''}
              <span class="tag ${matchType.class}">${matchType.text}</span>
            </div>
            <div class="bookmark-url"><a target="_blank" href="${bookmark.url}">${bookmark.url}</a></div>
            <div class="bookmark-path">${bookmark.path ? bookmark.path.replace(/>[^>]*$/, '') : ''}</div>
            <div class="similarity-indicator" style="display: flex; align-items: center; gap: 8px; margin-top: 4px;">
              <div class="similarity-bar" style="flex: 1; height: 4px; background: var(--background-secondary); border-radius: 2px; overflow: hidden;">
                <div class="similarity-bar-fill" style="height: 100%; width: ${similarity}%; background: ${similarity >= 80 ? 'var(--success-color)' : similarity >= 60 ? 'var(--warning-color)' : 'var(--danger-color)'}; border-radius: 2px; transition: width 0.3s ease;"></div>
              </div>
              <span style="font-size: 12px; color: var(--text-tertiary);">${similarity}%</span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="duplicate-group" data-group-index="${groupIndex}" data-group-type="${group.type}">
        ${groupHeader}
        ${bookmarksHtml}
      </div>
    `;
  }

  function displayResults(duplicateGroups, duration) {
    resultsContainer.style.display = 'block';
    actionButtons.style.display = 'flex';
    smartSelectBtn.style.display = 'inline-block';
    
    const searchBar = document.getElementById('searchBar');
    if (searchBar) searchBar.style.display = 'block';

    if (duplicateGroups.length === 0) {
      duplicateList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">✨</div>
          <h3>${I18n.t('noDuplicateFound')}</h3>
          <p>${I18n.t('noDuplicateFoundDesc') || '没有发现重复的书签！'}</p>
          <p style="font-size: 12px; color: var(--text-tertiary); margin-top: 8px;">
            ${I18n.t('currentMatchMode') || '当前匹配模式'}: ${getMatchModeDisplay()}
          </p>
        </div>
      `;
      return;
    }

    const summaryHtml = `
      <div class="bookmark-item" style="background: var(--background-secondary); border-bottom: 2px solid var(--primary-color);">
        <div style="flex: 1;">
          <div style="font-weight: 600; color: var(--text-primary);">
            ${I18n.t('duplicateScanSummary', { count: duplicateGroups.length, duration: duration })}
          </div>
          <div style="font-size: 12px; color: var(--text-tertiary); margin-top: 4px;">
            ${I18n.t('currentMatchMode') || '当前匹配模式'}: ${getMatchModeDisplay()}
            ${window.AppCommon && AppCommon.titleSimilarity ? ` | ${I18n.t('titleSimilarity') || '标题相似度'}: ${AppCommon.titleSimilarity}%` : ''}
          </div>
        </div>
      </div>
    `;

    duplicateList.innerHTML = summaryHtml + duplicateGroups.map((group, index) => renderDuplicateGroup(group, index)).join('');
  }

  checkDuplicateBtn.addEventListener('click', async () => {
    resetUI();
    startTime = Date.now();
    
    const scopeCheckboxes = document.querySelectorAll('input[name="scanScope"]:checked');
    const selectedIds = Array.from(scopeCheckboxes).map(cb => cb.value);
    
    if (selectedIds.length === 0) {
      if (window.AppCommon) {
        AppCommon.showToast(I18n.t('selectScope'), 'warning');
      }
      return;
    }

    const tree = await chrome.bookmarks.getTree();
    const targets = tree[0].children.filter(node => selectedIds.includes(node.id));
    const allBookmarks = getAllBookmarks(targets);
    currentBookmarks = allBookmarks.filter(b => b.url);

    scannedCount = currentBookmarks.length;
    duplicateUrlsCount = 0;
    duplicateBookmarksCount = 0;
    updateStats();

    if (window.AppCommon) {
        AppCommon.showToast(`${I18n.t('scanning')}...`, 'info');
    }

    if (window.AppCommon) {
        currentDuplicateGroups = AppCommon.findDuplicateBookmarks(currentBookmarks);
    } else {
        currentDuplicateGroups = findDuplicateBookmarksSimple(currentBookmarks);
    }

    duplicateUrlsCount = currentDuplicateGroups.length;
    duplicateBookmarksCount = currentDuplicateGroups.reduce((acc, group) => acc + group.bookmarks.length, 0);

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(1);
    updateStats();
    displayResults(currentDuplicateGroups, duration);

    const totalFound = duplicateBookmarksCount;
    if (window.AppCommon) {
        lastDuplicateScanId = AppCommon.addScanHistory('duplicate', scannedCount, totalFound, duration);
        AppCommon.showToast(
          `${I18n.t('scanCompleted')} - 发现 ${duplicateUrlsCount} 组, ${duplicateBookmarksCount} 个重复书签`, 
          'success'
        );
    }
  });

  selectAllDuplicate.addEventListener('change', () => {
    const checkboxes = duplicateList.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
      checkbox.checked = selectAllDuplicate.checked;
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

  function findDuplicateBookmarksSimple(bookmarks) {
    const urlMap = new Map();
    const groups = [];

    for (const bookmark of bookmarks) {
      const url = bookmark.url;
      if (urlMap.has(url)) {
        urlMap.get(url).push(bookmark);
      } else {
        urlMap.set(url, [bookmark]);
      }
    }

    for (const [url, items] of urlMap) {
      if (items.length >= 2) {
        groups.push({
          type: 'url',
          url: url,
          bookmarks: items.sort((a, b) => (a.dateAdded || 0) - (b.dateAdded || 0)),
          similarity: 100
        });
      }
    }

    return groups;
  }

  updateTotalBookmarks();
  initScanScope();

  smartSelectBtn.addEventListener('click', () => {
    const groups = document.querySelectorAll('.duplicate-group');
    let totalChecked = 0;

    groups.forEach(group => {
      const checkboxes = Array.from(group.querySelectorAll('input[type="checkbox"]'));
      if (checkboxes.length <= 1) return;

      checkboxes.forEach(cb => cb.checked = false);

      checkboxes.sort((a, b) => {
        const dateA = parseInt(a.dataset.dateAdded) || 0;
        const dateB = parseInt(b.dataset.dateAdded) || 0;
        return dateA - dateB;
      });

      for (let i = 1; i < checkboxes.length; i++) {
        checkboxes[i].checked = true;
        totalChecked++;
      }
    });
    
    if (window.AppCommon) {
        AppCommon.showToast(I18n.t('smartKeepAlert', { count: totalChecked }), 'info');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (window.AppCommon && AppCommon.checkShortcut(e, 'checkDuplicate')) {
      e.preventDefault();
      if (checkDuplicateBtn) checkDuplicateBtn.click();
    }
    if (window.AppCommon && AppCommon.checkShortcut(e, 'deleteSelected')) {
      e.preventDefault();
      if (actionButtons && actionButtons.style.display !== 'none') {
        deleteSelectedBtn.click();
      }
    }
  });

  deleteSelectedBtn.addEventListener('click', async () => {
    const currentList = duplicateList;
    const selectAllBox = selectAllDuplicate;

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
      groupIndex: checkbox.dataset.group,
      checkbox
    }));

    itemsToDelete.forEach(item => {
      const bookmarkItem = item.checkbox.closest('.bookmark-item');
      if (bookmarkItem) {
        bookmarkItem.remove();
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

    const groups = currentList.querySelectorAll('.duplicate-group');
    groups.forEach(group => {
        if (group.querySelectorAll('.bookmark-item').length === 0) {
            group.remove();
            duplicateUrlsCount = Math.max(0, duplicateUrlsCount - 1);
        }
    });
    
    const remainingGroups = currentList.querySelectorAll('.duplicate-group').length;
    const summaryElement = currentList.firstElementChild;
    const duration = startTime ? ((Date.now() - startTime) / 1000).toFixed(1) : 0;
    
    if (summaryElement && summaryElement.querySelector('div')) {
        const firstDiv = summaryElement.querySelector('div');
        if (firstDiv) {
          firstDiv.innerHTML = I18n.t('duplicateScanSummary', { count: remainingGroups, duration: duration });
        }
    }

    duplicateBookmarksCount -= successCount;
    updateStats();
    
    if (lastDuplicateScanId && window.AppCommon) {
        AppCommon.updateHistoryCleaned(lastDuplicateScanId, successCount);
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

  function resetUI() {
    resultsContainer.style.display = 'none';
    actionButtons.style.display = 'none';
    const searchBar = document.getElementById('searchBar');
    if (searchBar) searchBar.style.display = 'none';
    if (selectAllDuplicate) selectAllDuplicate.checked = false;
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

    const groups = duplicateList.querySelectorAll('.duplicate-group');
    
    groups.forEach(group => {
      const items = group.querySelectorAll('.bookmark-item');
      let groupHasVisibleItems = false;

      items.forEach(item => {
        const title = (item.dataset.title || '').toLowerCase();
        const url = (item.dataset.url || '').toLowerCase();
        const matchType = item.dataset.matchType;

        const matchesSearch = !searchText || 
          title.includes(searchText) || 
          url.includes(searchText);

        let matchesFilter = true;
        if (activeFilters.length > 0) {
          matchesFilter = activeFilters.some(filter => {
            if (filter === 'url') return matchType === 'url';
            if (filter === 'title') return matchType === 'title';
            if (filter === 'domain') return matchType === 'domain' || matchType === 'title-domain';
            return false;
          });
        }

        if (matchesSearch && matchesFilter) {
          item.style.display = 'flex';
          groupHasVisibleItems = true;
        } else {
          item.style.display = 'none';
        }
      });

      group.style.display = groupHasVisibleItems ? 'block' : 'none';
    });
  }

  initSearchAndFilter();
});
