# CV sources

The site offers the CV in the reader's language. `resume.file` in each locale
file names the PDF, so adding a language means adding a PDF here and a key
there — nothing in the components changes.

| Locale | PDF | Source |
| --- | --- | --- |
| `en` | `public/Herve_Tusse_Resume.pdf` | none — exported from [FlowCV](https://flowcv.com) |
| `fr` | `public/Herve_Tusse_CV_FR.pdf` | `cv-fr.html` in this folder |

The portfolio address and the company link in the English PDF were changed in the
PDF itself (December 2026). FlowCV still has the old ones, so change them there
before exporting again.

## Regenerating the French PDF

```sh
./resume/build.sh
```

Edit `cv-fr.html`, run that, commit both. Requires Chrome or Chromium;
`pip install pypdf` is optional and only adds the author metadata.

## Why the French one is rebuilt rather than edited

The English PDF has no editable source — FlowCV holds it — and its embedded
fonts are subsetted to the glyphs English needed, so they carry no `é`, `à`, or
`ç`. Translating in place was never an option; the layout had to be
reconstructed.

It was reconstructed by measurement, not by eye. The original's own geometry —
14 mm margins, a 390 pt content column against a right-aligned meta column,
10 pt body / 11.5 pt entry titles / 12.5 pt section headings / 27.5 pt name,
and the `#40E68E` accent rule — was read back out of the PDF and encoded as the
CSS here. The typeface is Work Sans, which is what FlowCV used; `fonts/` holds
static Regular/Bold/Italic instances cut from the variable originals so Chrome
embeds them as CID TrueType (a variable font makes it emit Type 3, which parses
badly in applicant tracking systems). Work Sans is SIL OFL 1.1 — see
`fonts/OFL.txt`.

Chrome prints it because Chrome printed the original, and matching renderers is
what makes the two documents line up. They do: "Herve" measures 79.16 pt
against the original's 79.15 pt, and section headings land within 0.7 pt.

## If you edit the French copy

French runs about 15% longer than English, which is enough to push the CV to a
fourth page with a large gap at the foot of page one. The wording here is
deliberately tight so the page breaks fall exactly where the English ones do —
three roles plus education, then skills/languages/three projects, then Secret
Sale and the certificate. Adding a clause is fine; re-run `build.sh` and check
`pdfinfo` still reports three pages before committing.
