/**
 * GitHub Activity Widget - Enhanced
 * Displays comprehensive GitHub activity: releases, PRs, active projects, contributions
 *
 * Features:
 * - Recent releases from own repositories
 * - Pull requests to external repositories
 * - Active projects with high commit activity
 * - Filterable activity types
 * - Rate limiting handling
 * - i18n support
 */

class GitHubActivity {
    constructor(username = 'FaserF', config = {}) {
        this.username = username;
        this.config = {
            maxReleases: 5,
            maxPRs: 5,
            maxActiveProjects: 3,
            commitThreshold: 5,
            releaseDays: 30,
            activityDays: 7,
            ...config
        };
        this.state = {
            releases: [],
            pullRequests: [],
            activeProjects: [],
            loading: false,
            error: null
        };
        this.apiService = window.githubAPIService || new GitHubAPIService(username);
        this.init();
    }

    async init() {
        const containerEl = document.getElementById('github-activity');
        if (!containerEl) {
            console.warn('GitHub Activity container not found');
            return;
        }
        await this.loadActivity();
    }

    async loadActivity() {
        const containerEl = document.getElementById('github-activity');
        if (!containerEl) return;

        this.setState({ loading: true, error: null });
        this.renderLoading(containerEl);

        try {
            await Promise.all([
                this.loadRecentReleases(),
                this.loadExternalPullRequests(),
                this.loadActiveProjects()
            ]);

            this.setState({ loading: false });
            this.renderActivity(containerEl);
        } catch (error) {
            console.error('Error loading GitHub activity:', error);
            this.setState({ loading: false, error });
            this.renderError(containerEl, error);
        }
    }

    setState(updates) {
        this.state = { ...this.state, ...updates };
    }

    async loadRecentReleases() {
        const cutoffDate = this.getDateDaysAgo(this.config.releaseDays);
        const repos = await this.getUserRepositories();

        if (!repos || repos.length === 0) {
            this.state.releases = [];
            return;
        }

        // Use batch API call for better efficiency
        const repoFullNames = repos
            .filter(repo => !repo.fork)
            .slice(0, 20)
            .map(repo => repo.full_name);

        const releasesMap = await this.apiService.batchGetReleases(repoFullNames, 5);

        const allReleases = [];
        repos
            .filter(repo => !repo.fork && repoFullNames.includes(repo.full_name))
            .forEach(repo => {
                const releases = releasesMap.get(repo.full_name) || [];
                releases
                    .filter(release => release.published_at && new Date(release.published_at) >= cutoffDate)
                    .forEach(release => {
                        allReleases.push({
                            ...release,
                            repo: repo.name,
                            repoUrl: repo.html_url,
                            repoDescription: repo.description,
                            repoFullName: repo.full_name
                        });
                    });
            });

        this.state.releases = allReleases
            .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))
            .slice(0, this.config.maxReleases);
    }

    async loadExternalPullRequests() {
        const cutoffDate = this.getDateDaysAgo(this.config.releaseDays);

        // Search for PRs created by user in external repositories
        const query = `author:${this.username} type:pr created:>=${this.formatDateForAPI(cutoffDate)}`;

        try {
            const searchResults = await this.apiService.searchPullRequests(query, 'created', 'desc', 30);

            if (!searchResults || !searchResults.items) {
                this.state.pullRequests = [];
                return;
            }

            // Filter out PRs from own repositories
            const ownRepos = new Set((await this.getUserRepositories()).map(r => r.full_name.toLowerCase()));

            this.state.pullRequests = searchResults.items
                .filter(pr => {
                    const repoFullName = pr.repository_url.replace('https://api.github.com/repos/', '').toLowerCase();
                    return !ownRepos.has(repoFullName);
                })
                .slice(0, this.config.maxPRs)
                .map(pr => ({
                    id: pr.id,
                    number: pr.number,
                    title: pr.title,
                    body: pr.body,
                    state: pr.state,
                    url: pr.html_url,
                    createdAt: pr.created_at,
                    updatedAt: pr.updated_at,
                    repoName: pr.repository_url.replace('https://api.github.com/repos/', '').split('/')[1],
                    repoOwner: pr.repository_url.replace('https://api.github.com/repos/', '').split('/')[0],
                    repoUrl: pr.html_url.split('/pull')[0],
                    repoFullName: pr.repository_url.replace('https://api.github.com/repos/', '')
                }));
        } catch (error) {
            console.warn('Failed to load external PRs:', error);
            this.state.pullRequests = [];
        }
    }

    async loadActiveProjects() {
        const cutoffDate = this.getDateDaysAgo(this.config.activityDays);
        const repos = await this.getUserRepositories();

        if (!repos || repos.length === 0) {
            this.state.activeProjects = [];
            return;
        }

        // Use batch API calls for better efficiency
        const repoFullNames = repos
            .filter(repo => !repo.fork)
            .slice(0, 20)
            .map(repo => repo.full_name);

        const [commitsMap, releasesMap] = await Promise.all([
            this.apiService.batchGetCommits(repoFullNames, cutoffDate, 100),
            this.apiService.batchGetReleases(repoFullNames, 1)
        ]);

        const activities = repos
            .filter(repo => !repo.fork && repoFullNames.includes(repo.full_name))
            .map(repo => {
                const commits = commitsMap.get(repo.full_name) || [];
                const releases = releasesMap.get(repo.full_name) || [];

                const commitCount = Array.isArray(commits) ? commits.length : 0;
                if (commitCount < this.config.commitThreshold) return null;

                return {
                    repo: repo.name,
                    repoUrl: repo.html_url,
                    repoDescription: repo.description,
                    commitCount,
                    lastCommit: commits[0]?.commit?.author?.date || repo.updated_at,
                    hasReleases: Array.isArray(releases) && releases.length > 0,
                    language: repo.language,
                    stars: repo.stargazers_count || 0,
                    forks: repo.forks_count || 0
                };
            })
            .filter(Boolean)
            .sort((a, b) => {
                if (a.hasReleases !== b.hasReleases) {
                    return a.hasReleases ? 1 : -1;
                }
                return b.commitCount - a.commitCount;
            });

        this.state.activeProjects = activities.slice(0, this.config.maxActiveProjects);
    }

    async getUserRepositories() {
        try {
            return await this.apiService.getUserRepositories();
        } catch (error) {
            console.warn('Failed to load user repositories:', error);
            return [];
        }
    }

    getDateDaysAgo(days) {
        const date = new Date();
        date.setDate(date.getDate() - days);
        return date;
    }

    formatDateForAPI(date) {
        return date.toISOString().split('T')[0];
    }

    renderLoading(containerEl) {
        return window.GitHubActivityRender?.renderLoading.call(this, containerEl);
    }
    renderError(containerEl, error) {
        return window.GitHubActivityRender?.renderError.call(this, containerEl, error);
    }
    renderActivity(containerEl) {
        return window.GitHubActivityRender?.renderActivity.call(this, containerEl);
    }
    createSection(type, items) {
        return window.GitHubActivityRender?.createSection.call(this, type, items);
    }
    createReleaseCard(release) {
        return window.GitHubActivityRender?.createReleaseCard.call(this, release);
    }
    createPRCard(pr) {
        return window.GitHubActivityRender?.createPRCard.call(this, pr);
    }
    createActiveProjectCard(project) {
        return window.GitHubActivityRender?.createActiveProjectCard.call(this, project);
    }
    getLocale() {
        if (window.i18n?.currentLang) {
            return window.i18n.currentLang === 'de' ? 'de-DE' : 'en-US';
        }
        return navigator.language || 'en-US';
    }

    t(key, fallback = '') {
        if (window.i18n?.t) {
            const translation = window.i18n.t(key);
            if (translation && translation !== key) {
                return translation;
            }
        }
        return fallback || key;
    }

    applyI18n() {
        if (window.i18n?.applyTranslations) {
            window.i18n.applyTranslations();
        }
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize when DOM is ready
(function() {
    const init = () => {
        const containerEl = document.getElementById('github-activity');
        if (!containerEl) {
            console.warn('GitHub Activity container not found, retrying...');
            setTimeout(init, 500);
            return;
        }

        if (typeof window.githubActivity === 'undefined') {
            window.githubActivity = new GitHubActivity('FaserF');
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(init, 100);
        });
    } else {
        setTimeout(init, 100);
    }
})();
