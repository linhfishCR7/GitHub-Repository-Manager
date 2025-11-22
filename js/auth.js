/**
 * Authentication Module
 * Handles GitHub Personal Access Token management
 */

const Auth = (function() {
    'use strict';

    const STORAGE_KEY = 'github_token';
    const STORAGE_TYPE_KEY = 'github_token_storage_type';

    /**
     * Save token to storage
     * @param {string} token - GitHub Personal Access Token
     * @param {boolean} remember - Whether to use localStorage (true) or sessionStorage (false)
     */
    function saveToken(token, remember = false) {
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem(STORAGE_KEY, token);
        
        // Store the storage type preference
        localStorage.setItem(STORAGE_TYPE_KEY, remember ? 'local' : 'session');
    }

    /**
     * Get token from storage
     * @returns {string|null} - The stored token or null
     */
    function getToken() {
        // Try sessionStorage first, then localStorage
        return sessionStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
    }

    /**
     * Remove token from all storage
     */
    function clearToken() {
        sessionStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(STORAGE_TYPE_KEY);
    }

    /**
     * Check if user is authenticated
     * @returns {boolean}
     */
    function isAuthenticated() {
        return !!getToken();
    }

    /**
     * Get storage type preference
     * @returns {string} - 'local' or 'session'
     */
    function getStorageType() {
        return localStorage.getItem(STORAGE_TYPE_KEY) || 'session';
    }

    /**
     * Validate token format (basic validation)
     * @param {string} token
     * @returns {boolean}
     */
    function validateTokenFormat(token) {
        if (!token || typeof token !== 'string') {
            return false;
        }

        // GitHub PAT formats:
        // Classic: ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx (40 chars after prefix)
        // Fine-grained: github_pat_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
        const classicPattern = /^ghp_[a-zA-Z0-9]{36,}$/;
        const fineGrainedPattern = /^github_pat_[a-zA-Z0-9_]{82}$/;

        return classicPattern.test(token) || fineGrainedPattern.test(token);
    }

    /**
     * Sanitize token for logging (show only first and last 4 characters)
     * @param {string} token
     * @returns {string}
     */
    function sanitizeToken(token) {
        if (!token || token.length < 12) {
            return '***';
        }
        return `${token.substring(0, 4)}...${token.substring(token.length - 4)}`;
    }

    // Public API
    return {
        saveToken,
        getToken,
        clearToken,
        isAuthenticated,
        getStorageType,
        validateTokenFormat,
        sanitizeToken
    };
})();

