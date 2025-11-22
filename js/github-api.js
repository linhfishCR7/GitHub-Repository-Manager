/**
 * GitHub API Service Module
 * Handles all interactions with the GitHub REST API
 */

const GitHubAPI = (function() {
    'use strict';

    const API_BASE_URL = 'https://api.github.com';
    let rateLimitInfo = {
        limit: 5000,
        remaining: 5000,
        reset: null
    };

    /**
     * Make an authenticated request to GitHub API
     * @param {string} endpoint - API endpoint
     * @param {object} options - Fetch options
     * @returns {Promise<object>}
     */
    async function makeRequest(endpoint, options = {}) {
        const token = Auth.getToken();
        if (!token) {
            throw new Error('No authentication token found');
        }

        const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
        
        const defaultOptions = {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/vnd.github.v3+json',
                'Content-Type': 'application/json'
            }
        };

        const mergedOptions = {
            ...defaultOptions,
            ...options,
            headers: {
                ...defaultOptions.headers,
                ...(options.headers || {})
            }
        };

        try {
            const response = await fetch(url, mergedOptions);
            
            // Update rate limit info
            updateRateLimitInfo(response.headers);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
            }

            // Handle 204 No Content responses
            if (response.status === 204) {
                return { success: true };
            }

            return await response.json();
        } catch (error) {
            console.error('API Request Error:', error);
            throw error;
        }
    }

    /**
     * Update rate limit information from response headers
     * @param {Headers} headers
     */
    function updateRateLimitInfo(headers) {
        const limit = headers.get('X-RateLimit-Limit');
        const remaining = headers.get('X-RateLimit-Remaining');
        const reset = headers.get('X-RateLimit-Reset');

        if (limit) rateLimitInfo.limit = parseInt(limit);
        if (remaining) rateLimitInfo.remaining = parseInt(remaining);
        if (reset) rateLimitInfo.reset = new Date(parseInt(reset) * 1000);
    }

    /**
     * Get authenticated user information
     * @returns {Promise<object>}
     */
    async function getAuthenticatedUser() {
        return await makeRequest('/user');
    }

    /**
     * Get all repositories for the authenticated user
     * @param {object} params - Query parameters
     * @returns {Promise<Array>}
     */
    async function getRepositories(params = {}) {
        const queryParams = new URLSearchParams({
            per_page: 100,
            sort: 'updated',
            ...params
        });

        let allRepos = [];
        let page = 1;
        let hasMore = true;

        while (hasMore) {
            queryParams.set('page', page);
            const repos = await makeRequest(`/user/repos?${queryParams}`);
            
            if (repos.length === 0) {
                hasMore = false;
            } else {
                allRepos = allRepos.concat(repos);
                page++;
                
                // Limit to prevent excessive API calls
                if (page > 10) {
                    hasMore = false;
                }
            }
        }

        return allRepos;
    }

    /**
     * Create a new repository
     * @param {object} repoData - Repository configuration
     * @returns {Promise<object>}
     */
    async function createRepository(repoData) {
        const payload = {
            name: repoData.name,
            description: repoData.description || '',
            private: repoData.private || false,
            auto_init: repoData.auto_init || false
        };

        // Add gitignore template if specified
        if (repoData.gitignore_template) {
            payload.gitignore_template = repoData.gitignore_template;
        }

        // Add license template if specified
        if (repoData.license_template) {
            payload.license_template = repoData.license_template;
        }

        return await makeRequest('/user/repos', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    /**
     * Delete a repository
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @returns {Promise<object>}
     */
    async function deleteRepository(owner, repo) {
        return await makeRequest(`/repos/${owner}/${repo}`, {
            method: 'DELETE'
        });
    }

    /**
     * Update repository visibility
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @param {boolean} isPrivate - Whether the repository should be private
     * @returns {Promise<object>}
     */
    async function updateRepositoryVisibility(owner, repo, isPrivate) {
        return await makeRequest(`/repos/${owner}/${repo}`, {
            method: 'PATCH',
            body: JSON.stringify({ private: isPrivate })
        });
    }

    /**
     * Get GitHub Pages information for a repository
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @returns {Promise<object|null>}
     */
    async function getGitHubPages(owner, repo) {
        try {
            return await makeRequest(`/repos/${owner}/${repo}/pages`);
        } catch (error) {
            // 404 means GitHub Pages is not enabled
            if (error.message.includes('404')) {
                return null;
            }
            throw error;
        }
    }

    /**
     * Enable GitHub Pages for a repository
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @param {object} config - Pages configuration
     * @returns {Promise<object>}
     */
    async function enableGitHubPages(owner, repo, config = {}) {
        const defaultConfig = {
            source: {
                branch: 'main',
                path: '/'
            }
        };

        return await makeRequest(`/repos/${owner}/${repo}/pages`, {
            method: 'POST',
            headers: {
                'Accept': 'application/vnd.github.switcheroo-preview+json'
            },
            body: JSON.stringify({ ...defaultConfig, ...config })
        });
    }

    /**
     * Disable GitHub Pages for a repository
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @returns {Promise<object>}
     */
    async function disableGitHubPages(owner, repo) {
        return await makeRequest(`/repos/${owner}/${repo}/pages`, {
            method: 'DELETE',
            headers: {
                'Accept': 'application/vnd.github.switcheroo-preview+json'
            }
        });
    }

    /**
     * Get repository rate limit information
     * @returns {object}
     */
    function getRateLimitInfo() {
        return { ...rateLimitInfo };
    }

    // Public API
    return {
        makeRequest,
        getAuthenticatedUser,
        getRepositories,
        createRepository,
        deleteRepository,
        updateRepositoryVisibility,
        getGitHubPages,
        enableGitHubPages,
        disableGitHubPages,
        getRateLimitInfo
    };
})();

