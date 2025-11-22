/**
 * UI Utilities Module
 * Handles UI-related functions like toasts, modals, and loading states
 */

const UI = (function() {
    'use strict';

    /**
     * Show a toast notification
     * @param {string} message - Message to display
     * @param {string} type - Type of toast (success, error, warning, info)
     * @param {number} duration - Duration in milliseconds (0 for no auto-hide)
     */
    function showToast(message, type = 'info', duration = 5000) {
        const toastId = `toast-${Date.now()}`;
        const iconMap = {
            success: 'bi-check-circle-fill',
            error: 'bi-exclamation-circle-fill',
            warning: 'bi-exclamation-triangle-fill',
            info: 'bi-info-circle-fill'
        };

        const bgMap = {
            success: 'bg-success',
            error: 'bg-danger',
            warning: 'bg-warning',
            info: 'bg-primary'
        };

        const toastHTML = `
            <div id="${toastId}" class="toast toast-${type}" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="toast-header ${bgMap[type]} text-white">
                    <i class="bi ${iconMap[type]} me-2"></i>
                    <strong class="me-auto">${type.charAt(0).toUpperCase() + type.slice(1)}</strong>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
                <div class="toast-body">
                    ${message}
                </div>
            </div>
        `;

        $('#toastContainer').append(toastHTML);
        
        const toastElement = document.getElementById(toastId);
        const toast = new bootstrap.Toast(toastElement, {
            autohide: duration > 0,
            delay: duration
        });
        
        toast.show();

        // Remove from DOM after hidden
        toastElement.addEventListener('hidden.bs.toast', () => {
            toastElement.remove();
        });
    }

    /**
     * Show a confirmation dialog
     * @param {string} title - Dialog title
     * @param {string} message - Dialog message
     * @param {string} confirmText - Confirm button text
     * @param {string} confirmClass - Confirm button class
     * @returns {Promise<boolean>}
     */
    function showConfirmDialog(title, message, confirmText = 'Confirm', confirmClass = 'btn-primary') {
        return new Promise((resolve) => {
            const modalId = `modal-${Date.now()}`;
            const modalHTML = `
                <div class="modal fade" id="${modalId}" tabindex="-1">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title">${title}</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                ${message}
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                                <button type="button" class="btn ${confirmClass}" id="${modalId}-confirm">${confirmText}</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            $('body').append(modalHTML);
            const modalElement = document.getElementById(modalId);
            const modal = new bootstrap.Modal(modalElement);

            $(`#${modalId}-confirm`).on('click', () => {
                modal.hide();
                resolve(true);
            });

            modalElement.addEventListener('hidden.bs.modal', () => {
                if (!modalElement.dataset.confirmed) {
                    resolve(false);
                }
                modalElement.remove();
            });

            $(`#${modalId}-confirm`).on('click', () => {
                modalElement.dataset.confirmed = 'true';
            });

            modal.show();
        });
    }

    /**
     * Show loading overlay
     */
    function showLoading() {
        if ($('#loadingOverlay').length === 0) {
            const loadingHTML = `
                <div id="loadingOverlay" class="loading-overlay">
                    <div class="spinner-border text-light" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                </div>
            `;
            $('body').append(loadingHTML);
        }
    }

    /**
     * Hide loading overlay
     */
    function hideLoading() {
        $('#loadingOverlay').remove();
    }

    /**
     * Update rate limit display
     * @param {object} rateLimitInfo
     */
    function updateRateLimitDisplay(rateLimitInfo) {
        const { remaining, limit, reset } = rateLimitInfo;
        const percentage = (remaining / limit) * 100;
        
        let colorClass = 'text-success';
        if (percentage < 20) {
            colorClass = 'text-danger';
        } else if (percentage < 50) {
            colorClass = 'text-warning';
        }

        const resetTime = reset ? new Date(reset).toLocaleTimeString() : 'N/A';
        $('#rateLimitInfo').html(`
            <i class="bi bi-speedometer2"></i>
            <span class="${colorClass}">${remaining}/${limit}</span>
            <small>(Resets: ${resetTime})</small>
        `);
    }

    /**
     * Format date to relative time
     * @param {string} dateString
     * @returns {string}
     */
    function formatRelativeTime(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffSecs = Math.floor(diffMs / 1000);
        const diffMins = Math.floor(diffSecs / 60);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffDays > 30) {
            return date.toLocaleDateString();
        } else if (diffDays > 0) {
            return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
        } else if (diffHours > 0) {
            return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        } else if (diffMins > 0) {
            return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        } else {
            return 'Just now';
        }
    }

    /**
     * Format file size
     * @param {number} bytes
     * @returns {string}
     */
    function formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
    }

    // Public API
    return {
        showToast,
        showConfirmDialog,
        showLoading,
        hideLoading,
        updateRateLimitDisplay,
        formatRelativeTime,
        formatFileSize
    };
})();

