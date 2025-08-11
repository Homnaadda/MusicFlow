// Enhanced JavaScript with professional features and improved UX

document.addEventListener('DOMContentLoaded', () => {
    // Initialize application
    initializeApp();
});

// Application state
const AppState = {
    downloads: JSON.parse(localStorage.getItem('downloads') || '[]'),
    organized: JSON.parse(localStorage.getItem('organized') || '[]'),
    settings: JSON.parse(localStorage.getItem('settings') || '{}'),
    queue: [],
    currentPlatform: 'auto'
};

function initializeApp() {
    initializeTheme();
    initializeEventListeners();
    initializeModals();
    updateStats();
    checkSystemStatus();
    loadRecentDownloads();
    loadSettings();
}

function initializeTheme() {
    const nightModeToggle = document.getElementById('night-mode-toggle');
    const modeIcon = document.getElementById('mode-icon');
    
    // Check for saved theme preference or default to light mode
    const savedTheme = localStorage.getItem('theme') || 'light';
    if (savedTheme === 'dark') {
        document.body.classList.add('night-mode');
        modeIcon.src = "../static/sun.png";
        modeIcon.alt = 'Switch to light mode';
    }
    
    nightModeToggle.addEventListener('click', toggleTheme);
}

function toggleTheme() {
    const modeIcon = document.getElementById('mode-icon');
    const isNightMode = document.body.classList.toggle('night-mode');
    
    if (isNightMode) {
        modeIcon.src = "../static/sun.png";
        modeIcon.alt = 'Switch to light mode';
        localStorage.setItem('theme', 'dark');
    } else {
        modeIcon.src = "../static/moon.png";
        modeIcon.alt = 'Switch to dark mode';
        localStorage.setItem('theme', 'light');
    }
}

function initializeEventListeners() {
    // Navigation buttons
    document.getElementById('help-btn').addEventListener('click', showHelp);
    document.getElementById('settings-btn').addEventListener('click', () => openModal('settings-modal'));
    
    // Quick action buttons
    document.getElementById('batch-download-btn').addEventListener('click', () => openModal('batch-modal'));
    document.getElementById('history-btn').addEventListener('click', () => openModal('history-modal'));
    document.getElementById('queue-btn').addEventListener('click', showQueue);
    document.getElementById('analytics-btn').addEventListener('click', showAnalytics);
    
    // Platform tabs
    document.querySelectorAll('.platform-tab').forEach(tab => {
        tab.addEventListener('click', (e) => selectPlatform(e.target.dataset.platform));
    });
    
    // Download form
    const downloadForm = document.getElementById('download-form');
    downloadForm.addEventListener('submit', handleDownload);
    
    // Input actions
    document.getElementById('paste-btn').addEventListener('click', pasteFromClipboard);
    document.getElementById('clear-url').addEventListener('click', clearUrl);
    
    // Organize button
    document.getElementById('organize-button').addEventListener('click', handleOrganize);
    
    // URL input validation
    const urlInput = document.getElementById('url');
    urlInput.addEventListener('input', validateUrl);
    urlInput.addEventListener('paste', handlePaste);
    
    // Batch download
    document.getElementById('start-batch-download').addEventListener('click', handleBatchDownload);
    
    // Settings
    document.getElementById('save-settings').addEventListener('click', saveSettings);
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

function initializeModals() {
    // Modal close buttons
    document.querySelectorAll('.modal-close, [data-modal]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modalId = btn.dataset.modal || btn.closest('.modal').id;
            closeModal(modalId);
        });
    });
    
    // Close modal on backdrop click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal.id);
            }
        });
    });
}

function selectPlatform(platform) {
    AppState.currentPlatform = platform;
    
    // Update active tab
    document.querySelectorAll('.platform-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-platform="${platform}"]`).classList.add('active');
    
    // Update placeholder text
    const urlInput = document.getElementById('url');
    const placeholders = {
        auto: 'Paste your music URL here...',
        spotify: 'https://open.spotify.com/track/...',
        youtube: 'https://www.youtube.com/watch?v=...',
        ytmusic: 'https://music.youtube.com/watch?v=...'
    };
    urlInput.placeholder = placeholders[platform];
}

async function pasteFromClipboard() {
    try {
        const text = await navigator.clipboard.readText();
        document.getElementById('url').value = text;
        validateUrl();
        showToast('URL pasted from clipboard', 'success');
    } catch (err) {
        showToast('Unable to access clipboard', 'error');
    }
}

function clearUrl() {
    const urlInput = document.getElementById('url');
    urlInput.value = '';
    urlInput.style.borderColor = 'var(--border)';
    urlInput.focus();
}

function validateUrl() {
    const urlInput = document.getElementById('url');
    const url = urlInput.value.trim();
    
    if (url && !isValidUrl(url)) {
        urlInput.style.borderColor = 'var(--error)';
        return false;
    } else {
        urlInput.style.borderColor = 'var(--border)';
        return true;
    }
}

function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

function handlePaste(e) {
    setTimeout(() => {
        validateUrl();
        const url = e.target.value.trim();
        if (url) {
            detectPlatform(url);
        }
    }, 100);
}

function detectPlatform(url) {
    let platform = 'auto';
    
    if (url.includes('spotify.com')) {
        platform = 'spotify';
    } else if (url.includes('music.youtube.com')) {
        platform = 'ytmusic';
    } else if (url.includes('youtube.com') || url.includes('youtu.be')) {
        platform = 'youtube';
    }
    
    if (platform !== AppState.currentPlatform) {
        selectPlatform(platform);
    }
}

async function handleDownload(e) {
    e.preventDefault();
    
    const url = document.getElementById('url').value.trim();
    const statusDiv = document.getElementById('status');
    const downloadsDiv = document.getElementById('downloads');
    const progressContainer = document.getElementById('progress-container');
    const downloadButton = document.getElementById('download-btn');
    
    // Reset UI
    statusDiv.innerHTML = '';
    downloadsDiv.innerHTML = '';
    
    // Validate URL
    if (!url) {
        showStatus('Please enter a valid URL', 'error');
        return;
    }
    
    if (!validateUrl()) {
        showStatus('Please enter a valid URL format', 'error');
        return;
    }
    
    // Show loading state
    setLoadingState(true, downloadButton);
    showProgress('Preparing download...', 0);
    
    try {
        const formData = new FormData();
        formData.append('url', url);
        
        // Simulate progress updates
        const progressInterval = setInterval(() => {
            const currentProgress = parseInt(document.getElementById('progress-fill').style.width) || 0;
            if (currentProgress < 90) {
                showProgress('Downloading...', currentProgress + Math.random() * 10);
            }
        }, 500);
        
        const response = await fetch('/download', {
            method: 'POST',
            body: formData
        });
        
        clearInterval(progressInterval);
        
        const data = await response.json();
        
        if (response.ok && data.success !== false) {
            showProgress('Download completed!', 100);
            
            let statusType = 'success';
            let message = data.message || 'Download completed successfully!';
            
            if (data.warning) {
                statusType = 'warning';
                if (data.ffmpeg_path) {
                    message += ` (FFmpeg: ${data.ffmpeg_path})`;
                }
            }
            
            showStatus(message, statusType);
            
            if (data.files && data.files.length > 0) {
                displayDownloadLinks(data.files);
                
                // Add to download history
                const downloadRecord = {
                    url,
                    files: data.files,
                    timestamp: Date.now(),
                    platform: AppState.currentPlatform
                };
                AppState.downloads.push(downloadRecord);
                localStorage.setItem('downloads', JSON.stringify(AppState.downloads));
                
                updateStats();
                loadRecentDownloads();
            }
            
            // Clear URL after successful download
            setTimeout(() => {
                clearUrl();
                hideProgress();
            }, 2000);
            
        } else {
            hideProgress();
            
            // Check if this is a Spotify failure with YouTube Music alternatives
            if (data.show_alternatives && data.youtube_music_alternatives) {
                displayYouTubeMusicAlternatives(data);
                return;
            }
            
            // Check if this is a Spotify failure with direct YouTube Music link
            if (data.show_youtube_music_link && data.youtube_music_link) {
                displayYouTubeMusicLink(data);
                return;
            }
            
            // Check if this requires manual search due to API issues
            if (data.show_manual_search && data.manual_search_required) {
                displayManualSearchGuidance(data);
                return;
            }
            
            let errorMessage = data.error || data.details || 'Download failed. Please try again.';
            
            // Add stdout details for SpotDL errors
            if (data.stdout_details) {
                errorMessage += `\n\nTechnical details: ${data.stdout_details}`;
            }
            
            // Add FFmpeg path info for debugging if available
            if (data.ffmpeg_path && data.error && data.error.includes('FFmpeg')) {
                errorMessage += `\n\nFFmpeg detected at: ${data.ffmpeg_path}`;
                errorMessage += '\n\nTroubleshooting tips:';
                errorMessage += '\n• Restart the application after installing FFmpeg';
                errorMessage += '\n• Ensure FFmpeg is in your system PATH';
                errorMessage += '\n• Try running "ffmpeg -version" in command prompt';
            }
            
            showStatus(errorMessage, 'error');
            console.error('Download error:', data);
        }
    } catch (error) {
        hideProgress();
        console.error('Network error:', error);
        showStatus('Network error. Please check your connection and try again.', 'error');
    } finally {
        setLoadingState(false, downloadButton);
    }
}

async function handleOrganize() {
    const organizeStatusDiv = document.getElementById('organize-status');
    const organizeButton = document.getElementById('organize-button');
    
    // Reset UI
    organizeStatusDiv.innerHTML = '';
    
    // Show loading state
    setLoadingState(true, organizeButton);
    
    try {
        const response = await fetch('/organize', { 
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showOrganizeStatus(data.message || 'Music organized successfully!', 'success');
            
            // Update organized count
            AppState.organized.push({
                timestamp: Date.now(),
                count: AppState.downloads.length
            });
            localStorage.setItem('organized', JSON.stringify(AppState.organized));
            updateStats();
            
        } else {
            const errorMessage = data.error || 'Organization failed. Please try again.';
            showOrganizeStatus(errorMessage, 'error');
            console.error('Organize error:', data);
        }
    } catch (error) {
        console.error('Network error:', error);
        showOrganizeStatus('Network error. Please check your connection and try again.', 'error');
    } finally {
        setLoadingState(false, organizeButton);
    }
}

async function handleBatchDownload() {
    const urls = document.getElementById('batch-urls').value.trim().split('\n').filter(url => url.trim());
    
    if (urls.length === 0) {
        showToast('Please enter at least one URL', 'error');
        return;
    }
    
    closeModal('batch-modal');
    showToast(`Starting batch download of ${urls.length} items...`, 'success');
    
    // Add to queue and process
    AppState.queue = urls.map(url => ({ url: url.trim(), status: 'pending' }));
    processBatchQueue();
}

async function processBatchQueue() {
    for (let i = 0; i < AppState.queue.length; i++) {
        const item = AppState.queue[i];
        item.status = 'downloading';
        
        try {
            const formData = new FormData();
            formData.append('url', item.url);
            
            const response = await fetch('/download', {
                method: 'POST',
                body: formData
            });
            
            const data = await response.json();
            
            if (response.ok && data.success !== false) {
                item.status = 'completed';
                item.files = data.files;
                
                // Add to download history
                const downloadRecord = {
                    url: item.url,
                    files: data.files,
                    timestamp: Date.now(),
                    platform: 'batch'
                };
                AppState.downloads.push(downloadRecord);
            } else {
                item.status = 'failed';
                item.error = data.error;
            }
        } catch (error) {
            item.status = 'failed';
            item.error = error.message;
        }
        
        // Small delay between downloads
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // Save and update UI
    localStorage.setItem('downloads', JSON.stringify(AppState.downloads));
    updateStats();
    loadRecentDownloads();
    
    const completed = AppState.queue.filter(item => item.status === 'completed').length;
    const failed = AppState.queue.filter(item => item.status === 'failed').length;
    
    showToast(`Batch download completed: ${completed} successful, ${failed} failed`, 'success');
    AppState.queue = [];
}

function setLoadingState(isLoading, button) {
    if (isLoading) {
        button.disabled = true;
        button.style.opacity = '0.7';
        const originalText = button.innerHTML;
        button.dataset.originalText = originalText;
        button.innerHTML = `
            <svg class="animate-spin" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                <path d="M11.534 7h3.932a.25.25 0 0 1 .192.41l-1.966 2.36a.25.25 0 0 1-.384 0l-1.966-2.36a.25.25 0 0 1 .192-.41zm-11 2h3.932a.25.25 0 0 0 .192-.41L2.692 6.23a.25.25 0 0 0-.384 0L.342 8.59A.25.25 0 0 0 .534 9z"/>
                <path fill-rule="evenodd" d="M8 3c-1.552 0-2.94.707-3.857 1.818a.5.5 0 1 1-.771-.636A6.002 6.002 0 0 1 13.917 7H12.9A5.002 5.002 0 0 0 8 3zM3.1 9a5.002 5.002 0 0 0 8.757 2.182.5.5 0 1 1 .771.636A6.002 6.002 0 0 1 2.083 9H3.1z"/>
            </svg>
            Processing...
        `;
    } else {
        button.disabled = false;
        button.style.opacity = '1';
        if (button.dataset.originalText) {
            button.innerHTML = button.dataset.originalText;
        }
    }
}

function showProgress(text, percentage) {
    const progressContainer = document.getElementById('progress-container');
    const progressText = document.getElementById('progress-text');
    const progressPercentage = document.getElementById('progress-percentage');
    const progressFill = document.getElementById('progress-fill');
    
    progressContainer.style.display = 'block';
    progressText.textContent = text;
    progressPercentage.textContent = `${Math.round(percentage)}%`;
    progressFill.style.width = `${percentage}%`;
}

function hideProgress() {
    const progressContainer = document.getElementById('progress-container');
    progressContainer.style.display = 'none';
}

function showStatus(message, type) {
    const statusDiv = document.getElementById('status');
    const iconSvgs = {
        success: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zm-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.061L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/></svg>',
        warning: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767L8.982 1.566zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5zm.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/></svg>',
        error: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zM5.354 4.646a.5.5 0 1 0-.708.708L7.293 8l-2.647 2.646a.5.5 0 0 0 .708.708L8 8.707l2.646 2.647a.5.5 0 0 0 .708-.708L8.707 8l2.647-2.646a.5.5 0 0 0-.708-.708L8 7.293 5.354 4.646z"/></svg>'
    };
    
    statusDiv.innerHTML = `
        <div class="status-message status-${type}">
            ${iconSvgs[type]}
            <span>${message}</span>
        </div>
    `;
}

function showOrganizeStatus(message, type) {
    const statusDiv = document.getElementById('organize-status');
    const iconSvgs = {
        success: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zm-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.061L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/></svg>',
        error: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zM5.354 4.646a.5.5 0 1 0-.708.708L7.293 8l-2.647 2.646a.5.5 0 0 0 .708.708L8 8.707l2.646 2.647a.5.5 0 0 0 .708-.708L8.707 8l2.647-2.646a.5.5 0 0 0-.708-.708L8 7.293 5.354 4.646z"/></svg>'
    };
    
    statusDiv.innerHTML = `
        <div class="status-message status-${type}">
            ${iconSvgs[type]}
            <span>${message}</span>
        </div>
    `;
}

function displayDownloadLinks(files) {
    const downloadsDiv = document.getElementById('downloads');
    
    if (files.length === 0) {
        return;
    }
    
    const downloadHtml = `
        <div class="downloads-container">
            <h3 class="downloads-title">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z"/>
                    <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z"/>
                </svg>
                Downloaded Files (${files.length})
            </h3>
            ${files.map(file => `
                <a href="/download/${encodeURIComponent(file)}" class="download-link" download>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" class="download-icon">
                        <path d="M9.293 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.707A1 1 0 0 0 13.707 4L10 .293A1 1 0 0 0 9.293 0zM9.5 3.5v-2l3 3h-2a1 1 0 0 1-1-1z"/>
                    </svg>
                    <span>${file}</span>
                </a>
            `).join('')}
        </div>
    `;
    
    downloadsDiv.innerHTML = downloadHtml;
}

function displayYouTubeMusicAlternatives(data) {
    const statusDiv = document.getElementById('status');
    const downloadsDiv = document.getElementById('downloads');
    
    // Show error message
    showStatus(data.error, 'warning');
    
    // Display track info and alternatives
    const trackInfo = data.spotify_track_info;
    const alternatives = data.youtube_music_alternatives;
    
    const alternativesHtml = `
        <div class="alternatives-container">
            <div class="track-info">
                <h3 class="track-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                        <path d="M11.315 10.014a.5.5 0 0 1-.548.736A4.498 4.498 0 0 1 8 11a4.498 4.498 0 0 1-2.767-.25.5.5 0 1 1 .548-.736A3.498 3.498 0 0 0 8 10.5a3.498 3.498 0 0 0 2.219-.486z"/>
                        <path d="M5.5 7a.5.5 0 0 0-.5-.5h-.5a.5.5 0 0 0 0 1H5a.5.5 0 0 0 .5-.5zM10 6.5a.5.5 0 0 0-.5.5v.5a.5.5 0 0 0 1 0V7a.5.5 0 0 0-.5-.5z"/>
                    </svg>
                    Spotify Track Found: ${trackInfo.title}
                </h3>
                <div class="track-details">
                    <p><strong>Artist:</strong> ${trackInfo.artist}</p>
                    <p><strong>Album:</strong> ${trackInfo.album}</p>
                    ${trackInfo.duration ? `<p><strong>Duration:</strong> ${Math.floor(trackInfo.duration / 60)}:${(trackInfo.duration % 60).toString().padStart(2, '0')}</p>` : ''}
                </div>
            </div>
            
            <div class="alternatives-section">
                <h4 class="alternatives-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                        <path d="m8.93 6.588-2.29.287-.082.38.45.083c.294.07.352.176.288.469l-.738 3.468c-.194.897.105 1.319.808 1.319.545 0 1.178-.252 1.465-.598l.088-.416c-.2.176-.492.246-.686.246-.275 0-.375-.193-.304-.533L8.93 6.588zM9 4.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z"/>
                    </svg>
                    YouTube Music Alternatives (Click to copy)
                </h4>
                <div class="alternatives-list">
                    ${alternatives.map((alt, index) => `
                        <div class="alternative-item" onclick="copyToInput('${alt.url}')">
                            <div class="alternative-info">
                                <div class="alternative-title">${alt.title}</div>
                                <div class="alternative-meta">
                                    <span class="alternative-uploader">${alt.uploader}</span>
                                    ${alt.duration ? `<span class="alternative-duration">${Math.floor(alt.duration / 60)}:${(alt.duration % 60).toString().padStart(2, '0')}</span>` : ''}
                                </div>
                                <div class="alternative-url">${alt.url}</div>
                            </div>
                            <div class="alternative-action">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                    <path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1v-1z"/>
                                    <path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5h3zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3z"/>
                                </svg>
                            </div>
                        </div>
                    `).join('')}
                </div>
                <div class="alternatives-help">
                    <p><strong>Instructions:</strong></p>
                    <ol>
                        <li>Click on any YouTube Music link above to copy it to the input field</li>
                        <li>Click the "Download" button to download from YouTube Music</li>
                        <li>Or manually search on YouTube Music and paste the link</li>
                    </ol>
                </div>
            </div>
        </div>
    `;
    
    downloadsDiv.innerHTML = alternativesHtml;
}

function displayYouTubeMusicLink(data) {
    const statusDiv = document.getElementById('status');
    const downloadsDiv = document.getElementById('downloads');
    
    // Show error message
    showStatus(data.error, 'warning');
    
    // Display track info if available
    const trackInfo = data.spotify_track_info;
    
    // Display the YouTube Music link with instructions
    const linkHtml = `
        <div class="youtube-music-link-container">
            ${trackInfo ? `
            <div class="track-info">
                <h3 class="track-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                        <path d="M11.315 10.014a.5.5 0 0 1-.548.736A4.498 4.498 0 0 1 8 11a4.498 4.498 0 0 1-2.767-.25.5.5 0 1 1 .548-.736A3.498 3.498 0 0 0 8 10.5a3.498 3.498 0 0 0 2.219-.486z"/>
                        <path d="M5.5 7a.5.5 0 0 0-.5-.5h-.5a.5.5 0 0 0 0 1H5a.5.5 0 0 0 .5-.5zM10 6.5a.5.5 0 0 0-.5.5v.5a.5.5 0 0 0 1 0V7a.5.5 0 0 0-.5-.5z"/>
                    </svg>
                    Spotify Track: ${trackInfo.title}
                </h3>
                <div class="track-details">
                    <p><strong>Artist:</strong> ${trackInfo.artist}</p>
                    <p><strong>Album:</strong> ${trackInfo.album}</p>
                </div>
            </div>
            ` : ''}
            
            <div class="youtube-music-info">
                <h3 class="youtube-music-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                        <path d="m8.93 6.588-2.29.287-.082.38.45.083c.294.07.352.176.288.469l-.738 3.468c-.194.897.105 1.319.808 1.319.545 0 1.178-.252 1.465-.598l.088-.416c-.2.176-.492.246-.686.246-.275 0-.375-.193-.304-.533L8.93 6.588zM9 4.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z"/>
                    </svg>
                    YouTube Music Link Found
                </h3>
                <p class="youtube-music-description">
                    SpotDL found the song on YouTube Music but couldn't download it directly. 
                    You need to get the shareable link from YouTube Music for successful download.
                </p>
            </div>
            
            <div class="youtube-music-link-section">
                <div class="youtube-music-link-item">
                    <div class="link-header">
                        <h4>🎵 YouTube Music Link (from SpotDL):</h4>
                    </div>
                    <div class="link-container">
                        <a href="${data.youtube_music_link}" target="_blank" class="youtube-music-link">
                            ${data.youtube_music_link}
                        </a>
                        <button class="copy-link-btn" onclick="copyToClipboard('${data.youtube_music_link}')">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                <path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1v-1z"/>
                                <path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5h3zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3z"/>
                            </svg>
                        </button>
                    </div>
                    <p class="link-note">
                        <strong>Note:</strong> This direct link may not work for downloading. Follow the steps below to get the correct shareable link.
                    </p>
                </div>
            </div>
            
            <div class="instructions-section">
                <h4 class="instructions-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                        <path d="m8.93 6.588-2.29.287-.082.38.45.083c.294.07.352.176.288.469l-.738 3.468c-.194.897.105 1.319.808 1.319.545 0 1.178-.252 1.465-.598l-.088-.416c-.2.176-.492.246-.686.246-.275 0-.375-.193-.304-.533L8.93 6.588zM9 4.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z"/>
                    </svg>
                    How to Get the Correct Link:
                </h4>
                <ol class="instructions-list">
                    ${data.instructions.map(instruction => `<li>${instruction}</li>`).join('')}
                </ol>
                <div class="instructions-note">
                    <p><strong>Why this happens:</strong> ${data.suggestion || 'The shareable link from YouTube Music usually works better than the direct link SpotDL found.'}</p>
                </div>
            </div>
        </div>
    `;
    
    downloadsDiv.innerHTML = linkHtml;
}

function displayManualSearchGuidance(data) {
    const statusDiv = document.getElementById('status');
    const downloadsDiv = document.getElementById('downloads');
    
    // Show error message
    showStatus(data.error, 'warning');
    
    // Display track info and manual search guidance
    const trackInfo = data.spotify_track_info;
    
    const manualSearchHtml = `
        <div class="manual-search-container">
            ${trackInfo ? `
            <div class="track-info">
                <h3 class="track-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                        <path d="M11.315 10.014a.5.5 0 0 1-.548.736A4.498 4.498 0 0 1 8 11a4.498 4.498 0 0 1-2.767-.25.5.5 0 1 1 .548-.736A3.498 3.498 0 0 0 8 10.5a3.498 3.498 0 0 0 2.219-.486z"/>
                        <path d="M5.5 7a.5.5 0 0 0-.5-.5h-.5a.5.5 0 0 0 0 1H5a.5.5 0 0 0 .5-.5zM10 6.5a.5.5 0 0 0-.5.5v.5a.5.5 0 0 0 1 0V7a.5.5 0 0 0-.5-.5z"/>
                    </svg>
                    Spotify Track: ${trackInfo.title}
                </h3>
                <div class="track-details">
                    <p><strong>Artist:</strong> ${trackInfo.artist}</p>
                    <p><strong>Album:</strong> ${trackInfo.album}</p>
                </div>
            </div>
            ` : ''}
            
            <div class="manual-search-info">
                <h3 class="manual-search-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z"/>
                    </svg>
                    Manual Search Required
                </h3>
                <p class="manual-search-description">
                    ${data.suggestion || 'YouTube Music API is temporarily unavailable. Please search manually.'}
                </p>
            </div>
            
            <div class="search-assistance">
                <div class="search-query-section">
                    <h4>🔍 Search Query:</h4>
                    <div class="search-query-container">
                        <input type="text" class="search-query-input" value="${data.search_query || ''}" readonly>
                        <button class="copy-query-btn" onclick="copyToClipboard('${data.search_query || ''}')">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                <path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1v-1z"/>
                                <path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5h3zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3z"/>
                            </svg>
                        </button>
                    </div>
                </div>
                
                <div class="youtube-music-link-section">
                    <h4>🎵 Open YouTube Music:</h4>
                    <a href="${data.youtube_music_url}" target="_blank" class="youtube-music-open-btn">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                            <path d="M8.051 1.999h.089c.822.003 4.987.033 6.11.335a2.01 2.01 0 0 1 1.415 1.42c.101.38.172.883.22 1.402l.01.104.022.26.008.104c.065.914.073 1.77.074 1.957v.075c-.001.194-.01 1.108-.082 2.06l-.008.105-.009.104c-.05.572-.124 1.14-.235 1.558a2.007 2.007 0 0 1-1.415 1.42c-1.16.312-5.569.334-6.18.335h-.142c-.309 0-1.587-.006-2.927-.052l-.17-.006-.087-.004-.171-.007-.171-.007c-1.11-.049-2.167-.128-2.654-.26a2.007 2.007 0 0 1-1.415-1.419c-.111-.417-.185-.986-.235-1.558L.09 9.82l-.008-.104A31.4 31.4 0 0 1 0 7.68v-.123c.002-.215.01-.958.064-1.778l.007-.103.003-.052.008-.104.022-.26.01-.104c.048-.519.119-1.023.22-1.402a2.007 2.007 0 0 1 1.415-1.42c.487-.13 1.544-.21 2.654-.26l.17-.007.172-.006.086-.003.171-.007A99.788 99.788 0 0 1 7.858 2h.193zM6.4 5.209v4.818l4.157-2.408L6.4 5.209z"/>
                        </svg>
                        Open YouTube Music
                    </a>
                </div>
            </div>
            
            <div class="instructions-section">
                <h4 class="instructions-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                        <path d="m8.93 6.588-2.29.287-.082.38.45.083c.294.07.352.176.288.469l-.738 3.468c-.194.897.105 1.319.808 1.319.545 0 1.178-.252 1.465-.598l.088-.416c-.2.176-.492.246-.686.246-.275 0-.375-.193-.304-.533L8.93 6.588zM9 4.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z"/>
                    </svg>
                    Step-by-Step Instructions:
                </h4>
                <ol class="instructions-list">
                    ${data.instructions.map(instruction => `<li>${instruction}</li>`).join('')}
                </ol>
                <div class="instructions-note">
                    <p><strong>Why this happens:</strong> YouTube Music's API structure changes frequently, causing temporary issues with automated tools. Manual search always works and often provides better results.</p>
                </div>
            </div>
        </div>
    `;
    
    downloadsDiv.innerHTML = manualSearchHtml;
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Link copied to clipboard!', 'success');
    }).catch(() => {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showToast('Link copied to clipboard!', 'success');
    });
}

// Function to copy YouTube Music link
function copyYoutubeMusicLink(link) {
  navigator.clipboard.writeText(link).then(() => {
    // Find the copy button and show success feedback
    const copyBtn = document.querySelector('.copy-link-btn');
    const originalHTML = copyBtn.innerHTML;
    
    // Show checkmark
    copyBtn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
        <path d="M10.97 4.97a.235.235 0 0 0-.02.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.061L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-1.071-1.05z"/>
      </svg>
    `;
    
    // Show toast notification
    showToast('YouTube Music link copied to clipboard!', 'success');
    
    // Restore original icon after 2 seconds
    setTimeout(() => {
      copyBtn.innerHTML = originalHTML;
    }, 2000);
  }).catch(err => {
    console.error('Failed to copy link:', err);
    showToast('Failed to copy link. Please copy manually.', 'error');
  });
}

function copyToInput(url) {
    const urlInput = document.getElementById('url');
    urlInput.value = url;
    urlInput.focus();
    
    // Update platform selection
    detectPlatform(url);
    
    showToast('YouTube Music URL copied to input field', 'success');
}
function updateStats() {
    document.getElementById('downloads-count').textContent = AppState.downloads.length;
    document.getElementById('organized-count').textContent = AppState.organized.length;
    
    // Update storage info (mock data for now)
    const downloadSize = AppState.downloads.length * 4.2; // Average 4.2MB per song
    const organizedSize = AppState.organized.length * 4.2;
    
    document.getElementById('downloads-size').textContent = `${downloadSize.toFixed(1)} MB`;
    document.getElementById('organized-size').textContent = `${organizedSize.toFixed(1)} MB`;
}

function loadRecentDownloads() {
    const recentContainer = document.getElementById('recent-downloads');
    const recentDownloads = AppState.downloads.slice(-5).reverse();
    
    if (recentDownloads.length === 0) {
        recentContainer.innerHTML = `
            <div class="empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M14 14V4.5L9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2zM9.5 3A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5v2z"/>
                </svg>
                <p>No downloads yet</p>
            </div>
        `;
        return;
    }
    
    const recentHtml = recentDownloads.map(download => {
        const date = new Date(download.timestamp).toLocaleDateString();
        const fileCount = download.files ? download.files.length : 0;
        return `
            <div class="recent-item">
                <div class="recent-info">
                    <div class="recent-title">${fileCount} file${fileCount !== 1 ? 's' : ''}</div>
                    <div class="recent-date">${date}</div>
                </div>
                <div class="recent-platform">${download.platform}</div>
            </div>
        `;
    }).join('');
    
    recentContainer.innerHTML = recentHtml;
}

function checkSystemStatus() {
    // Check system status by making test requests
    fetch('/download', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ test_ffmpeg: true })
    })
    .then(response => response.json())
    .then(data => {
        const ffmpegStatus = document.getElementById('ffmpeg-status');
        if (data.ffmpeg_working) {
            ffmpegStatus.className = 'status-indicator online';
            ffmpegStatus.title = `FFmpeg working: ${data.ffmpeg_path}`;
        } else {
            ffmpegStatus.className = 'status-indicator offline';
            ffmpegStatus.title = `FFmpeg issue: ${data.ffmpeg_error}`;
        }
    })
    .catch(() => {
        // Set other services to unknown status
        const ffmpegStatus = document.getElementById('ffmpeg-status');
        ffmpegStatus.className = 'status-indicator offline';
        ffmpegStatus.title = 'Unable to check FFmpeg status';
    });
    
    // Set other services to online by default (will be updated by server feedback)
    const spotdlStatus = document.getElementById('spotdl-status');
    const ytdlpStatus = document.getElementById('ytdlp-status');
    
    spotdlStatus.className = 'status-indicator online';
    spotdlStatus.title = 'SpotDL status will be checked on first use';
    
    ytdlpStatus.className = 'status-indicator online';
    ytdlpStatus.title = 'yt-dlp status will be checked on first use';
    
    // Set connection status based on navigator.onLine
    const connectionStatus = document.getElementById('connection-status');
    connectionStatus.className = `status-indicator ${navigator.onLine ? 'online' : 'offline'}`;
    connectionStatus.title = navigator.onLine ? 'Connected to internet' : 'No internet connection';
}

function loadSettings() {
    const defaultSettings = {
        defaultFormat: 'mp3',
        defaultQuality: '320',
        autoOrganize: true,
        createPlaylists: true,
        fetchMetadata: true,
        downloadArtwork: true,
        organizeByAlbum: true
    };
    
    AppState.settings = { ...defaultSettings, ...AppState.settings };
    
    // Apply settings to UI
    Object.keys(AppState.settings).forEach(key => {
        const element = document.getElementById(key.replace(/([A-Z])/g, '-$1').toLowerCase());
        if (element) {
            if (element.type === 'checkbox') {
                element.checked = AppState.settings[key];
            } else {
                element.value = AppState.settings[key];
            }
        }
    });
}

function saveSettings() {
    const settingsForm = document.querySelector('#settings-modal .modal-body');
    const formData = new FormData(settingsForm);
    
    // Update settings object
    for (const [key, value] of formData.entries()) {
        AppState.settings[key] = value;
    }
    
    // Handle checkboxes separately
    const checkboxes = settingsForm.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
        AppState.settings[checkbox.id] = checkbox.checked;
    });
    
    localStorage.setItem('settings', JSON.stringify(AppState.settings));
    closeModal('settings-modal');
    showToast('Settings saved successfully', 'success');
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.add('active');
    
    // Load modal-specific content
    if (modalId === 'history-modal') {
        loadHistoryModal();
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('active');
}

function loadHistoryModal() {
    const historyList = document.getElementById('history-list');
    
    if (AppState.downloads.length === 0) {
        historyList.innerHTML = `
            <div class="empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2v1z"/>
                    <path d="M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466z"/>
                </svg>
                <p>No download history available</p>
            </div>
        `;
        return;
    }
    
    const historyHtml = AppState.downloads.reverse().map(download => {
        const date = new Date(download.timestamp).toLocaleString();
        const fileCount = download.files ? download.files.length : 0;
        return `
            <div class="history-item">
                <div class="history-info">
                    <div class="history-url">${download.url}</div>
                    <div class="history-meta">
                        <span>${fileCount} file${fileCount !== 1 ? 's' : ''}</span>
                        <span>•</span>
                        <span>${download.platform}</span>
                        <span>•</span>
                        <span>${date}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    historyList.innerHTML = historyHtml;
}

function showQueue() {
    if (AppState.queue.length === 0) {
        showToast('Queue is empty', 'info');
        return;
    }
    
    const queueInfo = AppState.queue.map(item => `${item.status}: ${item.url}`).join('\n');
    alert(`Queue Status:\n\n${queueInfo}`);
}

function showAnalytics() {
    const totalDownloads = AppState.downloads.length;
    const totalOrganized = AppState.organized.length;
    const platforms = AppState.downloads.reduce((acc, download) => {
        acc[download.platform] = (acc[download.platform] || 0) + 1;
        return acc;
    }, {});
    
    const platformStats = Object.entries(platforms)
        .map(([platform, count]) => `${platform}: ${count}`)
        .join('\n');
    
    alert(`Analytics:\n\nTotal Downloads: ${totalDownloads}\nTotal Organized: ${totalOrganized}\n\nPlatform Breakdown:\n${platformStats}`);
}

function showHelp() {
    const helpContent = `
Music Downloader & Organizer Help

SUPPORTED PLATFORMS:
• Spotify: Tracks, albums, and playlists
• YouTube: Videos and playlists  
• YouTube Music: Tracks, albums, and playlists

KEYBOARD SHORTCUTS:
• Ctrl/Cmd + Enter: Start download
• Escape: Clear URL input
• Ctrl/Cmd + B: Open batch download
• Ctrl/Cmd + H: Open history

FEATURES:
• Batch downloading from multiple URLs
• Automatic metadata fetching and organization
• High-quality album artwork download
• Download history and analytics
• Customizable settings and preferences

TIPS:
• Use Auto mode for automatic platform detection
• Enable auto-organize for seamless workflow
• Check system status in the sidebar
• Use batch download for multiple URLs
    `;
    
    alert(helpContent);
}

function showToast(message, type = 'info') {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <span>${message}</span>
            <button class="toast-close">×</button>
        </div>
    `;
    
    // Add to page
    document.body.appendChild(toast);
    
    // Show toast
    setTimeout(() => toast.classList.add('show'), 100);
    
    // Auto remove
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => document.body.removeChild(toast), 300);
    }, 3000);
    
    // Manual close
    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.classList.remove('show');
        setTimeout(() => document.body.removeChild(toast), 300);
    });
}

function handleKeyboardShortcuts(e) {
    // Ctrl/Cmd + Enter to download
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        const downloadForm = document.getElementById('download-form');
        downloadForm.dispatchEvent(new Event('submit'));
    }
    
    // Escape to clear URL
    if (e.key === 'Escape') {
        clearUrl();
        closeModal('batch-modal');
        closeModal('history-modal');
        closeModal('settings-modal');
    }
    
    // Ctrl/Cmd + B for batch download
    if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault();
        openModal('batch-modal');
    }
    
    // Ctrl/Cmd + H for history
    if ((e.ctrlKey || e.metaKey) && e.key === 'h') {
        e.preventDefault();
        openModal('history-modal');
    }
}

// Connection status monitoring
window.addEventListener('online', () => {
    document.getElementById('connection-status').className = 'status-indicator online';
    showToast('Connection restored', 'success');
});

window.addEventListener('offline', () => {
    document.getElementById('connection-status').className = 'status-indicator offline';
    showToast('Connection lost', 'error');
});

// Add CSS for toast notifications
const toastStyles = `
.toast {
    position: fixed;
    top: 20px;
    right: 20px;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow-lg);
    z-index: 1001;
    transform: translateX(100%);
    transition: transform 0.3s ease;
    max-width: 400px;
}

.toast.show {
    transform: translateX(0);
}

.toast-content {
    padding: 1rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
}

.toast-close {
    background: none;
    border: none;
    font-size: 1.25rem;
    cursor: pointer;
    color: var(--text-muted);
    padding: 0;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.toast-close:hover {
    color: var(--text-primary);
}

.toast-success {
    border-left: 4px solid var(--success);
}

.toast-error {
    border-left: 4px solid var(--error);
}

.toast-warning {
    border-left: 4px solid var(--warning);
}

.toast-info {
    border-left: 4px solid var(--accent-primary);
}

.recent-item, .history-item {
    padding: 0.75rem;
    border-bottom: 1px solid var(--border);
    font-size: 0.875rem;
}

.recent-item:last-child, .history-item:last-child {
    border-bottom: none;
}

.recent-info, .history-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.recent-title, .history-url {
    font-weight: 500;
    color: var(--text-primary);
}

.recent-date, .history-meta {
    color: var(--text-muted);
    font-size: 0.75rem;
}

.recent-platform {
    background: var(--accent-primary);
    color: var(--text-inverse);
    padding: 0.25rem 0.5rem;
    border-radius: 4px;
    font-size: 0.75rem;
    font-weight: 500;
}

.animate-spin {
    animation: spin 1s linear infinite;
}

@keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
}
`;

// Inject toast styles
const styleSheet = document.createElement('style');
styleSheet.textContent = toastStyles;
document.head.appendChild(styleSheet);