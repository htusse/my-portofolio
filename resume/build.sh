#!/usr/bin/env bash
#
# Regenerate the French CV PDF from cv-fr.html.
#
#   ./resume/build.sh
#
# Writes public/Herve_Tusse_CV_FR.pdf. Run it from anywhere; paths are
# resolved relative to this script.
#
# Chrome does the rendering because the English CV was itself printed from
# Chrome (FlowCV, "Skia/PDF" in its metadata) — matching the renderer is what
# keeps the two documents visually identical. Set CHROME to override the
# binary.

set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
out="$here/../public/Herve_Tusse_CV_FR.pdf"

chrome="${CHROME:-}"
if [ -z "$chrome" ]; then
  for candidate in \
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    "/Applications/Chromium.app/Contents/MacOS/Chromium" \
    "$(command -v google-chrome || true)" \
    "$(command -v chromium || true)"
  do
    if [ -n "$candidate" ] && [ -x "$candidate" ]; then chrome="$candidate"; break; fi
  done
fi

if [ -z "$chrome" ]; then
  echo "No Chrome/Chromium found. Install one, or set CHROME=/path/to/binary." >&2
  exit 1
fi

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

"$chrome" \
  --headless \
  --disable-gpu \
  --no-pdf-header-footer \
  --allow-file-access-from-files \
  --print-to-pdf="$tmp/cv.pdf" \
  "file://$here/cv-fr.html" 2>/dev/null

# Chrome stamps its own user-agent string as the PDF's Creator. Overwrite the
# document info so the file identifies its author rather than the tool. Skipped
# with a warning when pypdf isn't installed — the PDF is already correct
# without it, just less well labelled.
if python3 -c 'import pypdf' 2>/dev/null; then
  python3 - "$tmp/cv.pdf" "$out" <<'PY'
import sys
from pypdf import PdfReader, PdfWriter

src, dest = sys.argv[1], sys.argv[2]
reader, writer = PdfReader(src), PdfWriter()
for page in reader.pages:
    writer.add_page(page)
writer.add_metadata({
    '/Title': 'Herve Tusse – Ingénieur Full Stack',
    '/Author': 'Herve Tusse',
    '/Subject': 'CV – Ingénieur Full Stack',
    '/Keywords': 'Ingénieur Full Stack, React Native, Node.js, TypeScript, PostgreSQL, AWS',
    '/Creator': 'Herve Tusse',
})
with open(dest, 'wb') as handle:
    writer.write(handle)
PY
else
  echo "note: pypdf not installed (pip install pypdf) — writing PDF without author metadata." >&2
  cp "$tmp/cv.pdf" "$out"
fi

echo "Wrote $out"
