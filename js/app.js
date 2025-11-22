/**
 * Main Application Module
 * Orchestrates the GitHub Repository Manager application
 */

(function() {
    'use strict';

    // Application state
    let repositories = [];
    let filteredRepositories = [];
    let selectedRepoIds = new Set();
    let currentUser = null;
    let currentPage = 1;
    let totalPages = 1;

    /**
     * Initialize the application
     */
    async function init() {
        // Set up event listeners
        setupEventListeners();

        // Load dark mode preference
        loadDarkModePreference();

        // Check if user is already authenticated
        if (Auth.isAuthenticated()) {
            showApp();
            await initializeAuthenticatedUser();
        } else {
            showLogin();
        }
    }

    /**
     * Initialize authenticated user on page load
     */
    async function initializeAuthenticatedUser() {
        UI.showLoading();

        try {
            // Fetch user data from GitHub API
            currentUser = await GitHubAPI.getAuthenticatedUser();

            // Display user info and load repositories
            await loadUserData();

            UI.hideLoading();
        } catch (error) {
            UI.hideLoading();

            // Token is invalid or expired
            console.error('Failed to authenticate user:', error);
            UI.showToast(`Authentication failed: ${error.message}. Please login again.`, 'error');

            // Clear invalid token and show login
            Auth.clearToken();
            currentUser = null;
            showLogin();
        }
    }

    /**
     * Set up all event listeners
     */
    function setupEventListeners() {
        // Login
        $('#loginBtn').on('click', handleLogin);
        $('#tokenInput').on('keypress', (e) => {
            if (e.which === 13) handleLogin();
        });

        // Logout
        $('#logoutBtn').on('click', handleLogout);

        // Search and filters
        $('#searchInput').on('input', debounce(handleSearch, 300));
        $('#sortSelect').on('change', handleSort);
        $('#visibilityFilter').on('change', handleFilter);

        // Bulk actions
        $('#selectAllCheckbox').on('change', handleSelectAll);
        $('#bulkDeleteBtn').on('click', handleBulkDelete);
        $('#bulkPrivateBtn').on('click', () => handleBulkVisibility(true));
        $('#bulkPublicBtn').on('click', () => handleBulkVisibility(false));

        // Other actions
        $('#createRepoBtn').on('click', openCreateRepoModal);
        $('#refreshBtn').on('click', loadRepositories);
        $('#exportBtn').on('click', handleExport);
        $('#darkModeToggle').on('click', toggleDarkMode);

        // Settings
        $('#settingsBtn').on('click', openSettingsModal);
        $('#saveSettingsBtn').on('click', saveSettings);
        $('#resetSettingsBtn').on('click', resetSettings);
        $('#paginationEnabled').on('change', togglePaginationSettings);

        // Create Repository
        $('#createRepoSubmitBtn').on('click', handleCreateRepository);
        $('#repoName').on('input', validateRepoName);
    }

    /**
     * Handle login
     */
    async function handleLogin() {
        const token = $('#tokenInput').val().trim();
        const remember = $('#rememberToken').is(':checked');

        if (!token) {
            UI.showToast('Please enter your GitHub token', 'error');
            return;
        }

        if (!Auth.validateTokenFormat(token)) {
            UI.showToast('Invalid token format. Please check your token.', 'error');
            return;
        }

        UI.showLoading();

        try {
            // Save token
            Auth.saveToken(token, remember);

            // Verify token by fetching user data
            currentUser = await GitHubAPI.getAuthenticatedUser();

            UI.hideLoading();
            UI.showToast(`Welcome, ${currentUser.login}!`, 'success');

            showApp();
            await loadUserData();
        } catch (error) {
            UI.hideLoading();
            Auth.clearToken();
            currentUser = null;
            UI.showToast(`Authentication failed: ${error.message}`, 'error');
        }
    }

    /**
     * Handle logout
     */
    async function handleLogout() {
        const confirmed = await UI.showConfirmDialog(
            'Confirm Logout',
            'Are you sure you want to logout?',
            'Logout',
            'btn-danger'
        );

        if (confirmed) {
            Auth.clearToken();
            repositories = [];
            filteredRepositories = [];
            selectedRepoIds.clear();
            currentUser = null;
            
            showLogin();
            UI.showToast('Logged out successfully', 'info');
        }
    }

    /**
     * Load user data and repositories
     */
    async function loadUserData() {
        // Safety check: ensure currentUser exists
        if (!currentUser) {
            console.error('loadUserData called but currentUser is null');
            return;
        }

        // Display user info
        $('#userName').text(currentUser.login);
        $('#userAvatar').attr('src', currentUser.avatar_url);

        // Load repositories
        await loadRepositories();
    }

    /**
     * Load repositories from GitHub
     */
    async function loadRepositories() {
        $('#loadingSpinner').show();
        $('#repositoryList').empty();
        $('#emptyState').hide();

        try {
            repositories = await GitHubAPI.getRepositories();
            filteredRepositories = [...repositories];
            
            // Update rate limit display
            UI.updateRateLimitDisplay(GitHubAPI.getRateLimitInfo());

            // Apply current filters and sort
            handleFilter();
            handleSort();
            
            renderRepositories();
            
            UI.showToast(`Loaded ${repositories.length} repositories`, 'success', 3000);
        } catch (error) {
            UI.showToast(`Failed to load repositories: ${error.message}`, 'error');
        } finally {
            $('#loadingSpinner').hide();
        }
    }

    /**
     * Render repositories to the UI
     */
    function renderRepositories() {
        const $list = $('#repositoryList');
        $list.empty();

        if (filteredRepositories.length === 0) {
            $('#emptyState').show();
            $('#repoCount').text('0');
            $('#paginationContainer').hide();
            return;
        }

        $('#emptyState').hide();
        $('#repoCount').text(filteredRepositories.length);

        // Get current settings
        const settings = Settings.getSettings();
        const displayMode = settings.displayMode;
        const paginationEnabled = settings.paginationEnabled;
        const itemsPerPage = settings.itemsPerPage;

        // Apply display mode classes
        $list.removeClass('list-group list-group-flush repo-grid repo-compact');

        if (displayMode === 'grid') {
            $list.addClass('repo-grid');
        } else if (displayMode === 'compact') {
            $list.addClass('list-group list-group-flush');
        } else {
            $list.addClass('list-group list-group-flush');
        }

        // Calculate pagination
        let reposToDisplay = filteredRepositories;
        if (paginationEnabled) {
            totalPages = Math.ceil(filteredRepositories.length / itemsPerPage);
            const startIndex = (currentPage - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage;
            reposToDisplay = filteredRepositories.slice(startIndex, endIndex);

            renderPagination();
            $('#paginationContainer').show();
        } else {
            $('#paginationContainer').hide();
        }

        // Render repositories
        reposToDisplay.forEach(repo => {
            $list.append(createRepositoryItem(repo, displayMode));
        });

        // Update bulk action buttons
        updateBulkActionButtons();
    }

    /**
     * Create a repository list item
     * @param {object} repo - Repository data
     * @param {string} displayMode - 'list', 'grid', or 'compact'
     * @returns {jQuery}
     */
    function createRepositoryItem(repo, displayMode = 'list') {
        const isSelected = selectedRepoIds.has(repo.id);
        const visibilityBadge = repo.private
            ? '<span class="badge badge-private"><i class="bi bi-lock-fill"></i> Private</span>'
            : '<span class="badge badge-public"><i class="bi bi-unlock-fill"></i> Public</span>';

        const forkBadge = repo.fork
            ? '<span class="badge badge-fork"><i class="bi bi-diagram-2"></i> Fork</span>'
            : '';

        const archivedBadge = repo.archived
            ? '<span class="badge badge-archived"><i class="bi bi-archive"></i> Archived</span>'
            : '';

        // Grid view
        if (displayMode === 'grid') {
            const $item = $(`
                <div class="repo-grid-item ${isSelected ? 'selected' : ''}" data-repo-id="${repo.id}">
                    <div class="repo-header">
                        <input type="checkbox" class="form-check-input repo-checkbox"
                               data-repo-id="${repo.id}" ${isSelected ? 'checked' : ''}>
                        <h6 class="repo-name mb-0">
                            <a href="${repo.html_url}" target="_blank">${repo.name}</a>
                        </h6>
                        ${visibilityBadge}
                        ${forkBadge}
                        ${archivedBadge}
                    </div>
                    ${repo.description ? `<p class="repo-description">${repo.description}</p>` : '<p class="repo-description text-muted small">No description</p>'}
                    <div class="repo-meta">
                        ${repo.language ? `<span class="repo-meta-item"><i class="bi bi-circle-fill" style="color: #${getLanguageColor(repo.language)}"></i> ${repo.language}</span>` : ''}
                        <span class="repo-meta-item"><i class="bi bi-star"></i> ${repo.stargazers_count}</span>
                        <span class="repo-meta-item"><i class="bi bi-diagram-3"></i> ${repo.forks_count}</span>
                    </div>
                    <div class="repo-actions">
                        <button class="btn btn-sm btn-outline-primary" onclick="App.viewRepo('${repo.html_url}')" title="View on GitHub">
                            <i class="bi bi-box-arrow-up-right"></i>
                        </button>
                        ${!repo.archived ? `
                            <button class="btn btn-sm btn-outline-secondary" onclick="App.toggleVisibility(${repo.id}, ${!repo.private})" title="Toggle Visibility">
                                <i class="bi bi-${repo.private ? 'unlock' : 'lock'}"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-info" onclick="App.togglePages(${repo.id})" title="GitHub Pages">
                                <i class="bi bi-file-earmark-code"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger" onclick="App.deleteRepo(${repo.id})" title="Delete">
                                <i class="bi bi-trash"></i>
                            </button>
                        ` : ''}
                    </div>
                </div>
            `);

            $item.find('.repo-checkbox').on('change', function() {
                handleRepoSelection(repo.id, $(this).is(':checked'));
            });

            return $item;
        }

        // List and Compact views
        const compactClass = displayMode === 'compact' ? 'repo-compact' : '';
        const $item = $(`
            <div class="list-group-item repo-item ${compactClass} ${isSelected ? 'selected' : ''}" data-repo-id="${repo.id}">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                        <div class="repo-header">
                            <input type="checkbox" class="form-check-input repo-checkbox"
                                   data-repo-id="${repo.id}" ${isSelected ? 'checked' : ''}>
                            <h6 class="repo-name mb-0">
                                <a href="${repo.html_url}" target="_blank">${repo.full_name}</a>
                            </h6>
                            ${visibilityBadge}
                            ${forkBadge}
                            ${archivedBadge}
                        </div>
                        ${repo.description ? `<p class="repo-description">${repo.description}</p>` : ''}
                        <div class="repo-meta">
                            ${repo.language ? `<span class="repo-meta-item"><i class="bi bi-circle-fill" style="color: #${getLanguageColor(repo.language)}"></i> ${repo.language}</span>` : ''}
                            <span class="repo-meta-item"><i class="bi bi-star"></i> ${repo.stargazers_count}</span>
                            <span class="repo-meta-item"><i class="bi bi-diagram-3"></i> ${repo.forks_count}</span>
                            ${displayMode !== 'compact' ? `<span class="repo-meta-item"><i class="bi bi-hdd"></i> ${UI.formatFileSize(repo.size * 1024)}</span>` : ''}
                            <span class="repo-meta-item"><i class="bi bi-clock"></i> Updated ${UI.formatRelativeTime(repo.updated_at)}</span>
                        </div>
                    </div>
                    <div class="repo-actions ms-3">
                        <button class="btn btn-sm btn-outline-primary" onclick="App.viewRepo('${repo.html_url}')" title="View on GitHub">
                            <i class="bi bi-box-arrow-up-right"></i>
                        </button>
                        ${!repo.archived ? `
                            <button class="btn btn-sm btn-outline-secondary" onclick="App.toggleVisibility(${repo.id}, ${!repo.private})" title="Toggle Visibility">
                                <i class="bi bi-${repo.private ? 'unlock' : 'lock'}"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-info" onclick="App.togglePages(${repo.id})" title="GitHub Pages">
                                <i class="bi bi-file-earmark-code"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger" onclick="App.deleteRepo(${repo.id})" title="Delete">
                                <i class="bi bi-trash"></i>
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `);

        // Handle checkbox change
        $item.find('.repo-checkbox').on('change', function() {
            handleRepoSelection(repo.id, $(this).is(':checked'));
        });

        return $item;
    }

    /**
     * Handle repository selection
     * @param {number} repoId
     * @param {boolean} selected
     */
    function handleRepoSelection(repoId, selected) {
        if (selected) {
            selectedRepoIds.add(repoId);
        } else {
            selectedRepoIds.delete(repoId);
        }

        $(`.repo-item[data-repo-id="${repoId}"]`).toggleClass('selected', selected);
        updateBulkActionButtons();
        updateSelectAllCheckbox();
    }

    /**
     * Handle select all checkbox
     */
    function handleSelectAll() {
        const isChecked = $('#selectAllCheckbox').is(':checked');

        if (isChecked) {
            filteredRepositories.forEach(repo => {
                if (!repo.archived) {
                    selectedRepoIds.add(repo.id);
                }
            });
        } else {
            selectedRepoIds.clear();
        }

        $('.repo-checkbox').prop('checked', isChecked);
        $('.repo-item').toggleClass('selected', isChecked);
        updateBulkActionButtons();
    }

    /**
     * Update bulk action buttons state
     */
    function updateBulkActionButtons() {
        const hasSelection = selectedRepoIds.size > 0;
        $('#bulkDeleteBtn, #bulkPrivateBtn, #bulkPublicBtn').prop('disabled', !hasSelection);
    }

    /**
     * Update select all checkbox state
     */
    function updateSelectAllCheckbox() {
        const nonArchivedRepos = filteredRepositories.filter(r => !r.archived);
        const allSelected = nonArchivedRepos.length > 0 &&
                           nonArchivedRepos.every(r => selectedRepoIds.has(r.id));
        $('#selectAllCheckbox').prop('checked', allSelected);
    }

    /**
     * Handle search
     */
    function handleSearch() {
        const query = $('#searchInput').val().toLowerCase().trim();

        if (!query) {
            filteredRepositories = [...repositories];
        } else {
            filteredRepositories = repositories.filter(repo =>
                repo.name.toLowerCase().includes(query) ||
                repo.full_name.toLowerCase().includes(query) ||
                (repo.description && repo.description.toLowerCase().includes(query)) ||
                (repo.language && repo.language.toLowerCase().includes(query))
            );
        }

        currentPage = 1; // Reset to first page when searching
        handleFilter();
        handleSort();
        renderRepositories();
    }

    /**
     * Handle filter
     */
    function handleFilter() {
        const visibility = $('#visibilityFilter').val();
        const searchQuery = $('#searchInput').val().toLowerCase().trim();

        let filtered = searchQuery ? filteredRepositories : [...repositories];

        if (visibility === 'public') {
            filtered = filtered.filter(repo => !repo.private);
        } else if (visibility === 'private') {
            filtered = filtered.filter(repo => repo.private);
        }

        filteredRepositories = filtered;
        currentPage = 1; // Reset to first page when filtering
        renderRepositories();
    }

    /**
     * Render pagination controls
     */
    function renderPagination() {
        const $controls = $('#paginationControls');
        $controls.empty();

        if (totalPages <= 1) {
            $('#paginationContainer').hide();
            return;
        }

        const settings = Settings.getSettings();
        const itemsPerPage = settings.itemsPerPage;
        const startItem = (currentPage - 1) * itemsPerPage + 1;
        const endItem = Math.min(currentPage * itemsPerPage, filteredRepositories.length);

        // Previous button
        $controls.append(`
            <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${currentPage - 1}">
                    <i class="bi bi-chevron-left"></i> Previous
                </a>
            </li>
        `);

        // Page numbers
        const maxPagesToShow = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
        let endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

        if (endPage - startPage < maxPagesToShow - 1) {
            startPage = Math.max(1, endPage - maxPagesToShow + 1);
        }

        // First page
        if (startPage > 1) {
            $controls.append(`
                <li class="page-item">
                    <a class="page-link" href="#" data-page="1">1</a>
                </li>
            `);
            if (startPage > 2) {
                $controls.append(`<li class="page-item disabled"><span class="page-link">...</span></li>`);
            }
        }

        // Page numbers
        for (let i = startPage; i <= endPage; i++) {
            $controls.append(`
                <li class="page-item ${i === currentPage ? 'active' : ''}">
                    <a class="page-link" href="#" data-page="${i}">${i}</a>
                </li>
            `);
        }

        // Last page
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                $controls.append(`<li class="page-item disabled"><span class="page-link">...</span></li>`);
            }
            $controls.append(`
                <li class="page-item">
                    <a class="page-link" href="#" data-page="${totalPages}">${totalPages}</a>
                </li>
            `);
        }

        // Next button
        $controls.append(`
            <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${currentPage + 1}">
                    Next <i class="bi bi-chevron-right"></i>
                </a>
            </li>
        `);

        // Add click handlers
        $controls.find('a.page-link').on('click', function(e) {
            e.preventDefault();
            const page = parseInt($(this).data('page'));
            if (page && page !== currentPage && page >= 1 && page <= totalPages) {
                currentPage = page;
                renderRepositories();
                // Scroll to top of repository list
                $('#repositoryList').get(0).scrollIntoView({ behavior: 'smooth' });
            }
        });

        // Update info text
        $('#paginationInfo').text(`Showing ${startItem}-${endItem} of ${filteredRepositories.length} repositories`);
    }

    /**
     * Handle sort
     */
    function handleSort() {
        const sortBy = $('#sortSelect').val();

        filteredRepositories.sort((a, b) => {
            switch (sortBy) {
                case 'name':
                    return a.name.localeCompare(b.name);
                case 'name-desc':
                    return b.name.localeCompare(a.name);
                case 'created':
                    return new Date(a.created_at) - new Date(b.created_at);
                case 'created-desc':
                    return new Date(b.created_at) - new Date(a.created_at);
                case 'updated':
                    return new Date(a.updated_at) - new Date(b.updated_at);
                case 'updated-desc':
                    return new Date(b.updated_at) - new Date(a.updated_at);
                case 'stars':
                    return a.stargazers_count - b.stargazers_count;
                case 'stars-desc':
                    return b.stargazers_count - a.stargazers_count;
                case 'size':
                    return a.size - b.size;
                case 'size-desc':
                    return b.size - a.size;
                default:
                    return 0;
            }
        });

        currentPage = 1; // Reset to first page when sorting
        renderRepositories();
    }

    /**
     * Delete a repository
     * @param {number} repoId
     */
    async function deleteRepo(repoId) {
        const repo = repositories.find(r => r.id === repoId);
        if (!repo) return;

        const confirmed = await UI.showConfirmDialog(
            'Delete Repository',
            `Are you sure you want to delete <strong>${repo.full_name}</strong>?<br><br>
            <span class="text-danger">This action cannot be undone!</span>`,
            'Delete',
            'btn-danger'
        );

        if (!confirmed) return;

        UI.showLoading();

        try {
            await GitHubAPI.deleteRepository(repo.owner.login, repo.name);

            // Remove from local state
            repositories = repositories.filter(r => r.id !== repoId);
            filteredRepositories = filteredRepositories.filter(r => r.id !== repoId);
            selectedRepoIds.delete(repoId);

            UI.hideLoading();
            UI.showToast(`Repository "${repo.name}" deleted successfully`, 'success');
            renderRepositories();
        } catch (error) {
            UI.hideLoading();
            UI.showToast(`Failed to delete repository: ${error.message}`, 'error');
        }
    }

    /**
     * Toggle repository visibility
     * @param {number} repoId
     * @param {boolean} makePrivate
     */
    async function toggleVisibility(repoId, makePrivate) {
        const repo = repositories.find(r => r.id === repoId);
        if (!repo) return;

        const action = makePrivate ? 'private' : 'public';
        const confirmed = await UI.showConfirmDialog(
            'Change Visibility',
            `Make <strong>${repo.full_name}</strong> ${action}?`,
            'Confirm',
            'btn-warning'
        );

        if (!confirmed) return;

        UI.showLoading();

        try {
            await GitHubAPI.updateRepositoryVisibility(repo.owner.login, repo.name, makePrivate);

            // Update local state
            repo.private = makePrivate;

            UI.hideLoading();
            UI.showToast(`Repository is now ${action}`, 'success');
            renderRepositories();
        } catch (error) {
            UI.hideLoading();
            UI.showToast(`Failed to change visibility: ${error.message}`, 'error');
        }
    }

    /**
     * Toggle GitHub Pages
     * @param {number} repoId
     */
    async function togglePages(repoId) {
        const repo = repositories.find(r => r.id === repoId);
        if (!repo) return;

        UI.showLoading();

        try {
            // Check current Pages status
            const pagesInfo = await GitHubAPI.getGitHubPages(repo.owner.login, repo.name);

            if (pagesInfo) {
                // Pages is enabled, ask to disable
                const confirmed = await UI.showConfirmDialog(
                    'Disable GitHub Pages',
                    `Disable GitHub Pages for <strong>${repo.full_name}</strong>?`,
                    'Disable',
                    'btn-warning'
                );

                if (confirmed) {
                    await GitHubAPI.disableGitHubPages(repo.owner.login, repo.name);
                    UI.hideLoading();
                    UI.showToast('GitHub Pages disabled', 'success');
                } else {
                    UI.hideLoading();
                }
            } else {
                // Pages is not enabled, ask to enable
                UI.hideLoading();
                const confirmed = await UI.showConfirmDialog(
                    'Enable GitHub Pages',
                    `Enable GitHub Pages for <strong>${repo.full_name}</strong>?<br><br>
                    <small>This will use the 'main' branch and root directory.</small>`,
                    'Enable',
                    'btn-success'
                );

                if (confirmed) {
                    UI.showLoading();
                    await GitHubAPI.enableGitHubPages(repo.owner.login, repo.name);
                    UI.hideLoading();
                    UI.showToast('GitHub Pages enabled', 'success');
                }
            }
        } catch (error) {
            UI.hideLoading();
            UI.showToast(`GitHub Pages operation failed: ${error.message}`, 'error');
        }
    }

    /**
     * Handle bulk delete
     */
    async function handleBulkDelete() {
        if (selectedRepoIds.size === 0) return;

        const confirmed = await UI.showConfirmDialog(
            'Bulk Delete',
            `Are you sure you want to delete <strong>${selectedRepoIds.size}</strong> repositories?<br><br>
            <span class="text-danger">This action cannot be undone!</span>`,
            'Delete All',
            'btn-danger'
        );

        if (!confirmed) return;

        await performBulkOperation('delete', selectedRepoIds);
    }

    /**
     * Handle bulk visibility change
     * @param {boolean} makePrivate
     */
    async function handleBulkVisibility(makePrivate) {
        if (selectedRepoIds.size === 0) return;

        const action = makePrivate ? 'private' : 'public';
        const confirmed = await UI.showConfirmDialog(
            'Bulk Visibility Change',
            `Make <strong>${selectedRepoIds.size}</strong> repositories ${action}?`,
            'Confirm',
            'btn-warning'
        );

        if (!confirmed) return;

        await performBulkOperation('visibility', selectedRepoIds, makePrivate);
    }

    /**
     * Perform bulk operation
     * @param {string} operation - 'delete' or 'visibility'
     * @param {Set} repoIds
     * @param {*} param - Additional parameter (e.g., makePrivate for visibility)
     */
    async function performBulkOperation(operation, repoIds, param) {
        const total = repoIds.size;
        let completed = 0;
        let failed = 0;

        UI.showLoading();

        for (const repoId of repoIds) {
            const repo = repositories.find(r => r.id === repoId);
            if (!repo) continue;

            try {
                if (operation === 'delete') {
                    await GitHubAPI.deleteRepository(repo.owner.login, repo.name);
                    repositories = repositories.filter(r => r.id !== repoId);
                    filteredRepositories = filteredRepositories.filter(r => r.id !== repoId);
                } else if (operation === 'visibility') {
                    await GitHubAPI.updateRepositoryVisibility(repo.owner.login, repo.name, param);
                    repo.private = param;
                }
                completed++;
            } catch (error) {
                console.error(`Failed to ${operation} ${repo.full_name}:`, error);
                failed++;
            }

            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        selectedRepoIds.clear();
        UI.hideLoading();

        if (failed === 0) {
            UI.showToast(`Successfully completed ${operation} for ${completed} repositories`, 'success');
        } else {
            UI.showToast(`Completed: ${completed}, Failed: ${failed}`, 'warning');
        }

        renderRepositories();
        UI.updateRateLimitDisplay(GitHubAPI.getRateLimitInfo());
    }

    /**
     * Handle export
     */
    function handleExport() {
        const data = filteredRepositories.map(repo => ({
            name: repo.name,
            full_name: repo.full_name,
            description: repo.description,
            url: repo.html_url,
            private: repo.private,
            fork: repo.fork,
            archived: repo.archived,
            language: repo.language,
            stars: repo.stargazers_count,
            forks: repo.forks_count,
            size: repo.size,
            created_at: repo.created_at,
            updated_at: repo.updated_at
        }));

        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `github-repositories-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        UI.showToast('Repositories exported successfully', 'success', 3000);
    }

    /**
     * Toggle dark mode
     */
    function toggleDarkMode() {
        $('body').toggleClass('dark-mode');
        const isDark = $('body').hasClass('dark-mode');
        localStorage.setItem('darkMode', isDark);

        const icon = isDark ? 'bi-sun-fill' : 'bi-moon-fill';
        const text = isDark ? 'Light Mode' : 'Dark Mode';
        $('#darkModeToggle').html(`<i class="bi ${icon}"></i> ${text}`);
    }

    /**
     * Load dark mode preference
     */
    function loadDarkModePreference() {
        const isDark = localStorage.getItem('darkMode') === 'true';
        if (isDark) {
            $('body').addClass('dark-mode');
            $('#darkModeToggle').html('<i class="bi bi-sun-fill"></i> Light Mode');
        }
    }

    /**
     * Show login section
     */
    function showLogin() {
        $('#loginSection').show();
        $('#appSection').hide();
        $('#logoutBtn').hide();
        $('#tokenInput').val('');
    }

    /**
     * Show app section
     */
    function showApp() {
        $('#loginSection').hide();
        $('#appSection').show();
        $('#logoutBtn').show();
    }

    /**
     * Get language color (simplified)
     * @param {string} language
     * @returns {string}
     */
    function getLanguageColor(language) {
        const colors = {
            'JavaScript': 'f1e05a',
            'TypeScript': '2b7489',
            'Python': '3572A5',
            'Java': 'b07219',
            'C++': 'f34b7d',
            'C#': '178600',
            'PHP': '4F5D95',
            'Ruby': '701516',
            'Go': '00ADD8',
            'Rust': 'dea584',
            'Swift': 'ffac45',
            'Kotlin': 'F18E33',
            'HTML': 'e34c26',
            'CSS': '563d7c',
            'Shell': '89e051'
        };
        return colors[language] || '586069';
    }

    /**
     * Debounce function
     * @param {Function} func
     * @param {number} wait
     * @returns {Function}
     */
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * Open settings modal
     */
    function openSettingsModal() {
        const settings = Settings.getSettings();

        // Set current values
        $(`input[name="displayMode"][value="${settings.displayMode}"]`).prop('checked', true);
        $('#paginationEnabled').prop('checked', settings.paginationEnabled);
        $('#itemsPerPage').val(settings.itemsPerPage);

        // Show/hide pagination settings
        togglePaginationSettings();

        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('settingsModal'));
        modal.show();
    }

    /**
     * Toggle pagination settings visibility
     */
    function togglePaginationSettings() {
        const enabled = $('#paginationEnabled').is(':checked');
        if (enabled) {
            $('#paginationSettings').show();
            $('#paginationDisabledInfo').hide();
        } else {
            $('#paginationSettings').hide();
            $('#paginationDisabledInfo').show();
        }
    }

    /**
     * Save settings
     */
    function saveSettings() {
        const displayMode = $('input[name="displayMode"]:checked').val();
        const paginationEnabled = $('#paginationEnabled').is(':checked');
        const itemsPerPage = parseInt($('#itemsPerPage').val());

        const newSettings = {
            displayMode,
            paginationEnabled,
            itemsPerPage
        };

        if (Settings.saveSettings(newSettings)) {
            // Reset to first page
            currentPage = 1;

            // Re-render repositories with new settings
            renderRepositories();

            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('settingsModal'));
            modal.hide();

            UI.showToast('Settings saved successfully', 'success', 3000);
        } else {
            UI.showToast('Failed to save settings', 'error');
        }
    }

    /**
     * Reset settings to defaults
     */
    async function resetSettings() {
        const confirmed = await UI.showConfirmDialog(
            'Reset Settings',
            'Are you sure you want to reset all settings to defaults?',
            'Reset',
            'btn-warning'
        );

        if (confirmed) {
            Settings.resetSettings();

            // Update modal UI
            const defaults = Settings.getDefaults();
            $(`input[name="displayMode"][value="${defaults.displayMode}"]`).prop('checked', true);
            $('#paginationEnabled').prop('checked', defaults.paginationEnabled);
            $('#itemsPerPage').val(defaults.itemsPerPage);
            togglePaginationSettings();

            UI.showToast('Settings reset to defaults', 'info', 3000);
        }
    }

    /**
     * Open create repository modal
     */
    function openCreateRepoModal() {
        // Reset form
        $('#createRepoForm')[0].reset();
        $('#repoName').removeClass('is-invalid');
        $('#repoNameError').text('');

        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('createRepoModal'));
        modal.show();
    }

    /**
     * Validate repository name
     */
    function validateRepoName() {
        const name = $('#repoName').val().trim();
        const $input = $('#repoName');
        const $error = $('#repoNameError');

        // Check if empty
        if (!name) {
            $input.removeClass('is-invalid');
            $error.text('');
            return false;
        }

        // Check pattern (alphanumeric, hyphens, underscores, periods)
        const pattern = /^[a-zA-Z0-9._-]+$/;
        if (!pattern.test(name)) {
            $input.addClass('is-invalid');
            $error.text('Only letters, numbers, hyphens, underscores, and periods are allowed');
            return false;
        }

        // Check if name starts or ends with special characters
        if (/^[._-]|[._-]$/.test(name)) {
            $input.addClass('is-invalid');
            $error.text('Repository name cannot start or end with special characters');
            return false;
        }

        // Check length
        if (name.length > 100) {
            $input.addClass('is-invalid');
            $error.text('Repository name must be 100 characters or less');
            return false;
        }

        // Check if repository already exists
        const exists = repositories.some(repo => repo.name.toLowerCase() === name.toLowerCase());
        if (exists) {
            $input.addClass('is-invalid');
            $error.text('A repository with this name already exists');
            return false;
        }

        $input.removeClass('is-invalid');
        $error.text('');
        return true;
    }

    /**
     * Handle create repository
     */
    async function handleCreateRepository() {
        // Validate repository name
        if (!validateRepoName()) {
            UI.showToast('Please fix the errors in the form', 'error');
            return;
        }

        const name = $('#repoName').val().trim();
        if (!name) {
            UI.showToast('Repository name is required', 'error');
            return;
        }

        // Gather form data
        const repoData = {
            name: name,
            description: $('#repoDescription').val().trim(),
            private: $('#repoPrivate').is(':checked'),
            auto_init: $('#initWithReadme').is(':checked'),
            gitignore_template: $('#gitignoreTemplate').val(),
            license_template: $('#licenseTemplate').val()
        };

        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('createRepoModal'));
        modal.hide();

        UI.showLoading();

        try {
            const newRepo = await GitHubAPI.createRepository(repoData);

            UI.hideLoading();
            UI.showToast(`Repository "${newRepo.name}" created successfully!`, 'success', 5000);

            // Refresh repository list
            await loadRepositories();

            // Scroll to top to see the new repository (if sorted by updated)
            window.scrollTo({ top: 0, behavior: 'smooth' });

            // Show link to new repository
            setTimeout(() => {
                UI.showToast(
                    `<a href="${newRepo.html_url}" target="_blank" class="text-white text-decoration-underline">
                        <i class="bi bi-box-arrow-up-right"></i> View ${newRepo.name} on GitHub
                    </a>`,
                    'info',
                    10000
                );
            }, 1000);

        } catch (error) {
            UI.hideLoading();

            // Parse error message
            let errorMessage = error.message;
            if (errorMessage.includes('name already exists')) {
                errorMessage = 'A repository with this name already exists on your account';
            } else if (errorMessage.includes('validation failed')) {
                errorMessage = 'Invalid repository name or settings';
            }

            UI.showToast(`Failed to create repository: ${errorMessage}`, 'error', 8000);

            // Reopen modal to allow user to fix the issue
            setTimeout(() => {
                const modal = new bootstrap.Modal(document.getElementById('createRepoModal'));
                modal.show();
            }, 500);
        }
    }

    // Public API (if needed)
    window.App = {
        init,
        deleteRepo,
        toggleVisibility,
        togglePages,
        viewRepo: (url) => window.open(url, '_blank')
    };

    // Initialize when DOM is ready
    $(document).ready(init);
})();

