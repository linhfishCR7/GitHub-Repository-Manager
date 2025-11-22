/**
 * Settings Module
 * Handles user preferences for display mode and pagination
 */

const Settings = (function() {
    'use strict';

    const STORAGE_KEY = 'github_repo_manager_settings';

    // Default settings
    const DEFAULT_SETTINGS = {
        displayMode: 'list',        // 'list', 'grid', 'compact'
        paginationEnabled: false,
        itemsPerPage: 50
    };

    /**
     * Get current settings
     * @returns {object} - Current settings
     */
    function getSettings() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                const settings = JSON.parse(stored);
                // Merge with defaults to ensure all properties exist
                return { ...DEFAULT_SETTINGS, ...settings };
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
        return { ...DEFAULT_SETTINGS };
    }

    /**
     * Save settings
     * @param {object} settings - Settings to save
     */
    function saveSettings(settings) {
        try {
            const merged = { ...DEFAULT_SETTINGS, ...settings };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            return true;
        } catch (error) {
            console.error('Error saving settings:', error);
            return false;
        }
    }

    /**
     * Update a specific setting
     * @param {string} key - Setting key
     * @param {*} value - Setting value
     */
    function updateSetting(key, value) {
        const settings = getSettings();
        settings[key] = value;
        return saveSettings(settings);
    }

    /**
     * Reset settings to defaults
     */
    function resetSettings() {
        return saveSettings(DEFAULT_SETTINGS);
    }

    /**
     * Get display mode
     * @returns {string}
     */
    function getDisplayMode() {
        return getSettings().displayMode;
    }

    /**
     * Set display mode
     * @param {string} mode - 'list', 'grid', or 'compact'
     */
    function setDisplayMode(mode) {
        if (['list', 'grid', 'compact'].includes(mode)) {
            return updateSetting('displayMode', mode);
        }
        return false;
    }

    /**
     * Check if pagination is enabled
     * @returns {boolean}
     */
    function isPaginationEnabled() {
        return getSettings().paginationEnabled;
    }

    /**
     * Set pagination enabled state
     * @param {boolean} enabled
     */
    function setPaginationEnabled(enabled) {
        return updateSetting('paginationEnabled', !!enabled);
    }

    /**
     * Get items per page
     * @returns {number}
     */
    function getItemsPerPage() {
        return getSettings().itemsPerPage;
    }

    /**
     * Set items per page
     * @param {number} count
     */
    function setItemsPerPage(count) {
        const validCounts = [10, 25, 50, 100];
        if (validCounts.includes(parseInt(count))) {
            return updateSetting('itemsPerPage', parseInt(count));
        }
        return false;
    }

    /**
     * Get default settings
     * @returns {object}
     */
    function getDefaults() {
        return { ...DEFAULT_SETTINGS };
    }

    // Public API
    return {
        getSettings,
        saveSettings,
        updateSetting,
        resetSettings,
        getDisplayMode,
        setDisplayMode,
        isPaginationEnabled,
        setPaginationEnabled,
        getItemsPerPage,
        setItemsPerPage,
        getDefaults
    };
})();

