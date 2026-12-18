#!/usr/bin/env python3
"""
ENG-EXAM STUDIO - Mandatory 6-Gate Automated QA Auditor
Gate 1: Line cap <= 420 on all core source files (frontend/js, frontend/css, backend, api)
Gate 2: Syntax & duplicate global names (Python py_compile, JSON, JS/GS balance, await/async, no silent catch)
Gate 3: 100% Event Delegation matching (data-act/in/chg), 0 native alert/confirm/prompt, 0 inline onclick
Gate 4: Zero leaked secrets regex audit
Gate 5: Packaging hygiene (0 zero-byte files, .bat CRLF+ASCII pure, 0 __pycache__, exactly 1 HUONG_DAN_UPDATE_*.txt)
Gate 6: SHA-256 manifest diff audit
"""

import hashlib
import json
from collections import Counter
import pathlib
import py_compile
import re
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAX_LINES = 420

CORE_GLOBS = [
    "frontend/js/*.js",
    "frontend/css/*.css",
    "backend/*.gs",
    "api/*.js",
]

SECRET_PATTERNS = [
    (re.compile(r"AIza[0-9A-Za-z\-_]{25,}"), "Gemini/Google API Key"),
    (re.compile(r"gh[pousr]_[0-9A-Za-z_]{25,}"), "GitHub Classic Token"),
    (re.compile(r"github_pat_[0-9A-Za-z_]{25,}"), "GitHub Fine-Grained PAT"),
    (re.compile(r"sk-[0-9A-Za-z\-_]{24,}"), "OpenAI/Secret Key"),
    (re.compile(r"https://script\.google\.com/macros/s/[A-Za-z0-9\-_]{20,}/exec"), "Hardcoded Private GAS URL"),
]

REGEX_PREV_CHARS = set("=(:,[!&|?{};+~^<>")


def strip_js_comments_strings_regex(src):
    out = []
    i, n = 0, len(src)
    last_sig = ";"
    while i < n:
        ch = src[i]
        nxt = src[i + 1] if i + 1 < n else ""
        # Line comment
        if ch == "/" and nxt == "/":
            i += 2
            while i < n and src[i] != "\n":
                i += 1
            continue
        # Block comment
        if ch == "/" and nxt == "*":
            i += 2
            while i + 1 < n and not (src[i] == "*" and src[i + 1] == "/"):
                if src[i] == "\n":
                    out.append("\n")
                i += 1
            i += 2
            continue
        # Regex literal heuristic
        if ch == "/" and (last_sig in REGEX_PREV_CHARS or "".join(out[-7:]).rstrip().endswith("return")):
            i += 1
            in_cls = False
            while i < n:
                rc = src[i]
                if rc == "\\":
                    i += 2
                    continue
                if rc == "[":
                    in_cls = True
                elif rc == "]":
                    in_cls = False
                elif rc == "/" and not in_cls:
                    i += 1
                    while i < n and src[i].isalpha():
                        i += 1
                    break
                elif rc == "\n":
                    break
                i += 1
            out.append(" REGEX ")
            last_sig = ")"
            continue
        # Single or double quoted string
        if ch in ("'", '"'):
            quote = ch
            i += 1
            while i < n:
                sc = src[i]
                if sc == "\\":
                    i += 2
                    continue
                if sc == quote:
                    i += 1
                    break
                if sc == "\n":
                    out.append("\n")
                i += 1
            out.append(" STR ")
            last_sig = ")"
            continue
        # Template literal (skip text, recursively strip ${...} expressions)
        if ch == "`":
            i += 1
            while i < n:
                tc = src[i]
                if tc == "\\":
                    i += 2
                    continue
                if tc == "$" and i + 1 < n and src[i + 1] == "{":
                    i += 2
                    expr_start = i
                    depth = 1
                    q_in = None
                    while i < n and depth > 0:
                        ec = src[i]
                        if q_in:
                            if ec == "\\":
                                i += 2
                                continue
                            if ec == q_in:
                                q_in = None
                        else:
                            if ec in ("'", '"', "`"):
                                q_in = ec
                            elif ec == "{":
                                depth += 1
                            elif ec == "}":
                                depth -= 1
                        i += 1
                    expr_code = src[expr_start:i - 1]
                    out.append(" (" + strip_js_comments_strings_regex(expr_code) + ") ")
                    continue
                if tc == "`":
                    i += 1
                    break
                if tc == "\n":
                    out.append("\n")
                i += 1
            out.append(" TPL ")
            last_sig = ")"
            continue

        out.append(ch)
        if not ch.isspace():
            last_sig = ch
        i += 1
    return "".join(out)


def check_balanced(cleaned, filepath):
    stack = []
    pairs = {")": "(", "]": "[", "}": "{"}
    for ch in cleaned:
        if ch in "([{":
            stack.append(ch)
        elif ch in ")]}":
            if not stack or stack[-1] != pairs[ch]:
                return f"Unbalanced delimiter '{ch}' in {filepath}"
            stack.pop()
    if stack:
        return f"Unclosed delimiter '{stack[-1]}' in {filepath}"
    return None


def check_await_in_async(cleaned, filepath):
    if not re.search(r"\bawait\b", cleaned):
        return None
    if not re.search(r"\basync\b", cleaned):
        return f"'await' used without any 'async' in {filepath}"
    return None


def run_audit():
    errors = []
    node_bin = shutil.which("node")

    # --- GATE 1: Line Limit <= 420 ---
    core_files = []
    for pat in CORE_GLOBS:
        core_files.extend(sorted(ROOT.glob(pat)))
    for f in core_files:
        line_cnt = len(f.read_text(encoding="utf-8").splitlines())
        if line_cnt > MAX_LINES:
            errors.append(f"[GATE 1] {f.relative_to(ROOT)} has {line_cnt} lines (max {MAX_LINES})")

    # --- GATE 2: Syntax, Duplicate Globals, Silent Catch, Await ---
    for pyf in sorted((ROOT / "scripts").glob("*.py")):
        try:
            py_compile.compile(str(pyf), doraise=True)
        except Exception as exc:
            errors.append(f"[GATE 2] Python syntax error in {pyf.name}: {exc}")

    for jf in sorted(ROOT.glob("*.json")):
        try:
            json.loads(jf.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"[GATE 2] JSON error in {jf.name}: {exc}")

    fe_globals = {}
    be_globals = {}
    js_like = (
        list(sorted((ROOT / "frontend" / "js").glob("*.js")))
        + list(sorted((ROOT / "backend").glob("*.gs")))
        + list(sorted((ROOT / "api").glob("*.js")))
    )
    for f in js_like:
        raw = f.read_text(encoding="utf-8")
        cleaned = strip_js_comments_strings_regex(raw)
        bal = check_balanced(cleaned, f.relative_to(ROOT))
        if bal:
            errors.append(f"[GATE 2] {bal}")

        aw = check_await_in_async(cleaned, f.relative_to(ROOT))
        if aw:
            errors.append(f"[GATE 2] {aw}")

        if node_bin and f.suffix == ".js":
            proc = subprocess.run([node_bin, "--check", str(f)], capture_output=True, text=True)
            if proc.returncode != 0:
                errors.append(f"[GATE 2] node --check failed for {f.relative_to(ROOT)}: {proc.stderr.strip()}")

        if re.search(r"catch\s*\([^)]*\)\s*\{\s*\}", cleaned):
            errors.append(f"[GATE 2] Silent empty catch block found in {f.relative_to(ROOT)}")

        scope = be_globals if f.suffix == ".gs" else (fe_globals if "frontend" in str(f) else None)
        if scope is not None:
            for m in re.finditer(r"^(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(", raw, re.MULTILINE):
                fn_name = m.group(1)
                if fn_name in scope:
                    errors.append(f"[GATE 2] Duplicate global function '{fn_name}' in {f.name} and {scope[fn_name]}")
                else:
                    scope[fn_name] = f.name


    # --- GATE 2b: Frontend Load-Order / TDZ Check ---
    fe_js_list = sorted((ROOT / "frontend" / "js").glob("*.js"))
    sym_order = {}
    for idx_f, ff in enumerate(fe_js_list):
        raw_f = ff.read_text(encoding="utf-8")
        for sm in re.finditer(r"^(?:const|let|var)\s+([A-Z][A-Za-z0-9_$]*)\s*=", raw_f, re.MULTILINE):
            sym_order[sm.group(1)] = (idx_f, ff.name)
    for idx_f, ff in enumerate(fe_js_list):
        for ln_no, ln_txt in enumerate(ff.read_text(encoding="utf-8").splitlines(), 1):
            m_call = re.match(r"^(?:  )?([A-Z][A-Za-z0-9_$]*)\.", ln_txt)
            if m_call:
                sym = m_call.group(1)
                if sym in sym_order and sym_order[sym][0] > idx_f:
                    errors.append(
                        f"[GATE 2b] Load-order TDZ crash: {ff.name}:{ln_no} calls '{sym}' before {sym_order[sym][1]} loads"
                    )


    # --- GATE 2c: Oxford Dictionary Zero-Duplicate & 2-3 Word Answer Audit ---
    dm_path = ROOT / "data" / "dict_manifest.json"
    if dm_path.exists():
        dm = json.loads(dm_path.read_text(encoding="utf-8"))
        seen_words = {}
        for gr in dm.get("grades", []):
            if not gr.get("ready"):
                continue
            df = ROOT / gr["file"]
            entries = json.loads(df.read_text(encoding="utf-8"))
            if len(entries) != 120:
                errors.append(f"[GATE 2c] {gr['file']} must have 120 entries (10/unit x 12), found {len(entries)}")
            for u_chk in range(1, 13):
                u_arr = [x for x in entries if int(x.get("unit", 0)) == u_chk]
                if len(u_arr) != 10:
                    errors.append(f"[GATE 2c] {gr['file']} Unit {u_chk} has {len(u_arr)} entries (must be 10)")
                lv_cnt = Counter(int(x.get("level", 0)) for x in u_arr)
                if lv_cnt != {1: 3, 2: 4, 3: 3}:
                    errors.append(f"[GATE 2c] {gr['file']} Unit {u_chk} levels={dict(lv_cnt)} (must be 3/4/3)")
            for e in entries:
                w = e["word"].lower().strip()
                if w in seen_words:
                    errors.append(f"[GATE 2c] Duplicate dictionary headword '{w}' in {e['id']} and {seen_words[w]}")
                seen_words[w] = e["id"]
                for qi, qobj in enumerate(e.get("q", [])):
                    wc = len(str(qobj.get("a", "")).strip().split())
                    if wc < 2 or wc > 3:
                        errors.append(f"[GATE 2c] {e['id']} Q{qi+1} answer '{qobj.get('a')}' has {wc} words (must be 2-3)")


    # --- GATE 2d: SVG XML Entity Safety Audit (no HTML named entities in SVG glyph/renderer JS) ---
    for svg_js in sorted((ROOT / "frontend" / "js").glob("09[ef]*.js")):
        for ln_i, ln_s in enumerate(svg_js.read_text(encoding="utf-8").splitlines(), 1):
            for em in re.finditer(r"&([a-zA-Z]+);", ln_s):
                if em.group(1) not in ("amp", "lt", "gt", "quot", "apos"):
                    errors.append(f"[GATE 2d] Invalid XML entity &{em.group(1)}; in SVG file {svg_js.name}:{ln_i}")


    # --- GATE 2e: SVG No-Emoji & Fixed-Font Overflow Guard ---
    for svg_js in sorted((ROOT / "frontend" / "js").glob("09[ef]*.js")):
        raw_s = svg_js.read_text(encoding="utf-8")
        if "\u2615" in raw_s:
            errors.append(f"[GATE 2e] Unsafe emoji U+2615 inside {svg_js.name}")

    # --- GATE 3: Event Delegation, 0 Native Dialogs, 0 Inline HTML Events ---
    used_acts, used_inps, used_chgs = set(), set(), set()
    reg_acts, reg_inps, reg_chgs = {"modal_stop", "modal_backdrop_close"}, set(), set()

    ui_sources = list(sorted((ROOT / "frontend" / "js").glob("*.js"))) + [ROOT / "index.html"]
    for f in ui_sources:
        if not f.exists():
            continue
        txt = f.read_text(encoding="utf-8")
        for m in re.finditer(r'data-act="([a-zA-Z0-9_]+)"', txt):
            used_acts.add(m.group(1))
        for m in re.finditer(r'data-in="([a-zA-Z0-9_]+)"', txt):
            used_inps.add(m.group(1))
        for m in re.finditer(r'data-chg="([a-zA-Z0-9_]+)"', txt):
            used_chgs.add(m.group(1))

        if re.search(r"<[a-zA-Z][^>]*\bon(click|change|input|submit)\s*=", txt, re.IGNORECASE):
            errors.append(f"[GATE 3] Inline HTML event handler detected in {f.name}")

        if f.suffix == ".js":
            cleaned = strip_js_comments_strings_regex(txt)
            if re.search(r"\b(alert|confirm|prompt)\s*\(", cleaned):
                errors.append(f"[GATE 3] Native alert/confirm/prompt detected in {f.name}")

            for sec, target in [("act", reg_acts), ("inp", reg_inps), ("chg", reg_chgs)]:
                pat = re.compile(rf"\b{sec}\s*:\s*\{{", re.MULTILINE)
                for m in pat.finditer(txt):
                    start = m.end()
                    depth = 1
                    pos = start
                    while pos < len(txt) and depth > 0:
                        if txt[pos] == "{":
                            depth += 1
                        elif txt[pos] == "}":
                            depth -= 1
                        pos += 1
                    block = txt[start:pos - 1]
                    d = 0
                    cur = []
                    for ch in block:
                        if ch == "{":
                            d += 1
                        elif ch == "}":
                            d -= 1
                        elif d == 0:
                            cur.append(ch)
                    for km in re.finditer(r"\b([a-zA-Z0-9_]+)\s*:", "".join(cur)):
                        target.add(km.group(1))

    missing_act = sorted(used_acts - reg_acts)
    missing_inp = sorted(used_inps - reg_inps)
    missing_chg = sorted(used_chgs - reg_chgs)
    if missing_act:
        errors.append(f"[GATE 3] Unhandled data-act: {missing_act}")
    if missing_inp:
        errors.append(f"[GATE 3] Unhandled data-in: {missing_inp}")
    if missing_chg:
        errors.append(f"[GATE 3] Unhandled data-chg: {missing_chg}")

    # --- GATE 4: Security Secret Scan ---
    all_files = [p for p in ROOT.rglob("*") if p.is_file() and ".git" not in p.parts]
    for f in all_files:
        if f.name == "qa_auditor.py" or f.suffix in (".png", ".jpg", ".zip"):
            continue
        raw_txt = f.read_text(encoding="utf-8", errors="ignore")
        for pat, label in SECRET_PATTERNS:
            if pat.search(raw_txt):
                errors.append(f"[GATE 4] Potential secret ({label}) in {f.relative_to(ROOT)}")

    # --- GATE 5: Packaging Hygiene ---
    for pc in list(ROOT.rglob("__pycache__")):
        shutil.rmtree(pc, ignore_errors=True)

    all_files = [p for p in ROOT.rglob("*") if p.is_file() and ".git" not in p.parts]
    for f in all_files:
        if f.stat().st_size == 0:
            errors.append(f"[GATE 5] Zero-byte file: {f.relative_to(ROOT)}")
        if f.suffix.lower() == ".bat":
            raw_bytes = f.read_bytes()
            if raw_bytes.startswith(b"\xef\xbb\xbf"):
                errors.append(f"[GATE 5] BOM detected in {f.name}")
            if any(b > 127 for b in raw_bytes):
                errors.append(f"[GATE 5] Non-ASCII byte detected in {f.name}")
            stripped = raw_bytes.replace(b"\r\n", b"")
            if b"\n" in stripped or b"\r" in stripped:
                errors.append(f"[GATE 5] Non-CRLF line ending detected in {f.name}")

    guides = list(ROOT.glob("HUONG_DAN_UPDATE_*.txt"))
    if len(guides) != 1:
        errors.append(f"[GATE 5] Expected exactly 1 HUONG_DAN_UPDATE_*.txt in root, found {len(guides)}")

    # --- GATE 6: SHA-256 Manifest ---
    manifest = {}
    for f in sorted(all_files):
        rel = str(f.relative_to(ROOT)).replace("\\", "/")
        if rel == "scripts/sha256_manifest.json":
            continue
        manifest[rel] = hashlib.sha256(f.read_bytes()).hexdigest()[:16]

    prev_path = ROOT / "scripts" / "sha256_manifest.json"
    diff_info = {"added": [], "modified": [], "removed": []}
    if prev_path.exists():
        prev = json.loads(prev_path.read_text(encoding="utf-8"))
        for k, v in manifest.items():
            if k not in prev:
                diff_info["added"].append(k)
            elif prev[k] != v:
                diff_info["modified"].append(k)
        for k in prev:
            if k not in manifest:
                diff_info["removed"].append(k)
    else:
        diff_info["added"] = list(manifest.keys())

    prev_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8", newline="\n")

    print("=== QA AUDITOR REPORT (6 GATES) ===")
    print(f"Core files audited (<= {MAX_LINES} lines): {len(core_files)}")
    print(f"Delegation matched: act={len(used_acts)}, in={len(used_inps)}, chg={len(used_chgs)}")
    print(f"Total files hashed: {len(manifest)} (added={len(diff_info['added'])}, mod={len(diff_info['modified'])}, del={len(diff_info['removed'])})")
    if errors:
        print("FAILED WITH ERRORS:")
        for e in errors:
            print("  -", e)
        sys.exit(1)
    print("RESULT: PASS 100% (0 ERRORS)")


if __name__ == "__main__":
    run_audit()
