/**
 * GitHub Projects Widget
 * Dynamically loads and displays GitHub repositories
 * Uses centralized GitHubAPIService for optimized API calls
 */

class GitHubWidget {
    constructor(username = 'FaserF') {
        this.username = username;
        this.repos = [];
        this.filteredRepos = [];
        this.currentFilter = 'all';
        this.searchTerm = '';
        this.apiService = window.githubAPIService || new GitHubAPIService(username);
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadRepositories();
    }

    setupEventListeners() {
        // Search input
        const searchInput = document.getElementById('github-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchTerm = e.target.value.toLowerCase();
                this.filterRepositories();
            });
        }

        // Filter buttons
        const filterButtons = document.querySelectorAll('.github-filter-btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                filterButtons.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.filterRepositories();
            });
        });
    }

    async loadRepositories() {
        const loadingEl = document.getElementById('github-loading');
        const errorEl = document.getElementById('github-error');
        const gridEl = document.getElementById('github-projects-grid');

        try {
            loadingEl.style.display = 'flex';
            errorEl.style.display = 'none';

            // Use centralized API service with caching
            const data = await this.apiService.getUserRepositories();

            // Filter out forks and sort by updated date
            this.repos = data
                .filter(repo => !repo.fork)
                .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

            this.filteredRepos = [...this.repos];
            this.renderRepositories();

            loadingEl.style.display = 'none';
        } catch (error) {
            console.error('Error loading GitHub repositories:', error);
            loadingEl.style.display = 'none';
            errorEl.style.display = 'flex';

            // Update error message if available
            const errorText = errorEl.querySelector('p');
            if (errorText && error.message) {
                errorText.textContent = error.message;
            }
        }
    }

    filterRepositories() {
        let filtered = [...this.repos];

        // Apply search filter
        if (this.searchTerm) {
            filtered = filtered.filter(repo =>
                repo.name.toLowerCase().includes(this.searchTerm) ||
                (repo.description && repo.description.toLowerCase().includes(this.searchTerm)) ||
                (repo.language && repo.language.toLowerCase().includes(this.searchTerm))
            );
        }

        // Apply sort filter
        switch (this.currentFilter) {
            case 'language':
                filtered.sort((a, b) => {
                    const langA = a.language || 'Other';
                    const langB = b.language || 'Other';
                    return langA.localeCompare(langB);
                });
                break;
            case 'updated':
                filtered.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
                break;
            default:
                // Already sorted by updated
                break;
        }

        this.filteredRepos = filtered;
        this.renderRepositories();
    }

    renderRepositories() {
        const gridEl = document.getElementById('github-projects-grid');
        if (!gridEl) return;

        if (this.filteredRepos.length === 0) {
            gridEl.innerHTML = `
                <div class="github-project__empty">
                    ${window.fabIcon ? window.fabIcon("bx-search-alt-2", "") : ""}
                    <p data-i18n="github.noResults">Keine Projekte gefunden</p>
                </div>
            `;
            // Apply i18n if available
            if (window.i18n) {
                window.i18n.applyTranslations();
            }
            return;
        }

        gridEl.innerHTML = this.filteredRepos.map(repo => this.createRepoCard(repo)).join('');
    }

    createRepoCard(repo) {
        const language = repo.language || 'Other';

        // Get locale from i18n system or fallback to navigator.language
        const getLocale = () => {
            if (window.i18n && window.i18n.currentLang) {
                return window.i18n.currentLang === 'de' ? 'de-DE' : 'en-US';
            }
            return navigator.language || 'en-US';
        };
        const locale = getLocale();

        // Get translations from i18n system
        const getTranslation = (key, fallback) => {
            if (window.i18n && window.i18n.t) {
                const translation = window.i18n.t(key);
                if (translation && translation !== key) {
                    return translation;
                }
            }
            return fallback;
        };

        const description = repo.description || getTranslation('github.noDescription', 'No description available');
        const updatedLabel = getTranslation('github.updated', 'Updated:');
        const updatedDate = new Date(repo.updated_at).toLocaleDateString(locale, {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
        const stars = repo.stargazers_count || 0;
        const forks = repo.forks_count || 0;

        // Get semantic language token color (zero hardcoded hexes)
        const languageColors = {
            'Python': 'var(--faserf-info)',
            'JavaScript': 'var(--faserf-warn)',
            'TypeScript': 'var(--faserf-accent)',
            'HTML': 'var(--faserf-err)',
            'CSS': 'var(--faserf-info)',
            'Shell': 'var(--faserf-ok)',
            'PowerShell': 'var(--faserf-accent-text)',
            'Dockerfile': 'var(--faserf-text-muted)',
            'Other': 'var(--faserf-text-subtle)'
        };
        const langColor = languageColors[language] || languageColors['Other'];

        return `
            <div class="github-project-card">
                <div class="github-project-card__header">
                    <a href="${repo.html_url}" target="_blank" class="github-project-card__title">
                        ${window.fabIcon ? window.fabIcon("bx-code-alt", "") : ""}
                        ${this.escapeHtml(repo.name)}
                    </a>
                    ${repo.private ? '<span class="github-project-card__private">Private</span>' : ''}
                </div>
                <p class="github-project-card__description">${this.escapeHtml(description)}</p>
                <div class="github-project-card__meta">
                    <span class="github-project-card__language" style="--lang-color: ${langColor}">
                        <span class="github-project-card__language-dot"></span>
                        ${this.escapeHtml(language)}
                    </span>
                    <span class="github-project-card__stats">
                        ${window.fabIcon ? window.fabIcon("bx-star", "") : ""} ${stars}
                        ${window.fabIcon ? window.fabIcon("bx-git-branch", "") : ""} ${forks}
                    </span>
                </div>
                <div class="github-project-card__footer">
                    <span class="github-project-card__updated">
                        ${window.fabIcon ? window.fabIcon("bx-time-five", "") : ""}
                        ${updatedLabel} ${updatedDate}
                    </span>
                    <a href="${repo.html_url}" target="_blank" class="github-project-card__link">
                        ${window.fabIcon ? window.fabIcon("bx-link-external", "") : ""}
                    </a>
                </div>
            </div>
        `;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.githubWidget = new GitHubWidget('FaserF');
    });
} else {
    window.githubWidget = new GitHubWidget('FaserF');
}
