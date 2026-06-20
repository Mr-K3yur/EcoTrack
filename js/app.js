/**
 * EcoTrack — Main Application Controller
 * 
 * Handles navigation (with hash routing), event delegation, UI rendering,
 * modal management, confirmation dialogs, and orchestrates all modules
 * (Storage, Charts, Insights, Achievements, GeminiAI).
 */

const App = (() => {
    'use strict';

    let currentSection = 'dashboard';
    let currentCategory = 'all';
    let _lastDashboardHash = '';

    // ── Security: HTML Sanitization ─────────────────────────────────

    /**
     * Escape HTML special characters to prevent XSS.
     * @param {string} str - Untrusted string
     * @returns {string} Escaped string safe for innerHTML
     */
    function sanitizeHTML(str) {
        if (typeof str !== 'string') return '';
        const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return str.replace(/[&<>"']/g, c => map[c]);
    }

    // ── Initialization ──────────────────────────────────────────────

    function init() {
        Storage.init();
        setupNavigation();
        setupMobileMenu();
        setupLogModal();
        setupGoalModal();
        setupConfirmModal();
        setupSettings();
        setupHistoryFilters();
        setupHashRouting();
        renderSidebarLevel();
        renderSidebarStreak();
        displayRandomFact();

        // Navigate to hash or default
        const hash = window.location.hash.replace('#', '');
        const validSections = ['dashboard', 'log', 'insights', 'goals', 'achievements', 'history', 'settings'];
        navigate(validSections.includes(hash) ? hash : 'dashboard');
    }

    // ── Hash Routing ────────────────────────────────────────────────

    function setupHashRouting() {
        window.addEventListener('hashchange', () => {
            const hash = window.location.hash.replace('#', '');
            const validSections = ['dashboard', 'log', 'insights', 'goals', 'achievements', 'history', 'settings'];
            if (validSections.includes(hash) && hash !== currentSection) {
                navigate(hash);
            }
        });
    }

    // ── Navigation ──────────────────────────────────────────────────

    function setupNavigation() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const section = item.dataset.section;
                if (section) navigate(section);
            });
        });
    }

    function navigate(section) {
        currentSection = section;

        // Update URL hash without triggering hashchange
        if (window.location.hash !== `#${section}`) {
            history.pushState(null, '', `#${section}`);
        }

        // Update nav
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.section === section);
        });

        // Show section
        document.querySelectorAll('.page-section').forEach(el => {
            el.classList.toggle('active', el.id === `section-${section}`);
        });

        // Close mobile sidebar
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebar-overlay').classList.remove('active');

        // Render section content
        switch (section) {
            case 'dashboard': renderDashboard(); break;
            case 'log': renderLogSection(); break;
            case 'insights': renderInsightsSection(); break;
            case 'goals': renderGoalsSection(); break;
            case 'achievements': renderAchievementsSection(); break;
            case 'history': renderHistorySection(); break;
        }
    }

    // ── Mobile Menu ─────────────────────────────────────────────────

    function setupMobileMenu() {
        const toggle = document.getElementById('mobile-toggle');
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebar-overlay');

        toggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            overlay.classList.toggle('active');
        });

        overlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            overlay.classList.remove('active');
        });
    }

    // ── Confirmation Modal ──────────────────────────────────────────

    let _confirmResolve = null;

    function setupConfirmModal() {
        const modal = document.getElementById('confirm-modal');
        const btnConfirm = document.getElementById('confirm-btn-yes');
        const btnCancel = document.getElementById('confirm-btn-no');

        btnConfirm.addEventListener('click', () => {
            modal.classList.remove('active');
            if (_confirmResolve) _confirmResolve(true);
            _confirmResolve = null;
        });

        btnCancel.addEventListener('click', () => {
            modal.classList.remove('active');
            if (_confirmResolve) _confirmResolve(false);
            _confirmResolve = null;
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
                if (_confirmResolve) _confirmResolve(false);
                _confirmResolve = null;
            }
        });
    }

    /**
     * Show a styled confirmation dialog (replaces native confirm()).
     * @param {string} title
     * @param {string} message
     * @returns {Promise<boolean>}
     */
    function showConfirm(title, message) {
        return new Promise(resolve => {
            _confirmResolve = resolve;
            document.getElementById('confirm-title').textContent = title;
            document.getElementById('confirm-message').textContent = message;
            document.getElementById('confirm-modal').classList.add('active');
            document.getElementById('confirm-btn-no').focus();
        });
    }

    // ── Dashboard Rendering ─────────────────────────────────────────

    function renderDashboard() {
        const stats = Storage.getStats();
        const entries = Storage.getEntries();

        // Data-hash check — skip re-render if nothing changed
        const dataHash = `${entries.length}-${stats.todayTotal}-${stats.weekTotal}-${stats.monthTotal}`;
        if (dataHash === _lastDashboardHash) return;
        _lastDashboardHash = dataHash;

        // Stat cards — fixed: use raw numbers, don't double-up units
        const todayVal = stats.todayTotal > 0 ? stats.todayTotal.toFixed(1) : '0';
        document.getElementById('stat-today').innerHTML = 
            `${todayVal}<span class="stat-unit">kg CO₂</span>`;
        
        const weekVal = stats.weekTotal > 0 ? stats.weekTotal.toFixed(1) : '0';
        document.getElementById('stat-week').innerHTML = 
            `${weekVal}<span class="stat-unit">kg CO₂</span>`;
        
        const monthVal = stats.monthTotal > 0 ? stats.monthTotal.toFixed(1) : '0';
        document.getElementById('stat-month').innerHTML = 
            `${monthVal}<span class="stat-unit">kg CO₂</span>`;
        
        const yearlyDisplay = stats.yearlyEstimate >= 1000 
            ? `${(stats.yearlyEstimate / 1000).toFixed(1)}<span class="stat-unit">t CO₂</span>`
            : `${stats.yearlyEstimate}<span class="stat-unit">kg CO₂</span>`;
        document.getElementById('stat-yearly').innerHTML = yearlyDisplay;

        // Yearly comparison
        const profile = Storage.getProfile();
        const avgKey = profile.country || 'global';
        const avg = CarbonData.AVERAGES[avgKey] || CarbonData.AVERAGES.global;
        if (stats.yearlyEstimate > 0) {
            const pct = Math.round(((stats.yearlyEstimate - avg.yearly) / avg.yearly) * 100);
            const el = document.getElementById('stat-yearly-compare');
            if (pct < 0) {
                el.innerHTML = `<span class="trend-down">↓ ${Math.abs(pct)}%</span> below ${sanitizeHTML(avg.label)}`;
            } else {
                el.innerHTML = `<span class="trend-up">↑ ${pct}%</span> above ${sanitizeHTML(avg.label)}`;
            }
        }

        // Trend chart
        const dailyData = CarbonData.getDailyBreakdown(entries, 30);
        Charts.drawLineChart(document.getElementById('chart-trend'), {
            labels: dailyData.map(d => {
                const date = new Date(d.date);
                return `${date.getDate()}/${date.getMonth() + 1}`;
            }),
            values: dailyData.map(d => d.total)
        }, { color: '#10B981', height: 220 });

        // Donut chart
        const catBreakdown = stats.categoryBreakdown;
        const catData = Object.entries(CarbonData.CATEGORIES)
            .filter(([key]) => catBreakdown[key] > 0)
            .map(([key, cat]) => ({
                label: cat.name,
                value: catBreakdown[key],
                color: getComputedStyle(document.documentElement).getPropertyValue(`--color-${key}`).trim()
            }));

        if (catData.length > 0) {
            Charts.drawDonut(document.getElementById('chart-donut'), {
                labels: catData.map(d => d.label),
                values: catData.map(d => d.value),
                colors: catData.map(d => d.color)
            });

            // Legend
            const legendEl = document.getElementById('chart-legend');
            legendEl.innerHTML = catData.map(d => `
                <div class="legend-item">
                    <span class="legend-dot" style="background:${d.color}"></span>
                    ${sanitizeHTML(d.label)}: ${CarbonData.formatCO2(d.value)}
                </div>
            `).join('');
        } else {
            Charts.drawDonut(document.getElementById('chart-donut'), {
                labels: [], values: [], colors: []
            });
            document.getElementById('chart-legend').innerHTML = '';
        }

        // Comparison bars
        renderComparisonBars(stats.yearlyEstimate);

        // Recent activity
        renderRecentActivity(entries.slice(-5).reverse());
    }

    function renderComparisonBars(yearlyEstimate) {
        const container = document.getElementById('comparison-list');
        const allData = [
            { key: 'you', label: 'You', value: yearlyEstimate, isYou: true },
            ...Object.entries(CarbonData.AVERAGES).map(([key, avg]) => ({
                key, label: avg.label, value: avg.yearly, isYou: false
            }))
        ];

        const maxVal = Math.max(...allData.map(d => d.value), 1);

        container.innerHTML = allData.map(d => {
            const pct = (d.value / maxVal) * 100;
            const color = d.isYou ? 'var(--color-primary)' : 
                          d.key === 'target_2030' ? 'var(--color-success)' : 'var(--color-text-dimmed)';
            return `
                <div class="comparison-item ${d.isYou ? 'you' : ''}">
                    <span class="comparison-label">${sanitizeHTML(d.label)}</span>
                    <div class="comparison-bar-bg">
                        <div class="comparison-bar-fill" style="width:${pct}%; background:${color};"></div>
                    </div>
                    <span class="comparison-value">${CarbonData.formatCO2(d.value)}</span>
                </div>
            `;
        }).join('');
    }

    function renderRecentActivity(entries) {
        const container = document.getElementById('dashboard-recent');
        if (entries.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="padding:var(--space-8)">
                    <div class="empty-icon">📝</div>
                    <div class="empty-title">No activities logged yet</div>
                    <div class="empty-text">Start logging your daily activities to see them here.</div>
                    <button class="btn btn-primary" onclick="App.navigate('log')">Log First Activity</button>
                </div>
            `;
            return;
        }

        container.innerHTML = entries.map(entry => {
            const activity = CarbonData.ACTIVITIES[entry.activityId];
            if (!activity) return '';
            const co2Class = entry.co2 < 0 ? 'positive' : 'negative';
            return `
                <div class="history-item">
                    <div class="history-icon">${activity.icon}</div>
                    <div class="history-details">
                        <div class="history-name">${sanitizeHTML(activity.name)}</div>
                        <div class="history-meta">${entry.quantity} ${sanitizeHTML(activity.unit)} · ${formatDate(entry.date)}</div>
                    </div>
                    <div class="history-co2 ${co2Class}">${entry.co2 >= 0 ? '+' : ''}${CarbonData.formatCO2(entry.co2)}</div>
                </div>
            `;
        }).join('');
    }

    // ── Log Activity Section ────────────────────────────────────────

    function renderLogSection() {
        renderCategoryTabs();
        renderActivityGrid();
    }

    function renderCategoryTabs() {
        const container = document.getElementById('category-tabs');
        const tabs = [
            { id: 'all', name: 'All', icon: '📋' },
            ...Object.values(CarbonData.CATEGORIES).map(c => ({
                id: c.id, name: c.name, icon: c.icon
            }))
        ];

        container.innerHTML = tabs.map(tab => `
            <button class="category-tab ${tab.id === currentCategory ? 'active' : ''}" 
                    data-category="${tab.id}" role="tab" 
                    aria-selected="${tab.id === currentCategory}">
                <span class="tab-icon">${tab.icon}</span>
                ${sanitizeHTML(tab.name)}
            </button>
        `).join('');

        container.querySelectorAll('.category-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                currentCategory = tab.dataset.category;
                renderCategoryTabs();
                renderActivityGrid();
            });
        });
    }

    function renderActivityGrid() {
        const container = document.getElementById('activity-grid');
        let activities = Object.values(CarbonData.ACTIVITIES);
        
        if (currentCategory !== 'all') {
            activities = activities.filter(a => a.category === currentCategory);
        }

        container.innerHTML = activities.map(activity => {
            return `
                <div class="card activity-card" data-activity="${activity.id}" tabindex="0"
                     role="button" aria-label="Log ${sanitizeHTML(activity.name)}">
                    <div class="activity-icon">${activity.icon}</div>
                    <div class="activity-name">${sanitizeHTML(activity.name)}</div>
                    <div class="activity-factor">
                        ${activity.factor >= 0 
                            ? `<span>${activity.factor}</span> kg CO₂ / ${sanitizeHTML(activity.unit)}`
                            : `<span style="color:var(--color-success)">-${Math.abs(activity.factor)}</span> kg CO₂ / ${sanitizeHTML(activity.unit)}`
                        }
                    </div>
                </div>
            `;
        }).join('');

        container.querySelectorAll('.activity-card').forEach(card => {
            card.addEventListener('click', () => openLogModal(card.dataset.activity));
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openLogModal(card.dataset.activity);
                }
            });
        });
    }

    // ── Log Modal ───────────────────────────────────────────────────

    function setupLogModal() {
        const modal = document.getElementById('log-modal');
        const form = document.getElementById('log-form');
        const close = document.getElementById('modal-close');
        const cancel = document.getElementById('modal-cancel');
        const quantityInput = document.getElementById('log-quantity');

        close.addEventListener('click', closeLogModal);
        cancel.addEventListener('click', closeLogModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeLogModal();
        });

        // Escape key to close
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (document.getElementById('log-modal').classList.contains('active')) {
                    closeLogModal();
                }
                if (document.getElementById('goal-modal').classList.contains('active')) {
                    document.getElementById('goal-modal').classList.remove('active');
                }
                if (document.getElementById('confirm-modal').classList.contains('active')) {
                    document.getElementById('confirm-modal').classList.remove('active');
                    if (_confirmResolve) { _confirmResolve(false); _confirmResolve = null; }
                }
            }
        });

        quantityInput.addEventListener('input', updateCO2Preview);

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            submitLog();
        });

        // Set default date
        document.getElementById('log-date').value = new Date().toISOString().split('T')[0];
    }

    function openLogModal(activityId) {
        const activity = CarbonData.ACTIVITIES[activityId];
        if (!activity) return;

        document.getElementById('log-activity-id').value = activityId;
        document.getElementById('modal-activity-icon').textContent = activity.icon;
        document.getElementById('modal-activity-name').textContent = activity.name;
        document.getElementById('log-unit-hint').textContent = `Enter amount in ${activity.unit}`;
        document.getElementById('log-quantity').value = '';
        document.getElementById('log-note').value = '';
        document.getElementById('log-date').value = new Date().toISOString().split('T')[0];
        document.getElementById('log-co2-preview').textContent = '0 kg';

        // Clear validation errors
        document.getElementById('log-quantity').classList.remove('form-error');

        document.getElementById('log-modal').classList.add('active');
        document.getElementById('log-quantity').focus();
    }

    function closeLogModal() {
        document.getElementById('log-modal').classList.remove('active');
    }

    function updateCO2Preview() {
        const activityId = document.getElementById('log-activity-id').value;
        const quantity = parseFloat(document.getElementById('log-quantity').value) || 0;
        const co2 = CarbonData.calculateEmission(activityId, quantity);
        const el = document.getElementById('log-co2-preview');
        el.textContent = `${CarbonData.formatCO2(co2)}`;
        el.style.color = co2 < 0 ? 'var(--color-success)' : 'var(--color-primary-light)';
    }

    function submitLog() {
        const activityId = document.getElementById('log-activity-id').value;
        const quantityInput = document.getElementById('log-quantity');
        const quantity = parseFloat(quantityInput.value);
        const date = document.getElementById('log-date').value;
        const note = document.getElementById('log-note').value;

        // Form validation with visual feedback
        if (!activityId || isNaN(quantity) || quantity <= 0) {
            quantityInput.classList.add('form-error');
            showToast('Invalid quantity', 'Please enter a positive number', 'error');
            quantityInput.focus();
            return;
        }

        quantityInput.classList.remove('form-error');

        const entry = Storage.addEntry({ activityId, quantity, date, note });
        if (!entry) {
            showToast('Error logging activity', 'Please check your input', 'error');
            return;
        }
        const activity = CarbonData.ACTIVITIES[activityId];

        // Process achievements
        const entries = Storage.getEntries();
        const achievementResult = Achievements.processNewEntry(entries);

        closeLogModal();

        // Reset dashboard hash so it re-renders
        _lastDashboardHash = '';

        // Show success toast
        showToast(
            'Activity Logged!',
            `${activity.name}: ${CarbonData.formatCO2(entry.co2)} CO₂`,
            'success'
        );

        // Show achievement toasts
        achievementResult.newBadges.forEach(badge => {
            setTimeout(() => {
                showToast(
                    `Badge Unlocked: ${badge.name}!`,
                    `${badge.icon} ${badge.description} (+${badge.points} pts)`,
                    'achievement'
                );
            }, 500);
        });

        // Refresh UI
        renderSidebarLevel();
        renderSidebarStreak();

        if (currentSection === 'dashboard') renderDashboard();
        if (currentSection === 'log') renderLogSection();
    }

    // ── Insights Section ────────────────────────────────────────────

    function renderInsightsSection() {
        const entries = Storage.getEntries();

        // Weekly Summary
        const summary = Insights.generateWeeklySummary(entries);
        const summaryContainer = document.getElementById('weekly-summary');

        if (entries.length > 0) {
            summaryContainer.innerHTML = `
                <div class="card summary-card">
                    <div class="summary-big-number">${CarbonData.formatCO2(summary.total)}</div>
                    <div class="summary-label">This week's emissions</div>
                    ${summary.change !== null ? `
                        <span class="summary-change ${summary.improving ? 'improving' : 'declining'}">
                            ${summary.improving ? '↓' : '↑'} ${Math.abs(summary.change)}% vs last week
                        </span>
                    ` : ''}
                </div>
                <div class="card summary-card">
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:var(--space-4);">
                        <div>
                            <div style="font-size:var(--font-size-2xl); font-weight:700; color:var(--color-accent-light);">${summary.entryCount}</div>
                            <div style="font-size:var(--font-size-xs); color:var(--color-text-muted);">Activities logged</div>
                        </div>
                        <div>
                            <div style="font-size:var(--font-size-2xl); font-weight:700; color:var(--color-warning);">
                                ${summary.topActivity ? summary.topActivity.icon : '—'}
                            </div>
                            <div style="font-size:var(--font-size-xs); color:var(--color-text-muted);">
                                ${summary.topActivity ? 'Top: ' + sanitizeHTML(summary.topActivity.name) : 'No top activity'}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } else {
            summaryContainer.innerHTML = `
                <div class="card summary-card" style="grid-column: 1/-1;">
                    <div class="empty-state" style="padding:var(--space-6)">
                        <div class="empty-icon">📊</div>
                        <div class="empty-title">No data for this week</div>
                        <div class="empty-text">Log some activities to see your weekly summary.</div>
                    </div>
                </div>
            `;
        }

        // AI EcoCoach section
        renderAICoach(entries);

        // What-If Scenarios
        const scenarios = Insights.getWhatIfScenarios(entries);
        const whatifContainer = document.getElementById('whatif-list');
        
        if (scenarios.length > 0) {
            whatifContainer.innerHTML = scenarios.map(s => `
                <div class="card insight-card what-if">
                    <div class="insight-header">
                        <span class="insight-icon">${s.icon}</span>
                        <span class="insight-title">${sanitizeHTML(s.title)}<span class="insight-tag whatif">What If</span></span>
                    </div>
                    <div class="insight-message">
                        ${sanitizeHTML(s.description)} — you could save <strong>${CarbonData.formatCO2(s.result.yearlySavings)}</strong> CO₂ per year 
                        (${CarbonData.formatCO2(s.result.weeklySavings)}/week).
                    </div>
                </div>
            `).join('');
        } else {
            whatifContainer.innerHTML = `
                <div style="color:var(--color-text-dimmed); font-size:var(--font-size-sm); padding:var(--space-4);">
                    Log more activities to unlock "What If" scenarios.
                </div>
            `;
        }

        // Insights Grid
        const insights = Insights.generateInsights(entries);
        const insightsContainer = document.getElementById('insights-grid');

        insightsContainer.innerHTML = insights.map(insight => {
            const cardClass = insight.positive ? 'positive' : 
                              insight.type === 'what_if' ? 'what-if' :
                              insight.positive === false ? 'negative' : '';
            const tagClass = insight.type === 'swap' ? 'swap' :
                            insight.type === 'trend' ? 'trend' :
                            insight.type === 'what_if' ? 'whatif' : '';
            const tagLabel = insight.type === 'swap' ? 'Swap' :
                            insight.type === 'trend' ? 'Trend' :
                            insight.type === 'what_if' ? 'What If' :
                            insight.type === 'high_impact' ? 'High Impact' : '';
            return `
                <div class="card insight-card ${cardClass}">
                    <div class="insight-header">
                        <span class="insight-icon">${insight.icon}</span>
                        <span class="insight-title">
                            ${sanitizeHTML(insight.title)}
                            ${tagLabel ? `<span class="insight-tag ${tagClass}">${tagLabel}</span>` : ''}
                        </span>
                    </div>
                    <div class="insight-message">${sanitizeHTML(insight.message)}</div>
                </div>
            `;
        }).join('');
    }

    // ── AI EcoCoach ─────────────────────────────────────────────────

    function renderAICoach(entries) {
        const container = document.getElementById('ai-coach-section');
        if (!container) return;

        // Set up chat form handler (only once)
        const chatForm = document.getElementById('ai-chat-form');
        const chatInput = document.getElementById('ai-chat-input');
        const chatMessages = document.getElementById('ai-chat-messages');
        const adviceBtn = document.getElementById('ai-get-advice');

        if (chatForm && !chatForm.dataset.initialized) {
            chatForm.dataset.initialized = 'true';

            chatForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const question = chatInput.value.trim();
                if (!question) return;

                // Add user message
                appendChatMessage('user', question);
                chatInput.value = '';

                // Show loading
                const loadingId = appendChatMessage('ai', '🤔 Thinking...');

                try {
                    const response = await GeminiAI.askQuestion(question);
                    updateChatMessage(loadingId, 'ai', response);
                } catch (err) {
                    updateChatMessage(loadingId, 'ai-error', `⚠️ ${err.message}`);
                }
            });

            adviceBtn.addEventListener('click', async () => {
                adviceBtn.disabled = true;
                adviceBtn.textContent = '⏳ Generating...';

                const loadingId = appendChatMessage('ai', '🌿 Analyzing your carbon data...');

                try {
                    const advice = await GeminiAI.getPersonalizedAdvice();
                    updateChatMessage(loadingId, 'ai', advice);
                } catch (err) {
                    updateChatMessage(loadingId, 'ai-error', `⚠️ ${err.message}`);
                } finally {
                    adviceBtn.disabled = false;
                    adviceBtn.textContent = '✨ Get AI Advice';
                }
            });
        }
    }

    let _chatMessageCounter = 0;

    function appendChatMessage(type, text) {
        const container = document.getElementById('ai-chat-messages');
        if (!container) return null;

        const id = `chat-msg-${++_chatMessageCounter}`;
        const div = document.createElement('div');
        div.id = id;
        div.className = `ai-chat-message ${type}`;
        div.setAttribute('role', 'status');
        
        if (type === 'user') {
            div.innerHTML = `<div class="chat-bubble user-bubble">${sanitizeHTML(text)}</div>`;
        } else {
            div.innerHTML = `<div class="chat-bubble ai-bubble">${_formatAIResponse(text)}</div>`;
        }

        container.appendChild(div);
        container.scrollTop = container.scrollHeight;
        return id;
    }

    function updateChatMessage(id, type, text) {
        const el = document.getElementById(id);
        if (!el) return;
        el.className = `ai-chat-message ${type === 'ai-error' ? 'ai' : type}`;
        if (type === 'ai' || type === 'ai-error') {
            el.innerHTML = `<div class="chat-bubble ai-bubble ${type === 'ai-error' ? 'error' : ''}">${_formatAIResponse(text)}</div>`;
        }
    }

    /**
     * Format AI response text: convert markdown-like formatting to HTML safely.
     */
    function _formatAIResponse(text) {
        // First sanitize
        let safe = sanitizeHTML(text);
        // Then apply simple formatting
        safe = safe.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        safe = safe.replace(/\n/g, '<br>');
        return safe;
    }

    // ── Goals Section ───────────────────────────────────────────────

    function renderGoalsSection() {
        const goals = Storage.getGoals();
        const entries = Storage.getEntries();
        const container = document.getElementById('goals-grid');

        let html = '';

        goals.forEach(goal => {
            const progress = calculateGoalProgress(goal, entries);
            const pctUsed = goal.targetKg > 0 ? Math.round((progress.current / goal.targetKg) * 100) : 0;
            const fillClass = pctUsed > 100 ? 'over' : '';

            html += `
                <div class="card goal-card">
                    <div class="goal-card-header">
                        <span class="goal-title">${sanitizeHTML(goal.title)}</span>
                        <span class="goal-period">${sanitizeHTML(goal.period)}</span>
                    </div>
                    <div style="font-size:var(--font-size-xs); color:var(--color-text-dimmed); margin-bottom:var(--space-2);">
                        Category: ${goal.category === 'all' ? 'All' : sanitizeHTML(CarbonData.CATEGORIES[goal.category]?.name || goal.category)}
                    </div>
                    <div class="goal-progress">
                        <div class="goal-progress-bar">
                            <div class="goal-progress-fill ${fillClass}" style="width:${Math.min(pctUsed, 100)}%"></div>
                        </div>
                        <div class="goal-stats">
                            <span>${CarbonData.formatCO2(progress.current)} / ${CarbonData.formatCO2(goal.targetKg)}</span>
                            <span>${pctUsed}% ${pctUsed <= 100 ? 'used' : '— over target!'}</span>
                        </div>
                    </div>
                    <div class="goal-actions">
                        <button class="btn btn-danger btn-sm" data-delete-goal="${goal.id}">Remove</button>
                    </div>
                </div>
            `;
        });

        // Add goal button
        html += `
            <div class="add-goal-form" id="add-goal-btn" role="button" tabindex="0" aria-label="Add new goal">
                <div class="add-icon">🎯</div>
                <p>Set a New Goal</p>
            </div>
        `;

        container.innerHTML = html;

        // Event delegation for delete buttons
        container.querySelectorAll('[data-delete-goal]').forEach(btn => {
            btn.addEventListener('click', () => deleteGoal(btn.dataset.deleteGoal));
        });

        // Add goal click handler
        document.getElementById('add-goal-btn').addEventListener('click', openGoalModal);
        document.getElementById('add-goal-btn').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') openGoalModal();
        });
    }

    function calculateGoalProgress(goal, entries) {
        const now = new Date();
        let startDate;

        switch (goal.period) {
            case 'weekly':
                startDate = new Date(now);
                startDate.setDate(now.getDate() - now.getDay());
                break;
            case 'monthly':
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                break;
            case 'yearly':
                startDate = new Date(now.getFullYear(), 0, 1);
                break;
            default:
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        }

        const startStr = startDate.toISOString().split('T')[0];
        const endStr = now.toISOString().split('T')[0];

        let filtered = entries.filter(e => e.date >= startStr && e.date <= endStr);
        
        if (goal.category !== 'all') {
            filtered = filtered.filter(e => {
                const activity = CarbonData.ACTIVITIES[e.activityId];
                return activity && activity.category === goal.category;
            });
        }

        const current = CarbonData.calculateTotal(filtered);
        return { current: Math.round(current * 100) / 100 };
    }

    async function deleteGoal(goalId) {
        const confirmed = await showConfirm('Delete Goal', 'Are you sure you want to remove this goal?');
        if (confirmed) {
            Storage.deleteGoal(goalId);
            renderGoalsSection();
            showToast('Goal removed', '', 'info');
        }
    }

    // ── Goal Modal ──────────────────────────────────────────────────

    function setupGoalModal() {
        const modal = document.getElementById('goal-modal');
        const form = document.getElementById('goal-form');
        const close = document.getElementById('goal-modal-close');

        close.addEventListener('click', () => modal.classList.remove('active'));
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('active');
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const title = document.getElementById('goal-title').value;
            const targetKg = parseFloat(document.getElementById('goal-target').value);
            const period = document.getElementById('goal-period').value;
            const category = document.getElementById('goal-category').value;

            if (!title || isNaN(targetKg) || targetKg <= 0) {
                showToast('Invalid goal', 'Please enter a title and valid target', 'error');
                return;
            }

            Storage.addGoal({ title, targetKg, period, category });
            modal.classList.remove('active');
            form.reset();
            renderGoalsSection();
            showToast('Goal Created!', `${sanitizeHTML(title)}: ${CarbonData.formatCO2(targetKg)} ${period}`, 'success');
        });
    }

    function openGoalModal() {
        document.getElementById('goal-form').reset();
        document.getElementById('goal-modal').classList.add('active');
        document.getElementById('goal-title').focus();
    }

    // ── Achievements Section ────────────────────────────────────────

    function renderAchievementsSection() {
        const entries = Storage.getEntries();
        const status = Achievements.getStatus(entries);
        const headerContainer = document.getElementById('achievements-header');
        const badgeContainer = document.getElementById('badge-list');

        // Header
        headerContainer.innerHTML = `
            <div class="level-display">
                <span class="level-icon">${status.level.icon}</span>
                <div class="level-name">${sanitizeHTML(status.level.name)}</div>
                <div class="level-rank">Level ${status.level.level}</div>
            </div>
            <div class="achievements-stats">
                <div class="achievement-stat">
                    <div class="stat-number">${status.points}</div>
                    <div class="stat-label">Total Points</div>
                </div>
                <div class="achievement-stat">
                    <div class="stat-number">${status.unlockedCount}/${status.totalBadges}</div>
                    <div class="stat-label">Badges Earned</div>
                </div>
                <div class="achievement-stat">
                    <div class="stat-number">🔥 ${status.streak}</div>
                    <div class="stat-label">Day Streak</div>
                </div>
            </div>
        `;

        // Progress to next level
        if (status.level.next) {
            headerContainer.innerHTML += `
                <div style="grid-column:1/-1; margin-top:var(--space-4);">
                    <div class="card" style="padding:var(--space-4);">
                        <div style="display:flex; justify-content:space-between; font-size:var(--font-size-sm); margin-bottom:var(--space-2);">
                            <span>${status.level.icon} ${sanitizeHTML(status.level.name)}</span>
                            <span>${status.level.next.icon} ${sanitizeHTML(status.level.next.name)}</span>
                        </div>
                        <div class="goal-progress-bar">
                            <div class="goal-progress-fill" style="width:${status.level.progress}%"></div>
                        </div>
                        <div style="font-size:var(--font-size-xs); color:var(--color-text-dimmed); margin-top:var(--space-1); text-align:center;">
                            ${status.level.pointsToNext} points to next level
                        </div>
                    </div>
                </div>
            `;
        }

        // Badges by category
        const categories = {};
        status.badges.forEach(badge => {
            if (!categories[badge.category]) categories[badge.category] = [];
            categories[badge.category].push(badge);
        });

        badgeContainer.innerHTML = Object.entries(categories).map(([cat, badges]) => `
            <div class="badge-category">
                <div class="badge-category-title">${sanitizeHTML(cat)} Badges</div>
                <div class="badge-grid">
                    ${badges.map(badge => `
                        <div class="card badge-card ${badge.unlocked ? 'unlocked' : 'locked'}">
                            <span class="badge-icon">${badge.icon}</span>
                            <div class="badge-name">${sanitizeHTML(badge.name)}</div>
                            <div class="badge-desc">${sanitizeHTML(badge.description)}</div>
                            <div class="badge-points">${badge.unlocked ? '✅' : '🔒'} ${badge.points} pts</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `).join('');
    }

    // ── History Section ─────────────────────────────────────────────

    function setupHistoryFilters() {
        // Populate category filter
        const catSelect = document.getElementById('history-filter-category');
        Object.values(CarbonData.CATEGORIES).forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.id;
            opt.textContent = `${cat.icon} ${cat.name}`;
            catSelect.appendChild(opt);
        });

        document.getElementById('history-filter-apply').addEventListener('click', renderHistorySection);
        document.getElementById('history-filter-clear').addEventListener('click', () => {
            document.getElementById('history-filter-category').value = 'all';
            document.getElementById('history-filter-start').value = '';
            document.getElementById('history-filter-end').value = '';
            renderHistorySection();
        });
    }

    function renderHistorySection() {
        let entries = Storage.getEntries();

        // Apply filters
        const catFilter = document.getElementById('history-filter-category').value;
        const startFilter = document.getElementById('history-filter-start').value;
        const endFilter = document.getElementById('history-filter-end').value;

        if (catFilter !== 'all') {
            entries = entries.filter(e => {
                const activity = CarbonData.ACTIVITIES[e.activityId];
                return activity && activity.category === catFilter;
            });
        }
        if (startFilter) entries = entries.filter(e => e.date >= startFilter);
        if (endFilter) entries = entries.filter(e => e.date <= endFilter);

        // Sort by date descending
        entries.sort((a, b) => b.timestamp - a.timestamp);

        // Stats
        const total = CarbonData.calculateTotal(entries);
        document.getElementById('history-stats').textContent = 
            `${entries.length} entries · ${CarbonData.formatCO2(total)} CO₂ total`;

        const container = document.getElementById('history-list');

        if (entries.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📋</div>
                    <div class="empty-title">No entries found</div>
                    <div class="empty-text">Try adjusting your filters or log some activities.</div>
                </div>
            `;
            return;
        }

        container.innerHTML = entries.map(entry => {
            const activity = CarbonData.ACTIVITIES[entry.activityId];
            if (!activity) return '';
            const co2Class = entry.co2 < 0 ? 'positive' : 'negative';
            return `
                <div class="history-item">
                    <div class="history-icon">${activity.icon}</div>
                    <div class="history-details">
                        <div class="history-name">${sanitizeHTML(activity.name)}${entry.note ? ` — ${sanitizeHTML(entry.note)}` : ''}</div>
                        <div class="history-meta">${entry.quantity} ${sanitizeHTML(activity.unit)} · ${formatDate(entry.date)}</div>
                    </div>
                    <div class="history-co2 ${co2Class}">${entry.co2 >= 0 ? '+' : ''}${CarbonData.formatCO2(entry.co2)}</div>
                    <button class="history-delete" data-delete-entry="${entry.id}" 
                            aria-label="Delete entry" title="Delete">✕</button>
                </div>
            `;
        }).join('');

        // Event delegation for delete buttons
        container.querySelectorAll('[data-delete-entry]').forEach(btn => {
            btn.addEventListener('click', () => deleteEntry(btn.dataset.deleteEntry));
        });
    }

    async function deleteEntry(entryId) {
        Storage.deleteEntry(entryId);
        _lastDashboardHash = '';
        if (currentSection === 'history') renderHistorySection();
        if (currentSection === 'dashboard') renderDashboard();
        showToast('Entry deleted', '', 'info');
    }

    // ── Settings ────────────────────────────────────────────────────

    function setupSettings() {
        const profile = Storage.getProfile();

        // Load saved values
        document.getElementById('setting-name').value = profile.name || '';
        document.getElementById('setting-country').value = profile.country || 'global';

        // Save on change
        document.getElementById('setting-name').addEventListener('change', (e) => {
            Storage.updateProfile({ name: e.target.value });
            showToast('Name updated', '', 'success');
        });

        document.getElementById('setting-country').addEventListener('change', (e) => {
            Storage.updateProfile({ country: e.target.value });
            showToast('Region updated', '', 'success');
            _lastDashboardHash = '';
            if (currentSection === 'dashboard') renderDashboard();
        });

        // Export
        document.getElementById('btn-export').addEventListener('click', () => {
            const data = Storage.exportData();
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ecotrack-export-${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('Data exported!', 'File downloaded successfully', 'success');
        });

        // Import
        document.getElementById('btn-import').addEventListener('click', () => {
            document.getElementById('import-file').click();
        });

        document.getElementById('import-file').addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (event) => {
                const result = Storage.importData(event.target.result);
                if (result.success) {
                    const msg = result.skipped > 0 
                        ? `Imported ${result.imported} entries (${result.skipped} invalid entries skipped)`
                        : `All ${result.imported} entries restored`;
                    showToast('Data imported!', msg, 'success');
                    _lastDashboardHash = '';
                    renderSidebarLevel();
                    renderSidebarStreak();
                    if (currentSection === 'dashboard') renderDashboard();
                } else {
                    showToast('Import failed', result.error, 'error');
                }
            };
            reader.readAsText(file);
            // Reset input so same file can be imported again
            e.target.value = '';
        });

        // Clear data
        document.getElementById('btn-clear-data').addEventListener('click', async () => {
            const confirmed = await showConfirm(
                'Clear All Data',
                'This will permanently delete ALL your tracked data, goals, and achievements. This cannot be undone.'
            );
            if (confirmed) {
                Storage.clearAllData();
                _lastDashboardHash = '';
                showToast('All data cleared', '', 'info');
                renderSidebarLevel();
                renderSidebarStreak();
                if (currentSection === 'dashboard') renderDashboard();
            }
        });

        // Sample data
        document.getElementById('btn-sample-data').addEventListener('click', loadSampleData);
    }

    // ── Sample Data Generator ───────────────────────────────────────

    function loadSampleData() {
        const activities = [
            'car_petrol', 'bus', 'train', 'bicycle',
            'meal_beef', 'meal_chicken', 'meal_vegetarian', 'meal_vegan', 'coffee',
            'electricity', 'hot_shower', 'washing_machine', 'streaming',
            'clothing_new', 'clothing_secondhand', 'online_order',
            'general_waste', 'recycling', 'composting'
        ];

        const quantities = {
            car_petrol: [10, 20, 30, 45],
            bus: [5, 10, 15],
            train: [20, 50, 100],
            bicycle: [3, 5, 10],
            meal_beef: [1, 2],
            meal_chicken: [1, 2],
            meal_vegetarian: [1, 2, 3],
            meal_vegan: [1, 2],
            coffee: [1, 2, 3],
            electricity: [5, 10, 15, 20],
            hot_shower: [5, 8, 10, 15],
            washing_machine: [1, 2],
            streaming: [1, 2, 3, 4],
            clothing_new: [1],
            clothing_secondhand: [1, 2],
            online_order: [1, 2],
            general_waste: [1, 2, 3],
            recycling: [1, 2, 3],
            composting: [0.5, 1, 2]
        };

        // Generate 30 days of data
        for (let i = 29; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];

            // 2-5 activities per day
            const numActivities = 2 + Math.floor(Math.random() * 4);
            for (let j = 0; j < numActivities; j++) {
                const actId = activities[Math.floor(Math.random() * activities.length)];
                const qtyOptions = quantities[actId] || [1];
                const qty = qtyOptions[Math.floor(Math.random() * qtyOptions.length)];
                
                Storage.addEntry({ activityId: actId, quantity: qty, date: dateStr });
            }
        }

        // Process achievements
        const entries = Storage.getEntries();
        Achievements.processNewEntry(entries);

        _lastDashboardHash = '';
        renderSidebarLevel();
        renderSidebarStreak();
        navigate(currentSection);
        showToast('Sample data loaded!', '30 days of demo data added', 'success');
    }

    // ── Sidebar Updates ─────────────────────────────────────────────

    function renderSidebarLevel() {
        const entries = Storage.getEntries();
        const status = Achievements.getStatus(entries);

        document.getElementById('sidebar-level-icon').textContent = status.level.icon;
        document.getElementById('sidebar-level-name').textContent = status.level.name;
        document.getElementById('sidebar-level-num').textContent = `Lv. ${status.level.level}`;
        document.getElementById('sidebar-level-bar').style.width = `${status.level.progress}%`;
        
        if (status.level.next) {
            document.getElementById('sidebar-level-text').textContent = 
                `${status.points} / ${status.level.next.pointsRequired} points`;
        } else {
            document.getElementById('sidebar-level-text').textContent = `${status.points} points — Max Level!`;
        }
    }

    function renderSidebarStreak() {
        const achievements = Storage.getAchievements();
        document.getElementById('sidebar-streak').textContent = achievements.streakDays;
    }

    // ── Fact Banner ─────────────────────────────────────────────────

    function displayRandomFact() {
        const fact = CarbonData.getRandomFact();
        document.getElementById('fact-icon').textContent = fact.icon;
        document.getElementById('fact-text').textContent = fact.text;
    }

    // ── Toast Notifications ─────────────────────────────────────────

    function showToast(title, message, type = 'info') {
        const container = document.getElementById('toast-container');
        const icons = { success: '✅', achievement: '🏆', info: 'ℹ️', error: '❌' };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.setAttribute('role', 'status');
        toast.innerHTML = `
            <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
            <div class="toast-content">
                <div class="toast-title">${sanitizeHTML(title)}</div>
                ${message ? `<div class="toast-message">${sanitizeHTML(message)}</div>` : ''}
            </div>
        `;

        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('hiding');
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    // ── Utility ─────────────────────────────────────────────────────

    function formatDate(dateStr) {
        const d = new Date(dateStr);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const target = new Date(dateStr);
        target.setHours(0, 0, 0, 0);

        if (target.getTime() === today.getTime()) return 'Today';
        if (target.getTime() === yesterday.getTime()) return 'Yesterday';

        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    // ── Resize Handler ──────────────────────────────────────────────

    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            _lastDashboardHash = '';
            if (currentSection === 'dashboard') renderDashboard();
        }, 250);
    });

    // ── Initialize on DOM Ready ─────────────────────────────────────
    document.addEventListener('DOMContentLoaded', init);

    // ── Public API ──────────────────────────────────────────────────
    return {
        navigate,
        deleteEntry,
        deleteGoal
    };
})();
