#!/usr/bin/env node

/**
 * Lint & Multi-Page Integrity Test Suite
 * Validates all generated dist/*.html pages, required routes, local assets, and JSON files.
 */

const fs = require('fs');
const path = require('path');

const DIST_DIR = path.join(__dirname, '../dist');
const I18N_DIR = path.join(__dirname, '../public/assets/i18n');
const SUPPORTED_LANGUAGES = ['de', 'en'];
const REQUIRED_PAGES = [
    'index.html',
    'impressum.html',
    'datenschutzerklaerung.html',
    'ha.html',
    'cv.html',
    'sponsor.html',
    'status.html',
    'systems.html',
    'vhs.html',
    'github.html',
    'github-cv.html',
    'faserf.html',
    'profiles.html',
];

let errors = [];
let warnings = [];

function validateJSONFile(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        JSON.parse(content);
        return true;
    } catch (error) {
        errors.push(`${path.basename(filePath)}: Invalid JSON - ${error.message}`);
        return false;
    }
}

function loadRedirectSources() {
    const sources = new Set();
    const redirectsPath = path.join(DIST_DIR, '_redirects');
    if (!fs.existsSync(redirectsPath)) return sources;
    for (const rawLine of fs.readFileSync(redirectsPath, 'utf8').split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const src = line.split(/\s+/)[0];
        if (src) sources.add(src.replace(/\/+$/, '') || '/');
    }
    return sources;
}

function isLocalRef(ref) {
    if (!ref) return false;
    const trimmed = ref.trim();
    if (!trimmed) return false;
    return !/^(?:https?:|\/\/|data:|blob:|mailto:|tel:|javascript:|#)/i.test(trimmed);
}

function localRefExists(ref, redirectSources) {
    const clean = ref.split('#')[0].split('?')[0].trim();
    if (!clean) return true;
    const normalized = (clean.startsWith('/') ? clean : `/${clean}`).replace(/\/+$/, '') || '/';
    if (redirectSources.has(normalized)) return true;
    const rel = normalized === '/' ? 'index.html' : normalized.replace(/^\/+/, '');
    return [
        path.join(DIST_DIR, rel),
        path.join(DIST_DIR, `${rel}.html`),
        path.join(DIST_DIR, rel, 'index.html'),
    ].some((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
}

function lintDistHTML() {
    if (!fs.existsSync(DIST_DIR)) {
        errors.push(`dist directory not found: ${DIST_DIR}`);
        return;
    }

    for (const page of REQUIRED_PAGES) {
        const pagePath = path.join(DIST_DIR, page);
        if (!fs.existsSync(pagePath)) {
            errors.push(`Missing required built page: dist/${page}`);
        }
    }

    const redirectSources = loadRedirectSources();
    const htmlFiles = fs.readdirSync(DIST_DIR).filter((f) => f.endsWith('.html'));

    for (const file of htmlFiles) {
        const html = fs.readFileSync(path.join(DIST_DIR, file), 'utf8');

        if (/data-i18n=["']\s*["']/g.test(html)) {
            errors.push(`${file}: Found empty data-i18n attributes`);
        }

        const imgRegex = /<img[^>]*>/g;
        let imgMatch;
        while ((imgMatch = imgRegex.exec(html)) !== null) {
            if (!imgMatch[0].includes('alt=')) {
                warnings.push(`${file}: Image missing alt attribute`);
            }
        }

        const refRegex = /<(?:link|script|img|a)\b[^>]*?(?:href|src)=["']([^"']+)["'][^>]*>/gi;
        let refMatch;
        while ((refMatch = refRegex.exec(html)) !== null) {
            const ref = refMatch[1].trim();
            if (!isLocalRef(ref) || ref.includes('${')) continue;
            if (!localRefExists(ref, redirectSources)) {
                errors.push(`${file}: Broken local asset/link reference "${ref}"`);
            }
        }
    }
}

function lintTranslations() {
    for (const lang of SUPPORTED_LANGUAGES) {
        const filePath = path.join(I18N_DIR, `${lang}.json`);
        if (fs.existsSync(filePath)) {
            validateJSONFile(filePath);
        } else {
            errors.push(`Translation file not found: ${lang}.json`);
        }
    }
}

function runLint() {
    console.log('🔍 Running multi-page lint tests...\n');

    lintDistHTML();
    lintTranslations();

    if (errors.length > 0) {
        console.log('\n❌ Errors:');
        errors.forEach((error) => console.log(`  - ${error}`));
    }

    if (warnings.length > 0) {
        console.log('\n⚠️  Warnings:');
        warnings.forEach((warning) => console.log(`  - ${warning}`));
    }

    console.log(`\n📊 Summary: ${errors.length} errors, ${warnings.length} warnings`);

    if (errors.length > 0) {
        process.exit(1);
    }

    if (warnings.length > 0) {
        console.log('\n⚠️  Lint passed with warnings');
        process.exit(0);
    }

    console.log('\n✅ Lint passed!');
    process.exit(0);
}

runLint();
