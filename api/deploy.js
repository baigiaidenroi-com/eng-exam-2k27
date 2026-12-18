/**
 * Vercel Serverless Function: /api/deploy
 * Atomic 1-commit GitHub Git Data REST API Relay for Mobile 1-Click ZIP Updater.
 * Security: Protected by GH_DEPLOY_PIN; reads GH_DEPLOY_TOKEN from process.env (0 token exposed to client).
 */

const crypto = require('crypto');

function scrubSecrets(str) {
  return String(str || '')
    .replace(/gh[pousr]_[0-9A-Za-z_]{20,}/g, '[MASKED_GH_TOKEN]')
    .replace(/github_pat_[0-9A-Za-z_]{20,}/g, '[MASKED_GH_PAT]')
    .replace(/Bearer\s+[0-9A-Za-z\-_\.]+/gi, 'Bearer [MASKED]');
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function ghFetch(path, token, method, bodyObj) {
  const res = await fetch('https://api.github.com' + path, {
    method: method || 'GET',
    headers: {
      'Authorization': 'Bearer ' + token,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'eng-exam-studio-deploy-relay'
    },
    body: bodyObj ? JSON.stringify(bodyObj) : undefined
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { json = { raw: text.slice(0, 300) }; }
  if (!res.ok) {
    throw new Error('GitHub API ' + res.status + ': ' + scrubSecrets(json.message || text.slice(0, 200)));
  }
  return json;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ status: 'error', message: 'Method not allowed' });
    return;
  }

  try {
    const body = (typeof req.body === 'string') ? JSON.parse(req.body) : (req.body || {});
    const envPin = process.env.GH_DEPLOY_PIN || '';
    const envToken = process.env.GH_DEPLOY_TOKEN || '';
    const tempToken = String(body.temp_token || '').trim();

    if (envPin) {
      if (!safeEqual(body.deploy_pin || '', envPin)) {
        res.status(401).json({ status: 'error', message: 'Sai ma PIN trien khai (GH_DEPLOY_PIN).' });
        return;
      }
    } else if (!tempToken) {
      res.status(400).json({
        status: 'error',
        message: 'Chua cau hinh GH_DEPLOY_PIN/GH_DEPLOY_TOKEN tren Vercel va khong co Token tam.'
      });
      return;
    }

    const token = envToken || tempToken;
    if (!token) {
      res.status(500).json({ status: 'error', message: 'Thieu GH_DEPLOY_TOKEN tren Vercel.' });
      return;
    }

    const owner = String(body.owner || process.env.GH_REPO_OWNER || '').trim();
    const repo = String(body.repo || process.env.GH_REPO_NAME || '').trim();
    const branch = String(body.branch || process.env.GH_BRANCH || 'main').trim();
    const commitMsg = String(body.commit_message || 'Auto-update via Mobile 1-Click ZIP').trim();
    const files = Array.isArray(body.files) ? body.files : [];

    if (!owner || !repo || !files.length) {
      res.status(400).json({ status: 'error', message: 'Thieu owner, repo hoac danh sach tep.' });
      return;
    }

    const refData = await ghFetch(`/repos/${owner}/${repo}/git/ref/heads/${branch}`, token, 'GET');
    const latestCommitSha = refData.object.sha;
    const commitData = await ghFetch(`/repos/${owner}/${repo}/git/commits/${latestCommitSha}`, token, 'GET');
    const baseTreeSha = commitData.tree.sha;

    const treeItems = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f.path || f.content_b64 === undefined) continue;
      const cleanPath = String(f.path).replace(/^\/+/, '');
      if (cleanPath.includes('..')) continue;
      const blob = await ghFetch(`/repos/${owner}/${repo}/git/blobs`, token, 'POST', {
        content: f.content_b64,
        encoding: 'base64'
      });
      treeItems.push({
        path: cleanPath,
        mode: '100644',
        type: 'blob',
        sha: blob.sha
      });
    }

    const newTree = await ghFetch(`/repos/${owner}/${repo}/git/trees`, token, 'POST', {
      base_tree: baseTreeSha,
      tree: treeItems
    });

    const newCommit = await ghFetch(`/repos/${owner}/${repo}/git/commits`, token, 'POST', {
      message: commitMsg,
      tree: newTree.sha,
      parents: [latestCommitSha]
    });

    await ghFetch(`/repos/${owner}/${repo}/git/refs/heads/${branch}`, token, 'PATCH', {
      sha: newCommit.sha,
      force: false
    });

    res.status(200).json({
      status: 'ok',
      commit_sha: newCommit.sha,
      files_count: treeItems.length,
      branch: branch
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      message: scrubSecrets(err && err.message ? err.message : String(err))
    });
  }
};
