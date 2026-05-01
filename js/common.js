const AppCommon = {
    restoreMap: {},
    ignoredUrls: [],
    whitelistUrls: [],
    shortcuts: {},
    
    async init() {
        console.log('AppCommon init started');
        if (window.I18n) {
            I18n.init();
        }
        this.loadSettings();
        this.applyTheme();
        this.injectModals();
        this.bindEvents();
        this.loadRestoreMap();
        this.loadIgnoredList();
        this.loadWhitelist();
        this.loadShortcuts();
        this.initToastContainer();
        console.log('AppCommon init finished');
    },

    initToastContainer() {
        if (!document.getElementById('toastContainer')) {
            const toastHTML = '<div id="toastContainer" class="toast-container"></div>';
            document.body.insertAdjacentHTML('beforeend', toastHTML);
        }
    },

    showToast(message, type = 'info', title = '') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const icons = {
            success: '✓',
            error: '✗',
            warning: '⚠',
            info: 'ℹ'
        };

        const toastHTML = `
            <div class="toast ${type}">
                <span class="toast-icon">${icons[type]}</span>
                <div class="toast-content">
                    ${title ? `<div class="toast-title">${title}</div>` : ''}
                    <div class="toast-message">${message}</div>
                </div>
            </div>
        `;

        container.insertAdjacentHTML('beforeend', toastHTML);
        const toast = container.lastElementChild;

        setTimeout(() => {
            toast.classList.add('toast-out');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    injectModals() {
        if (document.getElementById('settingsModal')) {
            console.log('Modals already exist, skipping injection');
            return;
        }
        console.log('Injecting modals');

        const modalHTML = `
        <div id="settingsModal" class="modal">
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 data-i18n="scanSettings">扫描设置</h2>
                    <span class="close-modal">&times;</span>
                </div>
                <div class="modal-body">
                    <div class="setting-group">
                        <h3 data-i18n="basicSettings">基本设置</h3>
                        <div class="setting-item">
                            <div>
                                <div class="setting-label" data-i18n="language">语言</div>
                            </div>
                            <select id="languageSelect" class="form-select">
                                <option value="zh_CN">中文</option>
                                <option value="en_US">English</option>
                            </select>
                        </div>
                        <div class="setting-item">
                            <div>
                                <div class="setting-label" data-i18n="theme">主题</div>
                            </div>
                            <select id="themeSelect" class="form-select">
                                <option value="system">系统</option>
                                <option value="light">浅色</option>
                                <option value="dark">深色</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="setting-group">
                        <h3 data-i18n="scanConfiguration">扫描配置</h3>
                        <div class="setting-item">
                            <div>
                                <div class="setting-label" data-i18n="timeoutRange">请求超时时间 (秒)</div>
                                <div class="setting-desc" data-i18n="timeoutDesc">建议设置在 10-15 秒之间</div>
                            </div>
                            <div class="range-container">
                                <input type="range" id="timeoutRange" min="5" max="60" value="15" step="1">
                                <span id="timeoutValue">15s</span>
                            </div>
                        </div>
                        <div class="setting-item">
                            <div>
                                <div class="setting-label" data-i18n="concurrency">并发请求数量</div>
                                <div class="setting-desc" data-i18n="concurrencyDesc">同时检测的书签数量</div>
                            </div>
                            <div class="range-container">
                                <input type="range" id="concurrencyRange" min="1" max="20" value="5" step="1">
                                <span id="concurrencyValue">5</span>
                            </div>
                        </div>
                        <div class="setting-item">
                            <div>
                                <div class="setting-label" data-i18n="retryCount">重试次数</div>
                                <div class="setting-desc" data-i18n="retryDesc">检测失败时的重试次数</div>
                            </div>
                            <select id="retryCountSelect" class="form-select">
                                <option value="0">不重试</option>
                                <option value="1">1 次</option>
                                <option value="2" selected>2 次</option>
                                <option value="3">3 次</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="setting-group">
                        <h3 data-i18n="duplicateSettings">重复检测设置</h3>
                        <div class="setting-item">
                            <div>
                                <div class="setting-label" data-i18n="matchMode">匹配模式</div>
                                <div class="setting-desc" data-i18n="matchModeDesc">检测重复书签的方式</div>
                            </div>
                            <select id="matchModeSelect" class="form-select">
                                <option value="url">仅URL</option>
                                <option value="title">仅标题</option>
                                <option value="domain">仅域名</option>
                                <option value="title-domain">标题+域名</option>
                                <option value="all" selected>全部匹配</option>
                            </select>
                        </div>
                        <div class="setting-item">
                            <div>
                                <div class="setting-label" data-i18n="titleSimilarity">标题相似度阈值</div>
                                <div class="setting-desc" data-i18n="titleSimilarityDesc">0-100，越高要求越严格</div>
                            </div>
                            <div class="range-container">
                                <input type="range" id="titleSimilarityRange" min="50" max="100" value="80" step="5">
                                <span id="titleSimilarityValue">80%</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="setting-group">
                        <h3 data-i18n="ignoreList">忽略名单</h3>
                        <div class="setting-item" style="flex-direction: column; align-items: stretch;">
                            <div class="setting-label" data-i18n="ignoreUrls">忽略的URL（每行一个）</div>
                            <textarea id="ignoreUrlsTextarea" class="form-textarea" placeholder="例如：&#10;https://example.com&#10;https://test.com"></textarea>
                        </div>
                    </div>
                    
                    <div class="setting-group">
                        <h3 data-i18n="whitelist">白名单</h3>
                        <div class="setting-item" style="flex-direction: column; align-items: stretch;">
                            <div class="setting-label" data-i18n="whitelistUrls">白名单URL（这些URL始终标记为有效）</div>
                            <textarea id="whitelistUrlsTextarea" class="form-textarea" placeholder="例如：&#10;https://trusted.com"></textarea>
                        </div>
                    </div>
                    
                    <div class="setting-group">
                        <h3 data-i18n="customShortcuts">自定义快捷键</h3>
                        <div class="shortcut-list">
                            <div class="shortcut-item">
                                <span class="shortcut-label" data-i18n="checkInvalid">失效书签检测</span>
                                <div class="setting-control">
                                    <input type="text" id="shortcutCheckInvalid" class="form-input" style="width: 120px; text-align: center;" value="Alt+I" readonly>
                                    <button type="button" class="key-record-btn" data-action="checkInvalid" style="padding: 8px 12px; font-size: 12px;">录制</button>
                                </div>
                            </div>
                            <div class="shortcut-item">
                                <span class="shortcut-label" data-i18n="checkDuplicate">重复书签检测</span>
                                <div class="setting-control">
                                    <input type="text" id="shortcutCheckDuplicate" class="form-input" style="width: 120px; text-align: center;" value="Alt+D" readonly>
                                    <button type="button" class="key-record-btn" data-action="checkDuplicate" style="padding: 8px 12px; font-size: 12px;">录制</button>
                                </div>
                            </div>
                            <div class="shortcut-item">
                                <span class="shortcut-label" data-i18n="deleteSelected">删除选中</span>
                                <div class="setting-control">
                                    <input type="text" id="shortcutDeleteSelected" class="form-input" style="width: 120px; text-align: center;" value="Alt+Del" readonly>
                                    <button type="button" class="key-record-btn" data-action="deleteSelected" style="padding: 8px 12px; font-size: 12px;">录制</button>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="setting-group">
                        <h3 data-i18n="dataManagement">数据管理</h3>
                        <div class="setting-item" style="flex-direction: column; align-items: stretch; gap: 12px;">
                            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                                <button type="button" id="exportConfigBtn" class="secondary-btn" style="padding: 10px 16px; font-size: 13px;">
                                    📤 导出配置
                                </button>
                                <button type="button" id="importConfigBtn" class="secondary-btn" style="padding: 10px 16px; font-size: 13px;">
                                    📥 导入配置
                                </button>
                                <button type="button" id="resetConfigBtn" class="danger-btn" style="padding: 10px 16px; font-size: 13px;">
                                    🔄 重置配置
                                </button>
                            </div>
                            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                                <button type="button" id="exportBookmarksBtn" class="secondary-btn" style="padding: 10px 16px; font-size: 13px;">
                                    📄 导出书签 (JSON)
                                </button>
                                <button type="button" id="exportBookmarksHtmlBtn" class="secondary-btn" style="padding: 10px 16px; font-size: 13px;">
                                    🌐 导出书签 (HTML)
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button id="saveSettings" data-i18n="save">保存</button>
                </div>
            </div>
        </div>

        <div id="historyModal" class="modal">
            <div class="modal-content">
                <div class="modal-header">
                    <h2 data-i18n="scanHistory">扫描历史</h2>
                    <span class="close-modal close-history">&times;</span>
                </div>
                <div class="modal-body">
                    <div id="historyList" class="history-list">
                    </div>
                    <div style="text-align: center; margin-top: 15px;">
                        <button id="clearHistory" style="background-color: var(--text-secondary); padding: 8px 16px; font-size: 14px;" data-i18n="clearHistory">清空历史</button>
                    </div>
                </div>
            </div>
        </div>

        <div id="recycleBinModal" class="modal">
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 data-i18n="recycleBinTitle">书签回收站</h2>
                    <span class="close-modal close-recycle">&times;</span>
                </div>
                <div class="modal-body">
                    <div style="margin-bottom: 15px; font-size: 13px; color: var(--text-secondary);">
                        <p data-i18n="recycleBinDesc">这里显示"书签回收站"文件夹中的所有内容。</p>
                    </div>
                    <div id="recycleList" class="bookmark-list" style="height: 400px;">
                    </div>
                    <div style="text-align: center; margin-top: 15px; display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap;">
                        <button id="restoreSelected" class="success-btn" data-i18n="restoreSelected">恢复选中</button>
                        <button id="emptyRecycleBin" class="danger-btn" data-i18n="emptyRecycleBin">清空回收站</button>
                    </div>
                </div>
            </div>
        </div>
        
        <input type="file" id="configFileInput" style="display: none;" accept=".json">
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        if (window.I18n) {
            I18n.translatePage();
        }
    },

    bindEvents() {
        this.bindModal('openSettings', 'settingsModal', 'close-modal', () => this.initSettingsModal());
        this.bindModal('openHistory', 'historyModal', 'close-history', () => this.renderHistory());
        this.bindModal('openRecycleBin', 'recycleBinModal', 'close-recycle', () => this.renderRecycleBin());

        const saveSettingsBtn = document.getElementById('saveSettings');
        if (saveSettingsBtn) {
            saveSettingsBtn.addEventListener('click', () => this.saveSettings());
        }

        const timeoutRange = document.getElementById('timeoutRange');
        if (timeoutRange) {
            timeoutRange.addEventListener('input', () => {
                document.getElementById('timeoutValue').textContent = `${timeoutRange.value}s`;
            });
        }

        const concurrencyRange = document.getElementById('concurrencyRange');
        if (concurrencyRange) {
            concurrencyRange.addEventListener('input', () => {
                document.getElementById('concurrencyValue').textContent = concurrencyRange.value;
            });
        }

        const titleSimilarityRange = document.getElementById('titleSimilarityRange');
        if (titleSimilarityRange) {
            titleSimilarityRange.addEventListener('input', () => {
                document.getElementById('titleSimilarityValue').textContent = `${titleSimilarityRange.value}%`;
            });
        }

        const clearHistoryBtn = document.getElementById('clearHistory');
        if (clearHistoryBtn) {
            clearHistoryBtn.addEventListener('click', () => this.clearHistory());
        }

        const restoreSelectedBtn = document.getElementById('restoreSelected');
        if (restoreSelectedBtn) {
            restoreSelectedBtn.addEventListener('click', () => this.restoreSelected());
        }

        const emptyRecycleBinBtn = document.getElementById('emptyRecycleBin');
        if (emptyRecycleBinBtn) {
            emptyRecycleBinBtn.addEventListener('click', () => this.emptyRecycleBin());
        }

        this.bindDataManagement();
        this.bindShortcutRecording();

        window.addEventListener('click', (e) => {
            ['settingsModal', 'historyModal', 'recycleBinModal'].forEach(id => {
                const modal = document.getElementById(id);
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            });
        });

        window.addEventListener('scroll', () => {
            const header = document.querySelector('.header');
            if (header) {
                if (window.scrollY > 10) {
                    header.classList.add('scrolled');
                } else {
                    header.classList.remove('scrolled');
                }
            }
        });
    },

    bindDataManagement() {
        const exportConfigBtn = document.getElementById('exportConfigBtn');
        if (exportConfigBtn) {
            exportConfigBtn.addEventListener('click', () => this.exportConfig());
        }

        const importConfigBtn = document.getElementById('importConfigBtn');
        if (importConfigBtn) {
            importConfigBtn.addEventListener('click', () => {
                document.getElementById('configFileInput').click();
            });
        }

        const configFileInput = document.getElementById('configFileInput');
        if (configFileInput) {
            configFileInput.addEventListener('change', (e) => this.importConfig(e));
        }

        const resetConfigBtn = document.getElementById('resetConfigBtn');
        if (resetConfigBtn) {
            resetConfigBtn.addEventListener('click', () => this.resetConfig());
        }

        const exportBookmarksBtn = document.getElementById('exportBookmarksBtn');
        if (exportBookmarksBtn) {
            exportBookmarksBtn.addEventListener('click', () => this.exportBookmarks('json'));
        }

        const exportBookmarksHtmlBtn = document.getElementById('exportBookmarksHtmlBtn');
        if (exportBookmarksHtmlBtn) {
            exportBookmarksHtmlBtn.addEventListener('click', () => this.exportBookmarks('html'));
        }
    },

    bindShortcutRecording() {
        let recordingAction = null;
        let recordedKeys = [];

        const recordBtn = document.querySelectorAll('.key-record-btn');
        recordBtn.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.target.dataset.action;
                if (recordingAction === action) {
                    e.target.textContent = '录制';
                    e.target.style.background = '';
                    recordingAction = null;
                    recordedKeys = [];
                } else {
                    document.querySelectorAll('.key-record-btn').forEach(b => {
                        b.textContent = '录制';
                        b.style.background = '';
                    });
                    recordingAction = action;
                    e.target.textContent = '按任意键...';
                    e.target.style.background = 'var(--primary-gradient)';
                    recordedKeys = [];
                    this.showToast('按下要设置的快捷键组合', 'info');
                }
            });
        });

        document.addEventListener('keydown', (e) => {
            if (!recordingAction) return;
            e.preventDefault();
            
            const key = this.getKeyDisplay(e);
            if (!recordedKeys.includes(key)) {
                recordedKeys.push(key);
            }
            
            const display = recordedKeys.join('+');
            const input = document.getElementById(`shortcut${recordingAction.charAt(0).toUpperCase() + recordingAction.slice(1)}`);
            if (input) {
                input.value = display;
            }
        });

        document.addEventListener('keyup', (e) => {
            if (!recordingAction) return;
            
            if (recordedKeys.length > 0) {
                this.shortcuts[recordingAction] = recordedKeys.join('+');
                this.saveShortcuts();
                this.showToast('快捷键已设置: ' + recordedKeys.join('+'), 'success');
            }
            
            const btn = document.querySelector(`.key-record-btn[data-action="${recordingAction}"]`);
            if (btn) {
                btn.textContent = '录制';
                btn.style.background = '';
            }
            recordingAction = null;
            recordedKeys = [];
        });
    },

    getKeyDisplay(e) {
        const modifiers = [];
        if (e.ctrlKey) modifiers.push('Ctrl');
        if (e.altKey) modifiers.push('Alt');
        if (e.shiftKey) modifiers.push('Shift');
        if (e.metaKey) modifiers.push('Meta');
        
        let key = e.key;
        if (key === ' ') key = 'Space';
        if (key === 'Control') key = 'Ctrl';
        if (key === 'Delete') key = 'Del';
        
        if (modifiers.length > 0 && modifiers.includes(key)) {
            return modifiers.join('+');
        }
        
        return [...modifiers, key].join('+');
    },

    bindModal(btnId, modalId, closeClass, onOpen) {
        const btn = document.getElementById(btnId);
        const modal = document.getElementById(modalId);
        
        if (!btn) console.warn(`Button ${btnId} not found`);
        if (!modal) console.warn(`Modal ${modalId} not found`);
        
        if (!btn || !modal) return;

        console.log(`Binding modal ${modalId} to button ${btnId}`);

        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (onOpen) onOpen();
            modal.style.display = 'block';
            
            if (modalId === 'settingsModal') {
                this.initSettingsModal();
            }
        });

        const closeBtn = modal.querySelector('.' + closeClass);
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                modal.style.display = 'none';
            });
        }
    },

    loadSettings() {
        const savedTimeout = localStorage.getItem('scanTimeout');
        this.requestTimeout = savedTimeout ? parseInt(savedTimeout, 10) : 15000;
        
        const savedTheme = localStorage.getItem('themeMode');
        this.themeMode = savedTheme || 'system';
        
        const savedConcurrency = localStorage.getItem('concurrency');
        this.concurrency = savedConcurrency ? parseInt(savedConcurrency, 10) : 5;
        
        const savedRetryCount = localStorage.getItem('retryCount');
        this.retryCount = savedRetryCount ? parseInt(savedRetryCount, 10) : 2;
        
        const savedMatchMode = localStorage.getItem('matchMode');
        this.matchMode = savedMatchMode || 'all';
        
        const savedTitleSimilarity = localStorage.getItem('titleSimilarity');
        this.titleSimilarity = savedTitleSimilarity ? parseInt(savedTitleSimilarity, 10) : 80;
    },

    initSettingsModal() {
        const timeoutRange = document.getElementById('timeoutRange');
        const timeoutValue = document.getElementById('timeoutValue');
        const languageSelect = document.getElementById('languageSelect');
        const themeSelect = document.getElementById('themeSelect');
        const concurrencyRange = document.getElementById('concurrencyRange');
        const concurrencyValue = document.getElementById('concurrencyValue');
        const retryCountSelect = document.getElementById('retryCountSelect');
        const matchModeSelect = document.getElementById('matchModeSelect');
        const titleSimilarityRange = document.getElementById('titleSimilarityRange');
        const titleSimilarityValue = document.getElementById('titleSimilarityValue');
        const ignoreUrlsTextarea = document.getElementById('ignoreUrlsTextarea');
        const whitelistUrlsTextarea = document.getElementById('whitelistUrlsTextarea');

        if (timeoutRange) {
            timeoutRange.value = this.requestTimeout / 1000;
            timeoutValue.textContent = `${timeoutRange.value}s`;
        }

        if (languageSelect && window.I18n) {
            languageSelect.value = I18n.currentLocale;
        }
        
        if (themeSelect) {
            themeSelect.value = this.themeMode;
            if (window.I18n) {
                themeSelect.options[0].text = I18n.t('themeSystem');
                themeSelect.options[1].text = I18n.t('themeLight');
                themeSelect.options[2].text = I18n.t('themeDark');
            }
        }

        if (concurrencyRange) {
            concurrencyRange.value = this.concurrency;
            concurrencyValue.textContent = this.concurrency;
        }

        if (retryCountSelect) {
            retryCountSelect.value = this.retryCount;
        }

        if (matchModeSelect) {
            matchModeSelect.value = this.matchMode;
        }

        if (titleSimilarityRange) {
            titleSimilarityRange.value = this.titleSimilarity;
            titleSimilarityValue.textContent = `${this.titleSimilarity}%`;
        }

        if (ignoreUrlsTextarea) {
            ignoreUrlsTextarea.value = this.ignoredUrls.join('\n');
        }

        if (whitelistUrlsTextarea) {
            whitelistUrlsTextarea.value = this.whitelistUrls.join('\n');
        }

        this.updateShortcutDisplays();
    },

    updateShortcutDisplays() {
        const shortcuts = {
            checkInvalid: 'Alt+I',
            checkDuplicate: 'Alt+D',
            deleteSelected: 'Alt+Del'
        };

        Object.keys(shortcuts).forEach(action => {
            const input = document.getElementById(`shortcut${action.charAt(0).toUpperCase() + action.slice(1)}`);
            if (input) {
                input.value = this.shortcuts[action] || shortcuts[action];
            }
        });
    },

    saveSettings() {
        const timeoutRange = document.getElementById('timeoutRange');
        const languageSelect = document.getElementById('languageSelect');
        const themeSelect = document.getElementById('themeSelect');
        const concurrencyRange = document.getElementById('concurrencyRange');
        const retryCountSelect = document.getElementById('retryCountSelect');
        const matchModeSelect = document.getElementById('matchModeSelect');
        const titleSimilarityRange = document.getElementById('titleSimilarityRange');
        const ignoreUrlsTextarea = document.getElementById('ignoreUrlsTextarea');
        const whitelistUrlsTextarea = document.getElementById('whitelistUrlsTextarea');
        
        if (timeoutRange) {
            const val = parseInt(timeoutRange.value, 10);
            this.requestTimeout = val * 1000;
            localStorage.setItem('scanTimeout', this.requestTimeout);
        }

        if (concurrencyRange) {
            this.concurrency = parseInt(concurrencyRange.value, 10);
            localStorage.setItem('concurrency', this.concurrency);
        }

        if (retryCountSelect) {
            this.retryCount = parseInt(retryCountSelect.value, 10);
            localStorage.setItem('retryCount', this.retryCount);
        }

        if (matchModeSelect) {
            this.matchMode = matchModeSelect.value;
            localStorage.setItem('matchMode', this.matchMode);
        }

        if (titleSimilarityRange) {
            this.titleSimilarity = parseInt(titleSimilarityRange.value, 10);
            localStorage.setItem('titleSimilarity', this.titleSimilarity);
        }

        if (languageSelect && window.I18n) {
            const newLang = languageSelect.value;
            if (newLang !== I18n.currentLocale) {
                I18n.setLanguage(newLang);
                location.reload();
            }
        }
        
        if (themeSelect) {
            const newTheme = themeSelect.value;
            this.themeMode = newTheme;
            localStorage.setItem('themeMode', newTheme);
            this.applyTheme();
        }

        if (ignoreUrlsTextarea) {
            this.ignoredUrls = ignoreUrlsTextarea.value.split('\n').map(u => u.trim()).filter(u => u);
            this.saveIgnoredList();
        }

        if (whitelistUrlsTextarea) {
            this.whitelistUrls = whitelistUrlsTextarea.value.split('\n').map(u => u.trim()).filter(u => u);
            this.saveWhitelist();
        }

        document.getElementById('settingsModal').style.display = 'none';
        this.showToast('设置已保存', 'success', '成功');
    },
    
    applyTheme() {
        const root = document.documentElement;
        if (this.themeMode === 'system') {
            const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            root.setAttribute('data-theme', isDark ? 'dark' : 'light');
            this.setupSystemThemeListener();
        } else {
            root.setAttribute('data-theme', this.themeMode);
        }
    },
    
    setupSystemThemeListener() {
        if (!this._mediaQuery) {
            this._mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            const handler = () => {
                if (this.themeMode === 'system') {
                    document.documentElement.setAttribute('data-theme', this._mediaQuery.matches ? 'dark' : 'light');
                }
            };
            this._mediaQuery.addEventListener('change', handler);
        }
    },

    loadIgnoredList() {
        try {
            const saved = localStorage.getItem('ignoredUrls');
            this.ignoredUrls = saved ? JSON.parse(saved) : [];
        } catch (e) {
            this.ignoredUrls = [];
        }
    },

    saveIgnoredList() {
        localStorage.setItem('ignoredUrls', JSON.stringify(this.ignoredUrls));
    },

    isUrlIgnored(url) {
        return this.ignoredUrls.some(ignored => {
            try {
                return url.includes(ignored) || new URL(url).hostname.includes(ignored);
            } catch {
                return url.includes(ignored);
            }
        });
    },

    loadWhitelist() {
        try {
            const saved = localStorage.getItem('whitelistUrls');
            this.whitelistUrls = saved ? JSON.parse(saved) : [];
        } catch (e) {
            this.whitelistUrls = [];
        }
    },

    saveWhitelist() {
        localStorage.setItem('whitelistUrls', JSON.stringify(this.whitelistUrls));
    },

    isUrlWhitelisted(url) {
        return this.whitelistUrls.some(whitelisted => {
            try {
                return url.includes(whitelisted) || new URL(url).hostname.includes(whitelisted);
            } catch {
                return url.includes(whitelisted);
            }
        });
    },

    loadShortcuts() {
        try {
            const saved = localStorage.getItem('shortcuts');
            this.shortcuts = saved ? JSON.parse(saved) : {};
        } catch (e) {
            this.shortcuts = {};
        }
    },

    saveShortcuts() {
        localStorage.setItem('shortcuts', JSON.stringify(this.shortcuts));
    },

    checkShortcut(e, action) {
        const defaultShortcuts = {
            checkInvalid: { alt: true, key: 'i', code: 'KeyI' },
            checkDuplicate: { alt: true, key: 'd', code: 'KeyD' },
            deleteSelected: { alt: true, key: 'Delete', code: 'Delete' }
        };

        const custom = this.shortcuts[action];
        if (custom) {
            const keys = custom.split('+');
            let matches = true;
            keys.forEach(k => {
                if (k === 'Alt' && !e.altKey) matches = false;
                if (k === 'Ctrl' && !e.ctrlKey) matches = false;
                if (k === 'Shift' && !e.shiftKey) matches = false;
                if (k === 'Meta' && !e.metaKey) matches = false;
            });
            const nonModifierKeys = keys.filter(k => !['Alt', 'Ctrl', 'Shift', 'Meta'].includes(k));
            if (nonModifierKeys.length > 0) {
                const lastKey = nonModifierKeys[nonModifierKeys.length - 1];
                if (e.key.toLowerCase() !== lastKey.toLowerCase() && 
                    e.code !== lastKey &&
                    e.key !== lastKey) {
                    matches = false;
                }
            }
            return matches;
        }

        const def = defaultShortcuts[action];
        if (!def) return false;

        if (def.alt && !e.altKey) return false;
        if (def.ctrl && !e.ctrlKey) return false;
        if (def.shift && !e.shiftKey) return false;

        if (def.code && e.code !== def.code) {
            if (def.key && e.key.toLowerCase() !== def.key.toLowerCase()) {
                return false;
            }
        }
        return true;
    },

    async checkUrlValidity(url, retryCount = 0) {
        if (this.isUrlWhitelisted(url)) {
            return { valid: true, status: 'whitelisted', message: '在白名单中' };
        }

        if (this.isUrlIgnored(url)) {
            return { valid: true, status: 'ignored', message: '在忽略名单中' };
        }

        if (url.startsWith('chrome://') || 
            url.startsWith('chrome-extension://') ||
            url.startsWith('about:') ||
            url.startsWith('file://') ||
            url.startsWith('edge://') ||
            url.startsWith('brave://')) {
            return { valid: true, status: 'internal', message: '浏览器内部页面' };
        }

        const maxRetries = this.retryCount || 2;
        const timeout = this.requestTimeout || 15000;

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), timeout);

            const response = await fetch(url, {
                method: 'HEAD',
                signal: controller.signal,
                mode: 'no-cors',
                cache: 'no-cache'
            });

            clearTimeout(timeoutId);

            if (response.type === 'opaque') {
                return { 
                    valid: true, 
                    status: 'unknown', 
                    message: '跨域响应，无法确定状态'
                };
            }

            if (response.ok) {
                return { valid: true, status: 'ok', statusCode: response.status };
            }

            if (response.status >= 500 && response.status < 600) {
                if (retryCount < maxRetries) {
                    await new Promise(r => setTimeout(r, 1000 * (retryCount + 1)));
                    return this.checkUrlValidity(url, retryCount + 1);
                }
                return { 
                    valid: false, 
                    status: 'error', 
                    statusCode: response.status,
                    message: `服务器错误: ${response.status}`
                };
            }

            if (response.status >= 400 && response.status < 500) {
                if (response.status === 401 || response.status === 403) {
                    return { 
                        valid: true, 
                        status: 'auth', 
                        statusCode: response.status,
                        message: '需要认证'
                    };
                }
                if (response.status === 404) {
                    if (retryCount < maxRetries) {
                        await new Promise(r => setTimeout(r, 500 * (retryCount + 1)));
                        return this.checkUrlValidity(url, retryCount + 1);
                    }
                    return { 
                        valid: false, 
                        status: 'notfound', 
                        statusCode: 404,
                        message: '页面未找到'
                    };
                }
            }

            return { 
                valid: true, 
                status: 'warning', 
                statusCode: response.status,
                message: `HTTP状态: ${response.status}`
            };

        } catch (error) {
            if (error.name === 'AbortError') {
                if (retryCount < maxRetries) {
                    return this.checkUrlValidity(url, retryCount + 1);
                }
                return { 
                    valid: false, 
                    status: 'timeout', 
                    message: '请求超时'
                };
            }

            if (error.message && error.message.includes('Failed to fetch') || 
                error.name === 'TypeError') {
                try {
                    const controller = new AbortController();
                    const timeoutId = setTimeout(() => controller.abort(), timeout / 2);

                    const getResponse = await fetch(url, {
                        method: 'GET',
                        signal: controller.signal,
                        mode: 'no-cors'
                    });

                    clearTimeout(timeoutId);

                    return { 
                        valid: true, 
                        status: 'unknown', 
                        message: '可能有效（GET请求响应）'
                    };
                } catch (getError) {
                    if (retryCount < maxRetries) {
                        return this.checkUrlValidity(url, retryCount + 1);
                    }
                    return { 
                        valid: false, 
                        status: 'network', 
                        message: '网络错误或域名不存在'
                    };
                }
            }

            if (retryCount < maxRetries) {
                return this.checkUrlValidity(url, retryCount + 1);
            }

            return { 
                valid: false, 
                status: 'error', 
                message: error.message || '检测失败'
            };
        }
    },

    findDuplicateBookmarks(bookmarks) {
        const urlMap = new Map();
        const titleMap = new Map();
        const domainMap = new Map();
        const duplicateGroups = [];

        const normalizeUrl = (url) => {
            try {
                const u = new URL(url);
                return u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/$/, '') + u.search;
            } catch {
                return url;
            }
        };

        const getDomain = (url) => {
            try {
                return new URL(url).hostname.replace(/^www\./, '');
            } catch {
                return '';
            }
        };

        const calculateTitleSimilarity = (title1, title2) => {
            if (!title1 || !title2) return 0;
            const t1 = title1.toLowerCase().trim();
            const t2 = title2.toLowerCase().trim();
            
            if (t1 === t2) return 100;
            
            const s1 = new Set(t1.split(/\s+/));
            const s2 = new Set(t2.split(/\s+/));
            const intersection = new Set([...s1].filter(x => s2.has(x)));
            const union = new Set([...s1, ...s2]);
            
            return Math.round((intersection.size / union.size) * 100);
        };

        const mode = this.matchMode || 'all';
        const titleThreshold = this.titleSimilarity || 80;

        bookmarks.forEach(bookmark => {
            if (!bookmark.url) return;

            const normalizedUrl = normalizeUrl(bookmark.url);
            const domain = getDomain(bookmark.url);
            const title = bookmark.title || '';

            if (mode === 'url' || mode === 'all') {
                if (!urlMap.has(normalizedUrl)) {
                    urlMap.set(normalizedUrl, []);
                }
                urlMap.get(normalizedUrl).push({
                    ...bookmark,
                    matchType: 'url'
                });
            }

            if (mode === 'title' || mode === 'title-domain' || mode === 'all') {
                if (title.length > 2) {
                    const titleKey = title.toLowerCase();
                    if (!titleMap.has(titleKey)) {
                        titleMap.set(titleKey, []);
                    }
                    titleMap.get(titleKey).push({
                        ...bookmark,
                        matchType: 'title'
                    });
                }
            }

            if (mode === 'domain' || mode === 'title-domain') {
                if (domain) {
                    if (!domainMap.has(domain)) {
                        domainMap.set(domain, []);
                    }
                    domainMap.get(domain).push({
                        ...bookmark,
                        matchType: 'domain'
                    });
                }
            }
        });

        const addedUrls = new Set();
        const processedPairs = new Set();

        if (mode === 'url' || mode === 'all') {
            urlMap.forEach((group, url) => {
                if (group.length > 1) {
                    const sorted = [...group].sort((a, b) => (a.dateAdded || 0) - (b.dateAdded || 0));
                    duplicateGroups.push({
                        type: 'url',
                        url: url,
                        bookmarks: sorted,
                        similarity: 100
                    });
                    sorted.forEach(b => addedUrls.add(b.id));
                }
            });
        }

        if (mode === 'title' || mode === 'title-domain' || mode === 'all') {
            titleMap.forEach((group, titleKey) => {
                if (group.length > 1) {
                    const toAdd = group.filter(b => !addedUrls.has(b.id));
                    if (toAdd.length > 1) {
                        const sorted = [...toAdd].sort((a, b) => (a.dateAdded || 0) - (b.dateAdded || 0));
                        duplicateGroups.push({
                            type: 'title',
                            title: group[0].title,
                            bookmarks: sorted,
                            similarity: 100
                        });
                        sorted.forEach(b => addedUrls.add(b.id));
                    }
                }
            });
        }

        if (mode === 'domain' || mode === 'title-domain') {
            domainMap.forEach((group, domain) => {
                if (group.length > 1) {
                    for (let i = 0; i < group.length; i++) {
                        for (let j = i + 1; j < group.length; j++) {
                            const b1 = group[i];
                            const b2 = group[j];
                            
                            if (addedUrls.has(b1.id) || addedUrls.has(b2.id)) continue;
                            
                            const pairKey = [b1.id, b2.id].sort().join('-');
                            if (processedPairs.has(pairKey)) continue;

                            const titleSim = calculateTitleSimilarity(b1.title, b2.title);
                            
                            if (titleSim >= titleThreshold) {
                                processedPairs.add(pairKey);
                                
                                const existingGroup = duplicateGroups.find(g => 
                                    g.bookmarks.some(b => b.id === b1.id || b.id === b2.id)
                                );
                                
                                if (existingGroup) {
                                    if (!existingGroup.bookmarks.some(b => b.id === b1.id)) {
                                        existingGroup.bookmarks.push({...b1, matchType: 'domain'});
                                        addedUrls.add(b1.id);
                                    }
                                    if (!existingGroup.bookmarks.some(b => b.id === b2.id)) {
                                        existingGroup.bookmarks.push({...b2, matchType: 'domain'});
                                        addedUrls.add(b2.id);
                                    }
                                } else {
                                    duplicateGroups.push({
                                        type: 'title-domain',
                                        domain: domain,
                                        bookmarks: [
                                            {...b1, matchType: 'domain'},
                                            {...b2, matchType: 'domain'}
                                        ].sort((a, b) => (a.dateAdded || 0) - (b.dateAdded || 0)),
                                        similarity: titleSim
                                    });
                                    addedUrls.add(b1.id);
                                    addedUrls.add(b2.id);
                                }
                            }
                        }
                    }
                }
            });
        }

        return duplicateGroups;
    },

    async exportConfig() {
        const config = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            settings: {
                themeMode: this.themeMode,
                requestTimeout: this.requestTimeout,
                concurrency: this.concurrency,
                retryCount: this.retryCount,
                matchMode: this.matchMode,
                titleSimilarity: this.titleSimilarity
            },
            ignoredUrls: this.ignoredUrls,
            whitelistUrls: this.whitelistUrls,
            shortcuts: this.shortcuts,
            scanHistory: this.getScanHistory()
        };

        const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `fox-bookmarks-config-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showToast('配置已导出', 'success', '成功');
    },

    importConfig(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const config = JSON.parse(e.target.result);
                
                if (config.settings) {
                    if (config.settings.themeMode !== undefined) {
                        this.themeMode = config.settings.themeMode;
                        localStorage.setItem('themeMode', this.themeMode);
                        this.applyTheme();
                    }
                    if (config.settings.requestTimeout !== undefined) {
                        this.requestTimeout = config.settings.requestTimeout;
                        localStorage.setItem('scanTimeout', this.requestTimeout);
                    }
                    if (config.settings.concurrency !== undefined) {
                        this.concurrency = config.settings.concurrency;
                        localStorage.setItem('concurrency', this.concurrency);
                    }
                    if (config.settings.retryCount !== undefined) {
                        this.retryCount = config.settings.retryCount;
                        localStorage.setItem('retryCount', this.retryCount);
                    }
                    if (config.settings.matchMode !== undefined) {
                        this.matchMode = config.settings.matchMode;
                        localStorage.setItem('matchMode', this.matchMode);
                    }
                    if (config.settings.titleSimilarity !== undefined) {
                        this.titleSimilarity = config.settings.titleSimilarity;
                        localStorage.setItem('titleSimilarity', this.titleSimilarity);
                    }
                }

                if (config.ignoredUrls) {
                    this.ignoredUrls = config.ignoredUrls;
                    this.saveIgnoredList();
                }

                if (config.whitelistUrls) {
                    this.whitelistUrls = config.whitelistUrls;
                    this.saveWhitelist();
                }

                if (config.shortcuts) {
                    this.shortcuts = config.shortcuts;
                    this.saveShortcuts();
                }

                this.showToast('配置已导入，页面将刷新', 'success', '成功');
                setTimeout(() => location.reload(), 1000);

            } catch (error) {
                this.showToast('配置文件格式错误', 'error', '失败');
                console.error('Import error:', error);
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    },

    resetConfig() {
        if (!confirm('确定要重置所有配置吗？这将删除所有自定义设置。')) return;

        localStorage.removeItem('themeMode');
        localStorage.removeItem('scanTimeout');
        localStorage.removeItem('concurrency');
        localStorage.removeItem('retryCount');
        localStorage.removeItem('matchMode');
        localStorage.removeItem('titleSimilarity');
        localStorage.removeItem('ignoredUrls');
        localStorage.removeItem('whitelistUrls');
        localStorage.removeItem('shortcuts');
        localStorage.removeItem('scanHistory');

        this.loadSettings();
        this.loadIgnoredList();
        this.loadWhitelist();
        this.loadShortcuts();
        this.applyTheme();

        this.showToast('配置已重置', 'success', '成功');
        this.initSettingsModal();
    },

    async exportBookmarks(format = 'json') {
        try {
            const tree = await chrome.bookmarks.getTree();
            
            const extractBookmarks = (nodes, path = []) => {
                let bookmarks = [];
                nodes.forEach(node => {
                    const currentPath = [...path, node.title];
                    if (node.url) {
                        bookmarks.push({
                            id: node.id,
                            title: node.title,
                            url: node.url,
                            path: currentPath.join(' > '),
                            dateAdded: node.dateAdded,
                            parentId: node.parentId
                        });
                    }
                    if (node.children) {
                        bookmarks = bookmarks.concat(extractBookmarks(node.children, currentPath));
                    }
                });
                return bookmarks;
            };

            const allBookmarks = extractBookmarks(tree);

            if (format === 'json') {
                const data = {
                    version: '1.0',
                    exportDate: new Date().toISOString(),
                    count: allBookmarks.length,
                    bookmarks: allBookmarks
                };

                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `fox-bookmarks-${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);

            } else if (format === 'html') {
                const generateHtml = (bookmarks) => {
                    let html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<!-- This is an automatically generated file.
     It will be read and overwritten.
     DO NOT EDIT! -->
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
`;
                    bookmarks.forEach(b => {
                        const addDate = b.dateAdded ? Math.floor(b.dateAdded / 1000) : '';
                        html += `    <DT><A HREF="${b.url}" ADD_DATE="${addDate}">${b.title}</A>
`;
                    });
                    html += `</DL><p>
`;
                    return html;
                };

                const blob = new Blob([generateHtml(allBookmarks)], { type: 'text/html;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `fox-bookmarks-${new Date().toISOString().split('T')[0]}.html`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

            this.showToast(`书签已导出 (${allBookmarks.length} 个书签)`, 'success', '成功');

        } catch (error) {
            this.showToast('导出失败: ' + error.message, 'error', '失败');
            console.error('Export error:', error);
        }
    },

    filterBookmarks(bookmarks, searchTerm, filters = {}) {
        if (!searchTerm && Object.keys(filters).length === 0) {
            return bookmarks;
        }

        const term = searchTerm.toLowerCase().trim();

        return bookmarks.filter(bookmark => {
            if (term) {
                const titleMatch = bookmark.title?.toLowerCase().includes(term);
                const urlMatch = bookmark.url?.toLowerCase().includes(term);
                const pathMatch = bookmark.path?.toLowerCase().includes(term);
                
                if (!titleMatch && !urlMatch && !pathMatch) {
                    return false;
                }
            }

            if (filters.type === 'invalid' && !bookmark.isInvalid) {
                return false;
            }
            if (filters.type === 'duplicate' && !bookmark.isDuplicate) {
                return false;
            }
            if (filters.type === 'empty' && !bookmark.isFolder) {
                return false;
            }

            if (filters.domain) {
                try {
                    const bookmarkDomain = new URL(bookmark.url).hostname.replace(/^www\./, '');
                    if (!bookmarkDomain.includes(filters.domain)) {
                        return false;
                    }
                } catch {
                    return false;
                }
            }

            return true;
        });
    },

    getScanHistory() {
        try {
            return JSON.parse(localStorage.getItem('scanHistory') || '[]');
        } catch (e) {
            return [];
        }
    },

    addScanHistory(type, total, found, duration) {
        const history = this.getScanHistory();
        const record = {
            id: Date.now(),
            date: new Date().toLocaleString(),
            type,
            total,
            found,
            cleaned: 0,
            duration
        };
        history.unshift(record);
        if (history.length > 50) history.pop();
        localStorage.setItem('scanHistory', JSON.stringify(history));
        return record.id;
    },

    updateHistoryCleaned(scanId, count) {
        if (!scanId) return;
        const history = this.getScanHistory();
        const index = history.findIndex(item => item.id === scanId);
        if (index !== -1) {
            history[index].cleaned += count;
            localStorage.setItem('scanHistory', JSON.stringify(history));
        }
    },

    renderHistory() {
        const historyList = document.getElementById('historyList');
        const history = this.getScanHistory();
        
        if (history.length === 0) {
            historyList.innerHTML = `<div style="text-align:center; padding: 20px; color: var(--text-secondary);">${I18n.t('noHistory')}</div>`;
            return;
        }

        historyList.innerHTML = history.map(item => `
            <div class="history-item">
                <div class="history-date">${item.date}</div>
                <div class="history-detail">
                    <span>
                        <strong>${item.type === 'invalid' ? I18n.t('invalidScan') : I18n.t('duplicateScan')}</strong>
                        <span style="color: var(--text-secondary); margin-left: 8px;">(${item.duration}s)</span>
                    </span>
                    <span>
                        <span style="color: var(--text-secondary);">${I18n.t('scanLabel')}${item.total}</span>
                        <span style="margin: 0 8px; color: ${item.found > 0 ? 'var(--danger-color)' : 'var(--success-color)'};">${I18n.t('foundLabel')}${item.found}</span>
                        <span style="color: var(--primary-color);">${I18n.t('cleanedLabel')}${item.cleaned}</span>
                    </span>
                </div>
            </div>
        `).join('');
    },

    clearHistory() {
        if (confirm(I18n.t('confirmClearHistory'))) {
            localStorage.removeItem('scanHistory');
            this.renderHistory();
            this.showToast('历史已清空', 'info');
        }
    },

    loadRestoreMap() {
        try {
            this.restoreMap = JSON.parse(localStorage.getItem('restoreMap') || '{}');
        } catch (e) {
            this.restoreMap = {};
        }
    },

    saveRestoreMap() {
        localStorage.setItem('restoreMap', JSON.stringify(this.restoreMap));
    },

    async getOrCreateRecycleBin() {
        const recycleBinTitle = I18n.t('recycleBinTitle');
        
        const searchResults = await chrome.bookmarks.search({ title: recycleBinTitle });
        const existingFolder = searchResults.find(node => !node.url);
        
        if (existingFolder) {
            return existingFolder.id;
        } else {
            const newFolder = await chrome.bookmarks.create({
                title: recycleBinTitle
            });
            return newFolder.id;
        }
    },

    async renderRecycleBin() {
        const recycleList = document.getElementById('recycleList');
        const recycleBinId = await this.getOrCreateRecycleBin();
        const children = await chrome.bookmarks.getChildren(recycleBinId);

        if (children.length === 0) {
            recycleList.innerHTML = `<div class="empty-state">
                <div class="empty-icon">🗑️</div>
                <h3>${I18n.t('recycleBinEmpty')}</h3>
            </div>`;
            return;
        }

        recycleList.innerHTML = children.map(item => `
            <div class="bookmark-item">
                <input type="checkbox" data-id="${item.id}">
                <div class="bookmark-info">
                    <div class="bookmark-title">${item.title || '无标题'}</div>
                    <div class="bookmark-url">
                        <a target="_blank" href="${item.url || '#'}">${item.url || '文件夹'}</a>
                    </div>
                    <div class="bookmark-path" style="font-size: 11px; margin-top: 2px; color: var(--text-secondary);">
                        ${this.restoreMap[item.id] ? I18n.t('restoreMapFound') : I18n.t('restoreMapUnknown')}
                    </div>
                </div>
            </div>
        `).join('');
    },

    async restoreSelected() {
        const recycleList = document.getElementById('recycleList');
        const checkboxes = Array.from(recycleList.querySelectorAll('input[type="checkbox"]:checked'));
        if (checkboxes.length === 0) {
            alert(I18n.t('selectItem'));
            return;
        }

        let successCount = 0;
        for (const checkbox of checkboxes) {
            const id = checkbox.dataset.id;
            const meta = this.restoreMap[id];
            
            try {
                if (meta && meta.parentId) {
                    try {
                        await chrome.bookmarks.move(id, { parentId: meta.parentId, index: meta.index });
                    } catch (err) {
                        console.warn('Restore to original parent failed, trying to use Other Bookmarks', err);
                        const tree = await chrome.bookmarks.getTree();
                        const otherBookmarks = tree[0].children?.find(n => n.id === '2');
                        if (otherBookmarks) {
                            await chrome.bookmarks.move(id, { parentId: otherBookmarks.id });
                        } else {
                            continue;
                        }
                    }
                } else {
                    const tree = await chrome.bookmarks.getTree();
                    const otherBookmarks = tree[0].children?.find(n => n.id === '2');
                    if (otherBookmarks) {
                        await chrome.bookmarks.move(id, { parentId: otherBookmarks.id });
                    } else {
                        continue;
                    }
                }
                
                successCount++;
                delete this.restoreMap[id];
            } catch (e) {
                console.error('Restore failed', e);
            }
        }
        this.saveRestoreMap();
        await this.renderRecycleBin();
        this.showToast(I18n.t('restoreCountSuccess', { count: successCount }), 'success', '成功');
    },

    async emptyRecycleBin() {
        if (!confirm(I18n.t('confirmEmptyRecycle'))) return;
        
        const recycleBinId = await this.getOrCreateRecycleBin();
        const children = await chrome.bookmarks.getChildren(recycleBinId);
        
        for (const child of children) {
            await chrome.bookmarks.removeTree(child.id);
            if (this.restoreMap[child.id]) {
                delete this.restoreMap[child.id];
            }
        }
        this.saveRestoreMap();
        await this.renderRecycleBin();
        this.showToast('回收站已清空', 'info');
    },

    async moveToRecycleBin(itemsToDelete) {
        const recycleBinId = await this.getOrCreateRecycleBin();
        let successCount = 0;

        for (const item of itemsToDelete) {
            try {
                if (item.id === recycleBinId) continue;

                try {
                    const [node] = await chrome.bookmarks.get(item.id);
                    if (node) {
                        this.restoreMap[item.id] = {
                            id: item.id,
                            parentId: node.parentId,
                            index: node.index,
                            dateDeleted: Date.now()
                        };
                    }
                } catch (err) {
                    console.warn('Failed to get bookmark info for restore', err);
                }

                await chrome.bookmarks.move(item.id, { parentId: recycleBinId });
                successCount++;
            } catch (e) {
                console.error('Move to recycle bin failed', e);
            }
        }
        this.saveRestoreMap();
        return successCount;
    }
};

window.AppCommon = AppCommon;
