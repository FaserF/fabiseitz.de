#!/usr/bin/env node
/**
 * Build-time Home Assistant Catalog Generator for https://fabiseitz.de/ha
 * Fetches all active FaserF Home Assistant integrations (ha-*) and active
 * add-ons from FaserF/hassio-addons into src/data/ha-catalog.json.
 *
 * Uses GITHUB_TOKEN when running in CI, or falls back to `gh auth token` locally.
 * If no token is available and src/data/ha-catalog.json already exists, keeps it intact.
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { FLAGSHIP_PROJECTS, TOOL_PROJECTS, HA_DEMO_LINKS } from "../src/data/ecosystem-projects.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_FILE = path.join(ROOT, "src", "data", "ha-catalog.json");
const OWNER = "FaserF";
const ADDONS_REPO = `${OWNER}/hassio-addons`;

const ADDON_CATEGORY_MAP = {
  "bash_script_executer": "Tools & Utilities",
  "openssl": "Tools & Utilities",
  "imapsync": "Tools & Utilities",
  "switchcraft": "Tools & Utilities",
  "bentopdf": "Tools & Utilities",
  "traderepublic": "Tools & Utilities",
  "googlehome": "Tools & Utilities",
  "homeassistant-test-instance": "Developer Tools",
  "antigravity-headless": "AI & Automation",
  "aegisbot": "AI & Automation",
  "entramirror": "Cloud & Backup",
  "apache2": "Web Servers",
  "apache2-minimal": "Web Servers",
  "apache2-minimal-mariadb": "Web Servers",
  "nginx": "Web Servers",
  "wordpress": "Content & Knowledge",
  "wiki.js": "Content & Knowledge",
  "wiki.js3": "Content & Knowledge",
  "tt-rss": "Content & Knowledge",
  "pterodactyl-panel": "Gaming",
  "pterodactyl-wings": "Gaming",
  "switch_lan_play": "Gaming",
  "switch_lan_play_server": "Gaming",
  "shielddns": "Security & Network",
  "shieldfile": "Security & Network",
  "netboot-xyz": "Security & Network",
  "whatsapp": "Messaging & Social",
  "solumati": "Messaging & Social",
  "tado_aa": "Climate & Smart Home",
  "dbf": "Dashboards & Media",
  "er-dashboard": "Dashboards & Media",
  "planka": "Productivity",
  "komodo": "DevOps & Infrastructure",
  "media-hub": "Dashboards & Media",
  "paseo": "Developer Tools",
  "key-connector": "Security & Network",
};

const ADDON_SKIP_DIRS = new Set([
  ".dev",
  ".docs",
  ".github",
  ".mypy_cache",
  ".pytest_cache",
  ".ruff_cache",
  ".scripts",
  ".shared",
  ".unsupported",
  ".venv",
  ".vscode",
  "data",
  "docs",
  "pages-template",
  "private_plugins",
  "scratch",
  "scripts",
  "tests",
  "_images",
]);

function getToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN.trim();
  try {
    return execFileSync("gh", ["auth", "token"], {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

async function ghFetchJson(url, token) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "fabiseitz.de-ha-catalog",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const res = await fetch(url, { headers });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}: ${await res.text()}`);
  }
  return res.json();
}

async function fetchRaw(url, token) {
  const headers = {
    "User-Agent": "fabiseitz.de-ha-catalog",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const res = await fetch(url, { headers });
  if (!res.ok) return null;
  return res.text();
}

function parseSimpleYaml(text) {
  const out = {};
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let currentKey = null;
  for (const raw of lines) {
    if (!raw.trim() || raw.trim().startsWith("#")) continue;
    const listMatch = raw.match(/^\s+-\s+(.+)$/);
    if (listMatch && currentKey) {
      if (!Array.isArray(out[currentKey])) out[currentKey] = [];
      out[currentKey].push(listMatch[1].trim().replace(/^["']|["']$/g, ""));
      continue;
    }
    const kv = raw.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      let val = kv[2].trim();
      if (!val) {
        out[currentKey] = [];
      } else {
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        } else if (val === "true") val = true;
        else if (val === "false") val = false;
        out[currentKey] = val;
      }
    }
  }
  return out;
}

function categorizeIntegration(repo, manifest) {
  const name = `${repo.name} ${repo.description || ""} ${(repo.topics || []).join(" ")}`.toLowerCase();
  if (/aldi|lidl|edeka|rewe|penny|norma|grocery|chefkoch|foodsharing|pepper/.test(name)) return "Shopping & Food";
  if (/finance|traderepublic|moneymanager|payback|keyforsteam|gamesfree|boulderwelt|eversports|kadermanager|dieliga/.test(name)) return "Finance & Lifestyle";
  if (/openwrt|cloudflare|headscale|shielddns|speedport|webserver|oraclecloud|komodo|rclone|mcphub|omniroute|paseo|agy-headless|hermes|aegisbot|jules|sentinel/.test(name)) return "Infrastructure & DevOps";
  if (/whatsapp|googlehome|tado|tasmota|revera|dhl|db_infoscreen|phoenixbad/.test(name)) return "Smart Home & Services";
  if (/crunchyroll|jellyfin/.test(name)) return "Media & Entertainment";
  if (manifest?.iot_class && String(manifest.iot_class).includes("local")) return "Smart Home & Services";
  return "Integrations";
}

const DEPRECATED_INTEGRATIONS = new Set([
  "ha-aldi",
  "ha-edeka",
  "ha-lidl",
  "ha-norma",
  "ha-penny",
  "ha-rewe",
  "ha-dhl",
]);

async function fetchIntegrations(token) {
  const repos = [];
  for (let page = 1; page <= 4; page += 1) {
    const batch = await ghFetchJson(
      `https://api.github.com/users/${OWNER}/repos?per_page=100&page=${page}&type=owner&sort=updated`,
      token
    );
    if (!Array.isArray(batch) || batch.length === 0) break;
    repos.push(...batch);
    if (batch.length < 100) break;
  }

  const candidates = repos.filter(
    (r) =>
      !r.archived &&
      !r.fork &&
      !r.private &&
      !DEPRECATED_INTEGRATIONS.has(r.name) &&
      (r.name.startsWith("ha-") || r.name === "hass-valetudo" || r.name === "hass-oidc-server")
  );

  const items = [];
  for (const repo of candidates) {
    const branch = repo.default_branch || "main";
    let manifest = null;
    let domain = "";

    const cc = await ghFetchJson(
      `https://api.github.com/repos/${OWNER}/${repo.name}/contents/custom_components?ref=${branch}`,
      token
    );
    if (Array.isArray(cc)) {
      const dir = cc.find((e) => e.type === "dir");
      if (dir) {
        domain = dir.name;
        const rawMf = await fetchRaw(
          `https://raw.githubusercontent.com/${OWNER}/${repo.name}/${branch}/custom_components/${domain}/manifest.json`,
          token
        );
        if (rawMf) {
          try {
            manifest = JSON.parse(rawMf);
          } catch {
            manifest = null;
          }
        }
      }
    }

    // Only include real HA integrations (have custom_components/*/manifest.json)
    if (!manifest) continue;

    const hasPages = Boolean(repo.has_pages);
    const docsUrl = hasPages
      ? `https://faserf.github.io/${repo.name}/`
      : manifest.documentation || `https://github.com/${OWNER}/${repo.name}`;
    let faqUrl = "";
    if (hasPages) {
      const faqCheck = await ghFetchJson(
        `https://api.github.com/repos/${OWNER}/${repo.name}/contents/docs/faq.md?ref=${branch}`,
        token
      );
      if (faqCheck && faqCheck.name) {
        faqUrl = `https://faserf.github.io/${repo.name}/faq/`;
      }
    }

    items.push({
      id: `int:${repo.name}`,
      kind: "integration",
      name: manifest.name || repo.name,
      slug: domain || repo.name.replace(/^ha-/, ""),
      repo: `${OWNER}/${repo.name}`,
      description: repo.description || manifest.name || "",
      version: manifest.version || "",
      category: categorizeIntegration(repo, manifest),
      iotClass: manifest.iot_class || "",
      integrationType: manifest.integration_type || "service",
      stars: repo.stargazers_count || 0,
      updatedAt: repo.pushed_at || repo.updated_at || "",
      repoUrl: repo.html_url,
      docsUrl,
      faqUrl,
      hasPages,
      installUrl: `https://my.home-assistant.io/redirect/marketplace_repository/?repository=${OWNER}/${repo.name}&category=integration`,
      configFlowUrl: `https://my.home-assistant.io/redirect/config_flow_start/?domain=${domain}`,
      iconUrl: `https://raw.githubusercontent.com/${OWNER}/${repo.name}/${branch}/custom_components/${domain}/icon.png`,
      topics: Array.isArray(repo.topics) ? repo.topics : [],
    });
  }

  items.sort((a, b) => a.name.localeCompare(b.name, "en"));
  return items;
}

async function fetchAddons(token) {
  const repoInfo = await ghFetchJson(`https://api.github.com/repos/${ADDONS_REPO}`, token);
  const branch = repoInfo?.default_branch || "master";
  const entries = await ghFetchJson(
    `https://api.github.com/repos/${ADDONS_REPO}/contents?ref=${branch}`,
    token
  );
  if (!Array.isArray(entries)) return [];

  const dirs = entries.filter(
    (e) => e.type === "dir" && !e.name.startsWith(".") && !ADDON_SKIP_DIRS.has(e.name)
  );

  const items = [];
  for (const dir of dirs) {
    const rawCfg = await fetchRaw(
      `https://raw.githubusercontent.com/${ADDONS_REPO}/${branch}/${dir.name}/config.yaml`,
      token
    );
    if (!rawCfg) continue;
    const cfg = parseSimpleYaml(rawCfg);
    if (!cfg.name || !cfg.slug) continue;

    const slug = String(cfg.slug);
    const key = dir.name.toLowerCase();
    const category = ADDON_CATEGORY_MAP[key] || ADDON_CATEGORY_MAP[slug.toLowerCase()] || "Tools & Utilities";

    const demoMeta = HA_DEMO_LINKS[slug] || {};
    const docSlug = slug.toLowerCase().replace(/[^a-z0-9_-]/g, "");
    items.push({
      id: `addon:${dir.name}`,
      kind: "addon",
      name: String(cfg.name),
      slug,
      dirName: dir.name,
      repo: ADDONS_REPO,
      description: String(cfg.description || ""),
      version: cfg.version ? String(cfg.version) : "",
      category,
      arch: Array.isArray(cfg.arch) ? cfg.arch : [],
      stage: String(cfg.stage || "stable"),
      ingress: Boolean(cfg.ingress),
      repoUrl: `https://github.com/${ADDONS_REPO}/tree/${branch}/${dir.name}`,
      websiteUrl: demoMeta.websiteUrl || `https://faserf.github.io/hassio-addons/docs/addons/${docSlug}/`,
      demoUrl: "https://faserf.github.io/hassio-addons/demo/",
      docsUrl: `https://faserf.github.io/hassio-addons/docs/addons/${docSlug}/`,
      iconUrl: `https://raw.githubusercontent.com/${ADDONS_REPO}/${branch}/${dir.name}/icon.png`,
      logoUrl: `https://raw.githubusercontent.com/${ADDONS_REPO}/${branch}/${dir.name}/logo.png`,
      installUrl: `https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2F${encodeURIComponent(ADDONS_REPO)}`,
    });
  }

  items.sort((a, b) => a.name.localeCompare(b.name, "en"));
  return items;
}

async function main() {
  const token = getToken();
  if (!token) {
    if (fs.existsSync(OUT_FILE)) {
      console.warn("[ha-catalog] No GitHub token found — keeping existing src/data/ha-catalog.json");
      return;
    }
    console.warn("[ha-catalog] No GitHub token found — attempting unauthenticated API call (subject to rate limits).");
  }

  try {
    const [integrations, addons] = await Promise.all([
      fetchIntegrations(token),
      fetchAddons(token),
    ]);

    const enrichedIntegrations = integrations.map((i) => ({
      ...i,
      ...(HA_DEMO_LINKS[i.slug] || {}),
      websiteUrl: HA_DEMO_LINKS[i.slug]?.websiteUrl || i.docsUrl || i.repoUrl,
    }));

    const categories = [
      ...new Set([
        ...FLAGSHIP_PROJECTS.map((p) => p.category),
        ...enrichedIntegrations.map((i) => i.category),
        ...addons.map((a) => a.category),
        ...TOOL_PROJECTS.map((t) => t.category),
      ]),
    ].sort((a, b) => a.localeCompare(b, "en"));

    const payload = {
      generatedAt: new Date().toISOString(),
      addonsRepoUrl: `https://github.com/${ADDONS_REPO}`,
      addonsInstallUrl: `https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2F${encodeURIComponent(ADDONS_REPO)}`,
      stats: {
        total: FLAGSHIP_PROJECTS.length + enrichedIntegrations.length + addons.length + TOOL_PROJECTS.length,
        flagships: FLAGSHIP_PROJECTS.length,
        integrations: enrichedIntegrations.length,
        addons: addons.length,
        tools: TOOL_PROJECTS.length,
        categories: categories.length,
      },
      categories,
      flagships: FLAGSHIP_PROJECTS,
      integrations: enrichedIntegrations,
      addons,
      tools: TOOL_PROJECTS,
    };

    fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
    fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2) + "\n", "utf-8");
    console.log(
      `[ha-catalog] Generated ${OUT_FILE}: ${integrations.length} integrations, ${addons.length} add-ons.`
    );
  } catch (err) {
    if (fs.existsSync(OUT_FILE)) {
      console.warn(`[ha-catalog] Fetch failed (${err.message}); keeping existing src/data/ha-catalog.json`);
      return;
    }
    throw err;
  }
}

main().catch((err) => {
  console.error("[ha-catalog] Fatal error:", err);
  process.exit(1);
});
