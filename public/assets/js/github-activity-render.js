/**
 * GitHub Activity Renderer (split from github-activity.js to keep modules <= 500 lines)
 */
window.GitHubActivityRender = (class GitHubActivityRender {
    renderLoading(containerEl) {
        containerEl.innerHTML = `
            <div class="github-activity__loading">
                ${window.fabIcon ? window.fabIcon("bx-loader-alt", "bx-spin") : ""}
                <p data-i18n="github.activity.loading">${this.t('github.activity.loading', 'Loading activities...')}</p>
            </div>
        `;
        this.applyI18n();
    }

    renderError(containerEl, error) {
        const message = error?.message || this.t('github.activity.error', 'Error loading activities.');
        containerEl.innerHTML = `
            <div class="github-activity__error">
                ${window.fabIcon ? window.fabIcon("bx-error-circle", "") : ""}
                <p>${this.escapeHtml(message)}</p>
            </div>
        `;
    }

    renderActivity(containerEl) {
        const { releases, pullRequests, activeProjects } = this.state;
        const hasContent = releases.length > 0 || pullRequests.length > 0 || activeProjects.length > 0;

        if (!hasContent) {
            containerEl.innerHTML = `
                <div class="github-activity__empty">
                    ${window.fabIcon ? window.fabIcon("bx-info-circle", "") : ""}
                    <p data-i18n="github.activity.empty">${this.t('github.activity.empty', 'No current activities')}</p>
                </div>
            `;
            this.applyI18n();
            return;
        }

        const sections = [];

        if (releases.length > 0) {
            sections.push(this.createSection('releases', releases));
        }

        if (pullRequests.length > 0) {
            sections.push(this.createSection('pullRequests', pullRequests));
        }

        if (activeProjects.length > 0) {
            sections.push(this.createSection('activeProjects', activeProjects));
        }

        containerEl.innerHTML = `
            <div class="github-activity__content">
                ${sections.join('')}
            </div>
        `;

        this.applyI18n();
    }

    createSection(type, items) {
        const config = {
            releases: {
                title: 'github.activity.recentReleases',
                titleFallback: 'Recent Releases',
                icon: 'bx-gift',
                description: null
            },
            pullRequests: {
                title: 'github.activity.externalPRs',
                titleFallback: 'External Contributions',
                icon: 'bx-git-pull-request',
                description: 'github.activity.externalPRsDescription'
            },
            activeProjects: {
                title: 'github.activity.activeProjects',
                titleFallback: 'Active Projects',
                icon: 'bx-code-alt',
                description: 'github.activity.activeDescription'
            }
        };

        const sectionConfig = config[type];
        const cards = items.map(item => {
            switch (type) {
                case 'releases': return this.createReleaseCard(item);
                case 'pullRequests': return this.createPRCard(item);
                case 'activeProjects': return this.createActiveProjectCard(item);
                default: return '';
            }
        }).join('');

        return `
            <div class="github-activity__section" data-section="${type}">
                <h3 class="github-activity__section-title">
                    ${window.fabIcon ? window.fabIcon(sectionConfig.icon) : ""}
                    <span data-i18n="${sectionConfig.title}">${this.t(sectionConfig.title, sectionConfig.titleFallback)}</span>
                </h3>
                ${sectionConfig.description ? `
                    <p class="github-activity__section-description" data-i18n="${sectionConfig.description}">
                        ${this.t(sectionConfig.description, sectionConfig.description === 'github.activity.externalPRsDescription' ? 'Pull requests to other developers\' projects - open source contributions.' : 'Projects with many commits - possibly a new release soon!')}
                    </p>
                ` : ''}
                <div class="github-activity__items">
                    ${cards}
                </div>
            </div>
        `;
    }

    createReleaseCard(release) {
        const locale = this.getLocale();
        const date = new Date(release.published_at).toLocaleDateString(locale, {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });

        const isPrerelease = release.prerelease;
        const releaseType = isPrerelease
            ? this.t('github.activity.prerelease', 'Pre-Release')
            : this.t('github.activity.release', 'Release');

        const description = release.body
            ? this.escapeHtml(release.body.substring(0, 150) + (release.body.length > 150 ? '...' : ''))
            : this.escapeHtml(release.repoDescription || '');

        return `
            <div class="github-activity-card github-activity-card--release ${isPrerelease ? 'github-activity-card--prerelease' : ''}">
                <div class="github-activity-card__header">
                    <a href="${release.html_url}" target="_blank" rel="noopener noreferrer" class="github-activity-card__title">
                        ${window.fabIcon ? window.fabIcon("bx-gift", "") : ""}
                        ${this.escapeHtml(release.repo)} ${this.escapeHtml(release.tag_name)}
                    </a>
                    <span class="github-activity-card__badge ${isPrerelease ? 'github-activity-card__badge--prerelease' : ''}">
                        ${releaseType}
                    </span>
                </div>
                <p class="github-activity-card__description">${description}</p>
                <div class="github-activity-card__meta">
                    <span class="github-activity-card__date">
                        ${window.fabIcon ? window.fabIcon("bx-calendar", "") : ""}
                        ${date}
                    </span>
                    <a href="${release.repoUrl}" target="_blank" rel="noopener noreferrer" class="github-activity-card__link">
                        ${window.fabIcon ? window.fabIcon("bx-link-external", "") : ""}
                        ${this.t('github.activity.viewRepo', 'Repository')}
                    </a>
                </div>
            </div>
        `;
    }

    createPRCard(pr) {
        const locale = this.getLocale();
        const date = new Date(pr.createdAt).toLocaleDateString(locale, {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });

        const description = pr.body
            ? this.escapeHtml(pr.body.substring(0, 120) + (pr.body.length > 120 ? '...' : ''))
            : '';

        return `
            <div class="github-activity-card github-activity-card--pr">
                <div class="github-activity-card__header">
                    <a href="${pr.url}" target="_blank" rel="noopener noreferrer" class="github-activity-card__title">
                        ${window.fabIcon ? window.fabIcon("bx-git-pull-request", "") : ""}
                        ${this.escapeHtml(pr.repoOwner)}/${this.escapeHtml(pr.repoName)} #${pr.number}
                    </a>
                    <span class="github-activity-card__badge github-activity-card__badge--${pr.state}">
                        ${pr.state === 'open' ? this.t('github.activity.prOpen', 'Open') : this.t('github.activity.prClosed', 'Closed')}
                    </span>
                </div>
                <p class="github-activity-card__title-secondary">${this.escapeHtml(pr.title)}</p>
                ${description ? `<p class="github-activity-card__description">${description}</p>` : ''}
                <div class="github-activity-card__meta">
                    <span class="github-activity-card__date">
                        ${window.fabIcon ? window.fabIcon("bx-calendar", "") : ""}
                        ${date}
                    </span>
                    <a href="${pr.repoUrl}" target="_blank" rel="noopener noreferrer" class="github-activity-card__link">
                        ${window.fabIcon ? window.fabIcon("bx-link-external", "") : ""}
                        ${this.t('github.activity.viewRepo', 'Repository')}
                    </a>
                </div>
            </div>
        `;
    }

    createActiveProjectCard(project) {
        const locale = this.getLocale();
        const date = new Date(project.lastCommit).toLocaleDateString(locale, {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });

        const potentialRelease = !project.hasReleases
            ? `<span class="github-activity-card__badge github-activity-card__badge--potential">
                ${this.t('github.activity.potentialRelease', 'Potential first release')}
            </span>`
            : '';

        return `
            <div class="github-activity-card github-activity-card--active">
                <div class="github-activity-card__header">
                    <a href="${project.repoUrl}" target="_blank" rel="noopener noreferrer" class="github-activity-card__title">
                        ${window.fabIcon ? window.fabIcon("bx-code-alt", "") : ""}
                        ${this.escapeHtml(project.repo)}
                    </a>
                    ${potentialRelease}
                </div>
                <p class="github-activity-card__description">${this.escapeHtml(project.repoDescription || '')}</p>
                <div class="github-activity-card__meta">
                    <span class="github-activity-card__stats">
                        ${window.fabIcon ? window.fabIcon("bx-git-commit", "") : ""}
                        ${project.commitCount} ${this.t('github.activity.commits', 'commits')} (${this.config.activityDays} ${this.t('github.activity.days', 'days')})
                    </span>
                    <span class="github-activity-card__date">
                        ${window.fabIcon ? window.fabIcon("bx-time-five", "") : ""}
                        ${date}
                    </span>
                </div>
                ${project.language ? `
                    <div class="github-activity-card__footer">
                        <span class="github-activity-card__language">
                            ${window.fabIcon ? window.fabIcon("bx-code-curly", "") : ""}
                            ${this.escapeHtml(project.language)}
                        </span>
                        ${project.stars > 0 ? `
                            <span class="github-activity-card__stats-small">
                                ${window.fabIcon ? window.fabIcon("bx-star", "") : ""} ${project.stars}
                            </span>
                        ` : ''}
                    </div>
                ` : ''}
            </div>
        `;
    }

}).prototype;
