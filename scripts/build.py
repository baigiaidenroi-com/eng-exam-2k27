#!/usr/bin/env python3
"""
ENG-EXAM STUDIO - Automated PWA Builder
Assembles frontend/css/*.css & frontend/js/*.js into clean root deploy package:
index.html, manifest.json, sw.js, version.json, vercel.json
"""

import json
import pathlib
from datetime import datetime, timezone, timedelta

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP_VERSION = "4.4.0"
APP_NAME = "ENG-EXAM STUDIO"
APP_SHORT = "EngExam"


def now_gmt7():
    tz = timezone(timedelta(hours=7))
    return datetime.now(tz).strftime("%d/%m/%Y %H:%M")


def build_all():
    css_files = sorted((ROOT / "frontend" / "css").glob("*.css"))
    js_files = sorted((ROOT / "frontend" / "js").glob("*.js"))

    css_bundle = "\n\n".join(
        f"/* === {f.name} === */\n" + f.read_text(encoding="utf-8")
        for f in css_files
    )
    js_bundle = "\n\n".join(
        f"/* === {f.name} === */\n" + f.read_text(encoding="utf-8")
        for f in js_files
    )

    build_ts = now_gmt7()

    html = f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#0f172a" />
  <title>{APP_NAME} - Biển báo &amp; Từ điển Global Success 6–9</title>
  <link rel="manifest" href="./manifest.json" />
  <style>
{css_bundle}
  </style>
</head>
<body>
  <header class="topbar no-print">
    <div class="brand-wrap">
      <div class="brand-logo">EE</div>
      <div class="brand-title">{APP_NAME}</div>
      <span class="brand-ver">v{APP_VERSION}</span>
    </div>
    <div class="topbar-actions">
      <button type="button" class="icon-btn pc-only" id="btn-width-toggle" data-act="toggle_width" title="Chuyển chế độ Gọn/Full">Full</button>
      <button type="button" class="icon-btn" data-act="quick_sync_now" title="Đồng bộ Delta ngay">&#x21BB;</button>
      <button type="button" class="icon-btn" data-act="open_act_log" title="Nhật ký hoạt động">&#x1F514;<span class="badge hidden" id="badge-act">0</span></button>
      <button type="button" class="icon-btn" data-act="open_err_log" title="Nhật ký lỗi">&#x1F41E;<span class="badge err hidden" id="badge-err">0</span></button>
    </div>
  </header>

  <div class="update-banner hidden no-print" id="update-banner">
    <span id="update-banner-text">Có phiên bản mới.</span>
    <button type="button" class="btn btn-sm btn-primary" data-act="force_update_now">Cập nhật ngay</button>
  </div>

  <nav class="pc-nav no-print" aria-label="Dieu huong chinh">
    <div class="pc-nav-inner">
      <button type="button" class="pc-tab active" data-route-btn="signs" data-act="nav_go" data-val="signs">&#x1F6A7; Biển báo &amp; Thông báo</button>
      <button type="button" class="pc-tab" data-route-btn="dict" data-act="nav_go" data-val="dict">&#x1F4D6; Từ điển (2–3 từ)</button>
      <button type="button" class="pc-tab" data-route-btn="ingest" data-act="nav_go" data-val="ingest">&#x26A1; Nhập &amp; Radar</button>
      <button type="button" class="pc-tab" data-route-btn="export" data-act="nav_go" data-val="export">&#x1F5A8; Xuất In Kho riêng</button>
      <button type="button" class="pc-tab" data-route-btn="system" data-act="nav_go" data-val="system">&#x2699; Hệ Thống</button>
    </div>
  </nav>

  <main class="app-main" id="app-main">
    <div class="panel">Đang khởi động {APP_NAME}...</div>
  </main>

  <nav class="bottom-nav no-print" aria-label="Dieu huong di dong">
    <button type="button" class="bnav-btn active" data-route-btn="signs" data-act="nav_go" data-val="signs"><span class="ico">&#x1F6A7;</span><span>Biển báo</span></button>
    <button type="button" class="bnav-btn" data-route-btn="dict" data-act="nav_go" data-val="dict"><span class="ico">&#x1F4D6;</span><span>Từ điển</span></button>
    <button type="button" class="bnav-btn" data-route-btn="ingest" data-act="nav_go" data-val="ingest"><span class="ico">&#x26A1;</span><span>Nhập</span></button>
    <button type="button" class="bnav-btn" data-route-btn="export" data-act="nav_go" data-val="export"><span class="ico">&#x1F5A8;</span><span>Xuất In</span></button>
    <button type="button" class="bnav-btn" data-route-btn="system" data-act="nav_go" data-val="system"><span class="ico">&#x2699;</span><span>Hệ Thống</span></button>
  </nav>

  <div id="modal-host"></div>
  <div id="confirm-host"></div>
  <div class="toast-stack" id="toast-stack"></div>

  <script>
    window.__EES_BOOTED = false;
    window.addEventListener('error', function (ev) {{
      if (window.__EES_BOOTED) return;
      var m = document.getElementById('app-main');
      if (m) m.innerHTML = '<div class="panel" style="border-color:#dc2626"><strong>Loi khoi dong JS:</strong> ' + String(ev.message || 'Unknown') + ' (dong ' + (ev.lineno || '?') + ')</div>';
    }});
  </script>
  <script>
{js_bundle}
  </script>
</body>
</html>
"""
    (ROOT / "index.html").write_text(html, encoding="utf-8", newline="\n")

    manifest = {
        "name": f"{APP_NAME} - Global Success 6-9",
        "short_name": APP_SHORT,
        "start_url": "./index.html",
        "display": "standalone",
        "background_color": "#f4f6f9",
        "theme_color": "#0f172a",
        "description": "Kho bai tap Bien bao & Tu dien Tieng Anh THCS Global Success 6-9"
    }
    (ROOT / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")

    version_obj = {
        "app": "eng-exam-studio",
        "version": APP_VERSION,
        "build_time": build_ts,
        "modules_css": [f.name for f in css_files],
        "modules_js": [f.name for f in js_files]
    }
    (ROOT / "version.json").write_text(json.dumps(version_obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")

    sw_js = f"""const CACHE_NAME = 'ees-cache-v{APP_VERSION}';
const PRECACHE = ['./', './index.html', './manifest.json', './data/qcvn_manifest.json', './data/qcvn_formulas.json', './data/dict_manifest.json'];

self.addEventListener('install', (ev) => {{
  ev.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
}});

self.addEventListener('activate', (ev) => {{
  ev.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
}});

self.addEventListener('fetch', (ev) => {{
  const url = new URL(ev.request.url);
  if (ev.request.method !== 'GET') return;
  if (url.pathname.endsWith('version.json') || url.pathname.startsWith('/api/')) {{
    ev.respondWith(fetch(ev.request, {{ cache: 'no-store' }}));
    return;
  }}
  if (ev.request.mode === 'navigate' || url.pathname.endsWith('index.html')) {{
    ev.respondWith(
      fetch(ev.request).then((res) => {{
        const cp = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(ev.request, cp));
        return res;
      }}).catch(() => caches.match('./index.html'))
    );
    return;
  }}
  if (url.hostname === 'cdnjs.cloudflare.com' && url.pathname.includes('pdf.js')) {{
    ev.respondWith(caches.match(ev.request).then((hit) => hit || fetch(ev.request).then((res) => {{
      const cp = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(ev.request, cp)); return res;
    }})));
    return;
  }}
  ev.respondWith(caches.match(ev.request).then((hit) => hit || fetch(ev.request)));
}});
"""
    (ROOT / "sw.js").write_text(sw_js, encoding="utf-8", newline="\n")

    vercel_cfg = {
        "headers": [
            {
                "source": "/(index.html|version.json|sw.js|manifest.json|data/.*\\.json)",
                "headers": [
                    {"key": "Cache-Control", "value": "no-cache, no-store, must-revalidate"},
                    {"key": "Pragma", "value": "no-cache"},
                    {"key": "Expires", "value": "0"}
                ]
            }
        ]
    }
    (ROOT / "vercel.json").write_text(json.dumps(vercel_cfg, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"[BUILD OK] v{APP_VERSION} ({build_ts}) | CSS: {len(css_files)} | JS: {len(js_files)}")


if __name__ == "__main__":
    build_all()
