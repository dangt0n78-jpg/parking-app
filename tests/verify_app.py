import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

EMOJI_RE = re.compile(
    "["
    "\U0001F300-\U0001FAFF"
    "\U00002600-\U000027BF"
    "\U0000FE0F"
    "\U0001F1E6-\U0001F1FF"
    "]",
    flags=re.UNICODE,
)


def check_no_emojis():
    files = []
    for ext in ("*.html", "*.css", "*.js", "*.json", "*.svg", "*.md"):
        files.extend(ROOT.rglob(ext))

    found = []
    for f in files:
        if "tests" in f.parts or ".git" in f.parts:
            continue
        text = f.read_text(encoding="utf-8")
        matches = EMOJI_RE.findall(text)
        if matches:
            found.append((str(f.relative_to(ROOT)), matches))
    assert not found, f"Phát hiện emoji trong mã nguồn: {found}"
    print(f"[OK] Đã kiểm tra {len(files)} tệp: Không có emoji.")


def check_manifest_and_sw():
    manifest_path = ROOT / "manifest.json"
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert data["theme_color"] == "#DE221A"
    for icon_item in data["icons"]:
        target = (ROOT / icon_item["src"]).resolve()
        assert target.exists(), f"Thiếu icon manifest: {target}"

    sw_text = (ROOT / "sw.js").read_text(encoding="utf-8")
    assets = re.findall(r"'(\./[^']+)'", sw_text)
    for asset in assets:
        if asset == "./":
            continue
        target = (ROOT / asset).resolve()
        assert target.exists(), f"Thiếu tệp trong Service Worker cache: {asset}"
    print(f"[OK] manifest.json và sw.js hợp lệ ({len(assets)} tài nguyên tồn tại).")


def check_html_and_js_imports():
    index_text = (ROOT / "index.html").read_text(encoding="utf-8")
    local_refs = re.findall(r'(?:href|src)="(\./[^"]+)"', index_text)
    for ref in local_refs:
        assert (ROOT / ref).exists(), f"Thiếu tài nguyên trong index.html: {ref}"

    js_files = list((ROOT / "js").rglob("*.js"))
    for js_file in js_files:
        text = js_file.read_text(encoding="utf-8")
        imports = re.findall(r"from\s+'([^']+)'", text)
        for imp in imports:
            if imp.startswith("."):
                resolved = (js_file.parent / imp).resolve()
                assert resolved.exists(), f"Lỗi import '{imp}' trong {js_file}"
    print(f"[OK] Đã kiểm tra liên kết index.html và {len(js_files)} module JavaScript.")


if __name__ == "__main__":
    check_no_emojis()
    check_manifest_and_sw()
    check_html_and_js_imports()
    print("TẤT CẢ KIỂM TRA TĨNH ĐỀU ĐẠT.")
