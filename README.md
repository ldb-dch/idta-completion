# IDTA completion

A reusable questionnaire that completes the UK **International Data Transfer Agreement (IDTA)**, VERSION A1.0 (in force 21 March 2022), issued by the ICO under s119A(1) Data Protection Act 2018.

The answers are written into the **official ICO Word template** (`templates/ico/idta.docx`): its own form fields are filled and its tick boxes ticked. Nothing else in the document changes, and Part 4 (Mandatory Clauses) is never touched.

> The ICO has said it plans to update the IDTA and the Addendum following the Data (Use and Access) Act 2025. Check the [ICO guidance page](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/appropriate-safeguards/what-are-standard-data-protection-clauses-the-uk-idta-and-the-addendum/) before relying on A1.0. The engine refuses any template that is not A1.0, because the field map is positional.

## What it covers

Every item the parties complete in Parts 1 to 3: Table 1 (Parties and signatures), Table 2 (Transfer Details), Table 3 (Transferred Data), Table 4 (Security Requirements), Part 2 (Extra Protection Clauses) and Part 3 (Commercial Clauses). That is 39 of the template's 41 text fields, all 57 tick boxes, and 18 free-text places. The two "Signed:" boxes are always left blank for the signatories.

## Layout

| Path | What it is |
|---|---|
| `src/idta-core.js` | Question schema (IDTA wording), consistency checks, and `fillDocx()` which fills the template. Runs in browsers and Node 18+. |
| `web/page.html` | The questionnaire page source. |
| `tools/build-page.js` | Builds `dist/index.html` with the engine and template inlined. |
| `tools/fill.js` | `node tools/fill.js answers.json out.docx` fills the template from an answers file. |
| `tests/` | Tests against the real template, plus `sample-answers.json` (fictional sample). |
| `templates/ico/` | Official ICO files, with `SOURCE.md` giving URLs and SHA-256 hashes. |

## Answers file

The page exports, and `tools/fill.js` reads, JSON of the form `{"schema":"idta-a1.0","answers":{...}}`. Keys are the `id`s in `src/idta-core.js`. Dates may be `yyyy-mm-dd` (written as "4 January 2027") or free text. Radio answers are one value, tick-box groups are arrays. Hidden conditional answers (for example a time period when "time period" is not ticked) are not written.

## Commands

```
npm test                # 5 tests against templates/ico/idta.docx
npm run build           # rebuild dist/index.html
node tools/fill.js tests/sample-answers.json /tmp/idta.docx
```

This tool fills in the template; it does not give legal advice.
