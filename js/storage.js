/**
 * EcoTrack — LocalStorage Manager
 * 
 * Provides a clean abstraction over localStorage with CRUD operations,
 * data validation, export/import with schema checks, in-memory caching,
 * and migration support.
 */

const Storage = (() => {
    'use strict';

    const KEYS = {
        entries: 'ecotrack_entries',
        goals: 'ecotrack_goals',
        achievements: 'ecotrack_achievements',
        profile: 'ecotrack_profile',
        settings: 'ecotrack_settings',
        version: 'ecotrack_version'
    };

    const CURRENT_VERSION = 1;

    // ── In-Memory Cache ─────────────────────────────────────────────
    // Avoids repeated JSON.parse on every getEntries() call.
    let _entriesCache = null;
    let _entriesCacheDirty = true;

    // ── Utility ─────────────────────────────────────────────────────

    function _get(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error(`Storage read error for ${key}:`, e);
            return null;
        }
    }

    function _set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error(`Storage write error for ${key}:`, e);
            return false;
        }
    }

    /**
     * Generate a cryptographically stronger unique ID.
     * Falls back to Math.random if crypto API is unavailable.
     * @returns {string}
     */
    function generateId() {
        try {
            const arr = new Uint8Array(12);
            crypto.getRandomValues(arr);
            return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
        } catch (_e) {
            return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
        }
    }

    // ── Initialization ──────────────────────────────────────────────

    function init() {
        const version = _get(KEYS.version);
        if (!version) {
            // First run — initialize all stores
            _set(KEYS.entries, []);
            _set(KEYS.goals, []);
            _set(KEYS.achievements, { unlocked: [], points: 0, level: 1, streakDays: 0, lastLogDate: null });
            _set(KEYS.profile, { name: '', country: 'global', joinDate: new Date().toISOString().split('T')[0] });
            _set(KEYS.settings, { theme: 'dark', units: 'metric', comparison: 'global' });
            _set(KEYS.version, CURRENT_VERSION);
        }
        // Prime the cache
        _entriesCacheDirty = true;
    }

    // ── Entries (Activity Logs) ─────────────────────────────────────

    function getEntries() {
        if (_entriesCacheDirty || _entriesCache === null) {
            _entriesCache = _get(KEYS.entries) || [];
            _entriesCacheDirty = false;
        }
        return _entriesCache;
    }

    function _invalidateEntriesCache() {
        _entriesCacheDirty = true;
        _entriesCache = null;
    }

    function addEntry(entry) {
        const entries = getEntries();
        const quantity = parseFloat(entry.quantity);
        if (isNaN(quantity) || quantity < 0) {
            console.warn('Invalid entry quantity:', entry.quantity);
            return null;
        }
        const newEntry = {
            id: generateId(),
            activityId: String(entry.activityId || ''),
            quantity: quantity,
            date: entry.date || new Date().toISOString().split('T')[0],
            note: String(entry.note || '').substring(0, 200),
            co2: CarbonData.calculateEmission(entry.activityId, quantity),
            timestamp: Date.now()
        };
        entries.push(newEntry);
        _set(KEYS.entries, entries);
        _invalidateEntriesCache();
        return newEntry;
    }

    function deleteEntry(entryId) {
        const entries = getEntries().filter(e => e.id !== entryId);
        _set(KEYS.entries, entries);
        _invalidateEntriesCache();
    }

    function getEntriesByDateRange(startDate, endDate) {
        return getEntries().filter(e => e.date >= startDate && e.date <= endDate);
    }

    function getEntriesToday() {
        const today = new Date().toISOString().split('T')[0];
        return getEntries().filter(e => e.date === today);
    }

    function getEntriesThisWeek() {
        const today = new Date();
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        const startStr = weekStart.toISOString().split('T')[0];
        const endStr = today.toISOString().split('T')[0];
        return getEntries().filter(e => e.date >= startStr && e.date <= endStr);
    }

    function getEntriesThisMonth() {
        const today = new Date();
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        const startStr = monthStart.toISOString().split('T')[0];
        const endStr = today.toISOString().split('T')[0];
        return getEntries().filter(e => e.date >= startStr && e.date <= endStr);
    }

    // ── Goals ───────────────────────────────────────────────────────

    function getGoals() {
        return _get(KEYS.goals) || [];
    }

    function addGoal(goal) {
        const goals = getGoals();
        const targetKg = parseFloat(goal.targetKg);
        if (isNaN(targetKg) || targetKg <= 0) {
            console.warn('Invalid goal target:', goal.targetKg);
            return null;
        }
        const newGoal = {
            id: generateId(),
            title: String(goal.title || '').substring(0, 60),
            targetKg: targetKg,
            period: ['weekly', 'monthly', 'yearly'].includes(goal.period) ? goal.period : 'monthly',
            category: goal.category || 'all',
            createdDate: new Date().toISOString().split('T')[0],
            active: true
        };
        goals.push(newGoal);
        _set(KEYS.goals, goals);
        return newGoal;
    }

    function updateGoal(goalId, updates) {
        const goals = getGoals().map(g => {
            if (g.id === goalId) return { ...g, ...updates };
            return g;
        });
        _set(KEYS.goals, goals);
    }

    function deleteGoal(goalId) {
        const goals = getGoals().filter(g => g.id !== goalId);
        _set(KEYS.goals, goals);
    }

    // ── Achievements ────────────────────────────────────────────────

    function getAchievements() {
        return _get(KEYS.achievements) || { unlocked: [], points: 0, level: 1, streakDays: 0, lastLogDate: null };
    }

    function updateAchievements(updates) {
        const current = getAchievements();
        _set(KEYS.achievements, { ...current, ...updates });
    }

    function unlockAchievement(achievementId) {
        const data = getAchievements();
        if (!data.unlocked.includes(achievementId)) {
            data.unlocked.push(achievementId);
            _set(KEYS.achievements, data);
            return true;
        }
        return false;
    }

    // ── Profile ─────────────────────────────────────────────────────

    function getProfile() {
        return _get(KEYS.profile) || { name: '', country: 'global', joinDate: new Date().toISOString().split('T')[0] };
    }

    function updateProfile(updates) {
        const current = getProfile();
        // Sanitize profile fields
        if (updates.name !== undefined) updates.name = String(updates.name).substring(0, 50);
        if (updates.country !== undefined) updates.country = String(updates.country);
        _set(KEYS.profile, { ...current, ...updates });
    }

    // ── Settings ────────────────────────────────────────────────────

    function getSettings() {
        return _get(KEYS.settings) || { theme: 'dark', units: 'metric', comparison: 'global' };
    }

    function updateSettings(updates) {
        const current = getSettings();
        _set(KEYS.settings, { ...current, ...updates });
    }

    // ── Export / Import ─────────────────────────────────────────────

    function exportData() {
        return JSON.stringify({
            version: CURRENT_VERSION,
            exportDate: new Date().toISOString(),
            entries: getEntries(),
            goals: getGoals(),
            achievements: getAchievements(),
            profile: getProfile(),
            settings: getSettings()
        }, null, 2);
    }

    /**
     * Validate and sanitize imported entries
     * @param {Array} entries
     * @returns {Array} valid entries only
     */
    function _validateEntries(entries) {
        if (!Array.isArray(entries)) return [];
        return entries.filter(e => {
            if (!e || typeof e !== 'object') return false;
            if (typeof e.activityId !== 'string' || !e.activityId) return false;
            if (typeof e.quantity !== 'number' || isNaN(e.quantity) || e.quantity < 0) return false;
            if (typeof e.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) return false;
            // Ensure note is a string
            e.note = typeof e.note === 'string' ? e.note.substring(0, 200) : '';
            // Recalculate CO2 to prevent tampering
            e.co2 = CarbonData.calculateEmission(e.activityId, e.quantity);
            return true;
        });
    }

    /**
     * Validate imported goals
     * @param {Array} goals
     * @returns {Array} valid goals only
     */
    function _validateGoals(goals) {
        if (!Array.isArray(goals)) return [];
        return goals.filter(g => {
            if (!g || typeof g !== 'object') return false;
            if (typeof g.title !== 'string' || !g.title) return false;
            if (typeof g.targetKg !== 'number' || isNaN(g.targetKg) || g.targetKg <= 0) return false;
            if (!['weekly', 'monthly', 'yearly'].includes(g.period)) g.period = 'monthly';
            return true;
        });
    }

    function importData(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            if (!data || typeof data !== 'object') {
                throw new Error('Invalid data format: not an object');
            }
            if (!data.version) {
                throw new Error('Invalid data format: missing version');
            }
            if (!Array.isArray(data.entries)) {
                throw new Error('Invalid data format: entries must be an array');
            }

            // Validate and sanitize each data type
            const validEntries = _validateEntries(data.entries);
            const validGoals = _validateGoals(data.goals || []);

            _set(KEYS.entries, validEntries);
            _set(KEYS.goals, validGoals);
            _set(KEYS.achievements, data.achievements && typeof data.achievements === 'object' 
                ? data.achievements : { unlocked: [], points: 0, level: 1, streakDays: 0, lastLogDate: null });
            _set(KEYS.profile, data.profile && typeof data.profile === 'object' 
                ? data.profile : {});
            _set(KEYS.settings, data.settings && typeof data.settings === 'object' 
                ? data.settings : {});
            _set(KEYS.version, CURRENT_VERSION);
            _invalidateEntriesCache();

            return { 
                success: true, 
                imported: validEntries.length,
                skipped: (data.entries || []).length - validEntries.length
            };
        } catch (e) {
            return { success: false, error: e.message };
        }
    }

    function clearAllData() {
        Object.values(KEYS).forEach(key => localStorage.removeItem(key));
        _invalidateEntriesCache();
        init();
    }

    // ── Stats Helper ────────────────────────────────────────────────

    function getStats() {
        const entries = getEntries();
        const today = new Date().toISOString().split('T')[0];

        const todayEntries = entries.filter(e => e.date === today);
        const todayTotal = CarbonData.calculateTotal(todayEntries);

        const thisWeek = getEntriesThisWeek();
        const weekTotal = CarbonData.calculateTotal(thisWeek);

        const thisMonth = getEntriesThisMonth();
        const monthTotal = CarbonData.calculateTotal(thisMonth);

        const categoryBreakdown = CarbonData.calculateByCategory(entries);
        const yearlyEstimate = CarbonData.estimateYearly(entries);

        const uniqueDays = new Set(entries.map(e => e.date)).size;

        return {
            todayTotal: Math.round(todayTotal * 100) / 100,
            weekTotal: Math.round(weekTotal * 100) / 100,
            monthTotal: Math.round(monthTotal * 100) / 100,
            allTimeTotal: Math.round(CarbonData.calculateTotal(entries) * 100) / 100,
            yearlyEstimate,
            categoryBreakdown,
            totalEntries: entries.length,
            uniqueDays
        };
    }

    // ── Public API ──────────────────────────────────────────────────
    return {
        init,
        getEntries,
        addEntry,
        deleteEntry,
        getEntriesByDateRange,
        getEntriesToday,
        getEntriesThisWeek,
        getEntriesThisMonth,
        getGoals,
        addGoal,
        updateGoal,
        deleteGoal,
        getAchievements,
        updateAchievements,
        unlockAchievement,
        getProfile,
        updateProfile,
        getSettings,
        updateSettings,
        exportData,
        importData,
        clearAllData,
        getStats,
        generateId
    };
})();
