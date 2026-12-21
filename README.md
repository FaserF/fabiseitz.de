<!-- readme:header-start -->
<!-- ha-marketplace:exclude-start -->
<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=ff5d01&height=200&section=header&text=fabiseitz.de&fontSize=44&fontColor=ffffff&fontAlignY=40&desc=Personal%20website%20of%20Fabian%20Seitz%20%28FaserF%29%20%E2%80%94%20built%20with%20Astro%2C%20%40faserf/astro-ui%2C%20and%20a%20d...&descAlignY=68&descSize=18" alt="fabiseitz.de Banner" width="100%">
</p>
<!-- ha-marketplace:exclude-end -->

# fabiseitz.de

<!-- ha-marketplace:exclude-start -->
[![CI](https://github.com/FaserF/fabiseitz/actions/workflows/ci.yml/badge.svg)](https://github.com/FaserF/fabiseitz/actions/workflows/ci.yml)
[![GitHub Release](https://img.shields.io/github/v/release/FaserF/fabiseitz?style=flat-square)](https://github.com/FaserF/fabiseitz/releases)
[![License](https://img.shields.io/github/license/FaserF/fabiseitz.svg?style=flat-square)](LICENSE)
[![Hermes Agent](https://img.shields.io/badge/managed_by-Hermes_Fleet_AI-blue.svg)](https://github.com/apps/faserf-hermes-agent)
[![Documentation](https://img.shields.io/badge/docs-All_HA_Projects-blue.svg?style=flat-square)](https://fabiseitz.de/ha)
<!-- ha-marketplace:exclude-end -->

Personal website of Fabian Seitz (FaserF) â€” built with Astro, @faserf/astro-ui, and a dynamic Home Assistant Integrations & Add-ons catalog (/ha).

## ðŸ§­ Quick Links

| | | | |
| :--- | :--- | :--- | :--- |
| [ðŸ“– Docs](https://fabiseitz.de/ha) | [âœ¨ Features](#-features) | [ðŸ“¦ Installation](#-installation) | [ðŸ› Issues](https://github.com/FaserF/fabiseitz/issues) |
| [ðŸ›¡ï¸ Security](SECURITY.md) | [ðŸ¤ Contributing](#-contributing) | [â¤ï¸ Support](#-support-this-project) | [ðŸ“„ License](#-license) |
<!-- readme:header-end -->

<!-- readme:custom-start -->
Personal website and portfolio of Fabian Seitz (FaserF) - IT Administrator, Developer & Automation Expert.

## ðŸŒ Live Website

Visit the website at: [https://fabiseitz.de](https://fabiseitz.de)

## âœ¨ Features

- **Multilingual Support (i18n)**: Full German (DE) and English (EN) support with dynamic language switching
- **Dark Mode**: Modern dark mode with smooth transitions
- **Responsive Design**: Fully responsive layout for all device sizes
- **Dynamic GitHub Integration**:
  - Live GitHub projects widget with filtering and search
  - Activity widget showing recent releases, active projects, and external PRs
  - **Optimized API Usage**: Centralized GitHub API service with persistent caching to minimize rate limits
- **Modern UI/UX**: Clean, professional design with glassmorphism effects and premium animations
- **PWA Ready**: Progressive Web App support with service worker
- **SEO Optimized**: Meta tags, Open Graph, and Twitter Card support
- **No-Cookie Banner**: Humorous banner explaining the cookie-free experience
- **Multiple Subpages**:
  - CV page with professional experience timeline
  - VHS (Adult Education) page with booking system
  - Profiles page with Steam and Instagram widgets
  - FaserF nickname story page
  - Legal pages (Impressum, DatenschutzerklÃ¤rung)
- **Telegram Communities**: Section showcasing Telegram groups and channels
- **Contact Form**: With Cloudflare Turnstile bot protection

## ðŸ› ï¸ Technologies

- **HTML5**: Semantic markup
- **CSS3**: Modern CSS with variables, flexbox, and grid
- **JavaScript (ES6+)**: Vanilla JavaScript for all functionality
- **Boxicons**: Icon library
- **ScrollReveal**: Scroll animations
- **GitHub API**: Dynamic project fetching with optimized caching
- **Cloudflare Turnstile**: Bot protection for contact form
- **LocalStorage**: Persistent caching for API responses

## ðŸ“ Project Structure

```text
fabiseitz.de/
â”œâ”€â”€ assets/
â”‚   â”œâ”€â”€ css/
â”‚   â”‚   â””â”€â”€ styles.css          # Main stylesheet
â”‚   â”œâ”€â”€ i18n/
â”‚   â”‚   â”œâ”€â”€ de.json             # German translations
â”‚   â”‚   â””â”€â”€ en.json             # English translations
â”‚   â”œâ”€â”€ img/                     # Images and favicons
â”‚   â””â”€â”€ js/
â”‚       â”œâ”€â”€ i18n.js                  # Internationalization module
â”‚       â”œâ”€â”€ github-api-service.js    # Centralized GitHub API service with caching
â”‚       â”œâ”€â”€ github-widget.js         # GitHub projects widget
â”‚       â”œâ”€â”€ github-activity.js       # GitHub activity widget
â”‚       â”œâ”€â”€ main.js                  # Main JavaScript
â”‚       â”œâ”€â”€ no-cookie-banner.js      # No-cookie banner functionality
â”‚       â”œâ”€â”€ vhs-booking.js           # VHS booking form handler
â”‚       â””â”€â”€ serviceWorker.js         # PWA service worker
â”œâ”€â”€ index.html                       # Main page
â”œâ”€â”€ cv.html                          # CV/Resume page
â”œâ”€â”€ vhs.html                          # VHS (Adult Education) page
â”œâ”€â”€ faserf.html                      # FaserF nickname story page
â”œâ”€â”€ profiles.html                    # Social profiles page
â”œâ”€â”€ impressum.html                   # Legal imprint page
â”œâ”€â”€ datenschutzerklaerung.html       # Privacy policy page
â”œâ”€â”€ package.json                     # npm configuration
â”œâ”€â”€ site.webmanifest                 # PWA manifest
â””â”€â”€ README.md                        # This file
```text

## ðŸš€ Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone the repository:

```bash
git clone https://github.com/FaserF/fabiseitz.de.git
cd fabiseitz.de
```text

2. Install dependencies:

```bash
npm install
```text

3. Run tests:

```bash
npm test
```text

### Development

The website is a static site that can be served with any web server. For local development:

1. **Using Python**:

```bash
python -m http.server 8000
```text

2. **Using Node.js** (with http-server):

```bash
npx http-server -p 8000
```text

3. **Using VS Code Live Server**: Open the project in VS Code and use the Live Server extension

Then open `http://localhost:8000` in your browser.

**Note**: Some features (like i18n JSON loading and GitHub API) require HTTP/HTTPS and won't work with `file://` protocol.

## ðŸ§ª Testing

The project includes automated tests:

- **i18n Tests**: Validates translation files and checks for missing keys
- **Lint Tests**: Checks for common HTML/CSS/JS issues

Run all tests:

```bash
npm test
```text

Run specific tests:

```bash
npm run test:i18n  # i18n tests only
npm run lint       # lint tests only
```text

## ðŸ“ Adding Translations

1. Edit the translation files in `assets/i18n/`:
   - `de.json` for German
   - `en.json` for English

2. Use the same key structure in both files:

```json
{
  "section": {
    "key": "Translation text"
  }
}
```text

3. Add `data-i18n="section.key"` attribute to HTML elements

4. Run i18n tests to ensure consistency:

```bash
npm run test:i18n
```text

## ðŸŽ¨ Customization

### Colors and Theme

Edit CSS variables in `assets/css/styles.css`:

```css
:root {
  --color-primary: #667eea;
  --color-primary-light: #764ba2;
  /* ... more variables ... */
}
```text

### Adding New Sections

1. Add HTML structure in `index.html`
2. Add translations in `assets/i18n/de.json` and `assets/i18n/en.json`
3. Style in `assets/css/styles.css`
4. Add any JavaScript functionality in `assets/js/main.js`

## ðŸ”§ GitHub Integration

### GitHub Projects Widget

The website dynamically fetches and displays all public GitHub repositories:

- Automatic filtering of forks
- Search functionality
- Language-based filtering
- Sort by update date
- **Optimized API calls**: Uses centralized API service with persistent caching

### GitHub Activity Widget

Shows interesting GitHub activities:

- Recent releases from projects (last 30 days)
- Projects with high commit activity (potential upcoming releases)
- External pull requests to other developers' projects
- **Efficient API usage**: Batch requests and intelligent caching to minimize rate limits

### GitHub API Service

Centralized API management with:

- **Persistent caching**: localStorage-based caching with TTL (Time To Live)
- **Rate limit tracking**: Monitors and respects GitHub API rate limits
- **Batch requests**: Optimized batch fetching for multiple repositories
- **Request deduplication**: Prevents duplicate concurrent requests
- **Automatic cache cleanup**: Removes expired cache entries

## ðŸ“„ Pages

- **Home (`index.html`)**: Main landing page with overview, skills, projects, and GitHub activity
- **CV (`cv.html`)**: Full CV/Resume with professional experience, education, and skills
- **VHS (`vhs.html`)**: Adult Education page with FAQ, availability, and booking form
- **FaserF (`faserf.html`)**: Story behind the FaserF nickname
- **Profiles (`profiles.html`)**: Links to Steam and Instagram profiles with widgets
- **Impressum (`impressum.html`)**: Legal imprint information
- **DatenschutzerklÃ¤rung (`datenschutzerklaerung.html`)**: Privacy policy

## ðŸŒ Deployment

The website is deployed on **Cloudflare Pages**:

- Automatic deployments from GitHub
- CDN distribution
- HTTPS enabled
- Custom domain support

### CI/CD

GitHub Actions workflow (`.github/workflows/ci.yml`):

- Runs on push and pull requests
- Tests i18n translations
- Lints code
- Ensures code quality

### Beta Environment Setup

To set up the `beta.domain.com` environment which always points to the latest changes:

1.  **Cloudflare DNS (CNAME)**:
    -   Add a CNAME record: `beta` -> `your-pages-project-name.pages.dev` (or the specific branch alias if using Cloudflare Pages branch deployments, e.g., `beta.domain-com.pages.dev`).
    -   Ideally, configure your deployment system (Cloudflare Pages) to build the `beta` branch (or `develop` branch) to a specific URL alias, and point the CNAME there.

2.  **Cloudflare Workers**:
    -   The site logic (`assets/js/config.js`) differentiates between `beta` (including `localhost`) and `production`.
    -   **Beta**: Uses `beta.contacttomail.domain.com` and `beta.api.domain.com` (for calendar).
    -   **Production**: Uses `contacttomail.omain.com` and falls back to `api.allorigins.win` (for calendar) until you configure `api.omain.com`.
    -   **Action Required**:
        -   Create Cloudflare Workers for `beta` subdomains (or use Routes/Triggers in the same worker based on Host header).
        -   Ensure `beta.api.omain.com` (or your worker choice) is handling the calendar proxy request.
        -   Ensure `beta.contacttomail.omain.com` is handling the contact form.

### Cloudflare Integration

### Cloudflare Worker (CORS Proxy & Captcha)

To enable secure access to external APIs (like Google Calendar) and provide Captcha protection without exposing API keys or running into CORS issues, this project uses a Cloudflare Worker.

#### Setup Instructions

1. **Create a Cloudflare Worker**:
   - Go to Cloudflare Dashboard > Workers & Pages
   - Create a new Worker (e.g., `domain-api-proxy`)

2. **Deploy the Worker Code**:
   - The worker acts as a proxy for:
     - Google Calendar (iCal fetch)
     - Telegram API (optional)
     - Contact Form submission (Email forwarding)
   - It also validates Cloudflare Turnstile tokens.

   Basic example code structure:

   ```javascript
   export default {
     async fetch(request, env) {
       const url = new URL(request.url);

       // Handle CORS preflight
       if (request.method === "OPTIONS") {
         return new Response(null, {
           headers: {
             "Access-Control-Allow-Origin": "*",
             "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
             "Access-Control-Allow-Headers": "Content-Type",
           },
         });
       }

       // Proxy logic here...
       // fetch(targetUrl, ...)
     }
   }
   ```

3. **Configure Calendar Proxy**:
   - In `assets/js/vhs-calendar.js`, update the `CORS_PROXY` variable to point to your Worker URL:

   ```javascript
   const CORS_PROXY = 'https://your-worker.your-subdomain.workers.dev/?url=';
   ```

4. **Configure Turnstile Captcha**:
   - Get your Site Key and Secret Key from Cloudflare Dashboard > Turnstile.
   - Add the Site Key to the `.cf-turnstile` div in `index.html`.
   - Use the Secret Key in your Worker to validate the token on form submission.

## ðŸ“¦ Dependencies

### Runtime Dependencies

- None (vanilla JavaScript)

### Development Dependencies

- Node.js (for testing)

### External Resources

- Boxicons CDN
- ScrollReveal CDN
- GitHub API (with optimized caching)
- Cloudflare Turnstile
- Steam Community Widget
- Telegram (for community widgets)

## ðŸ‘¤ Author

**Fabian Seitz (FaserF)**

- Website: [https://fabiseitz.de](https://fabiseitz.de)
- GitHub: [@FaserF](https://github.com/FaserF)
- LinkedIn: [fabiseitz](https://www.linkedin.com/in/fabiseitz/)

## ðŸ™ Acknowledgments

- Design inspired by modern portfolio templates
- Icons by [Boxicons](https://boxicons.com/)
- Animations by [ScrollReveal](https://scrollrevealjs.org/)

---

Made with â¤ï¸ by Fabian Seitz
<!-- readme:custom-end -->

<!-- readme:install-start -->
## ðŸ“¦ Installation

```bash
git clone https://github.com/FaserF/fabiseitz.git
cd fabiseitz.de
npm ci
npm run build
```text
<!-- readme:install-end -->

<!-- readme:support-start -->
## â¤ï¸ Support This Project

> I maintain this project in my **free time** â€” bug hunting, new features, and testing on real hardware. Every donation helps keep open-source projects independent and 100% free.

<div align="center">

[![GitHub Sponsors](https://img.shields.io/badge/Sponsor%20on-GitHub-%23EA4AAA?style=for-the-badge&logo=github-sponsors&logoColor=white)](https://github.com/sponsors/FaserF)&nbsp;&nbsp;
[![PayPal](https://img.shields.io/badge/Donate%20via-PayPal-%2300457C?style=for-the-badge&logo=paypal&logoColor=white)](https://paypal.me/FaserF)

</div>

More sponsorship options: [https://github.com/sponsors/FaserF](https://github.com/sponsors/FaserF)
<!-- readme:support-end -->

<!-- readme:footer-start -->
## ðŸ¤– Autonomous Agent Commands

Interact with `faserf-hermes-agent[bot]` in issues and pull requests:

- `@faserf-hermes-agent review` â€” Request an on-demand automated code review.
- `@faserf-hermes-agent resolve` â€” Request autonomous investigation and bugfix PR generation.
- `@faserf-hermes-agent help` â€” Display supported commands and capabilities.

## ðŸ¤ Contributing

Contributions, issues, and feature requests are welcome via the [issues page](https://github.com/FaserF/fabiseitz/issues).

## ðŸ“„ License

Distributed under the [MIT License](LICENSE).
<!-- readme:footer-end -->
