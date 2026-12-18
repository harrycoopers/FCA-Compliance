# Private master documents

Word masters used by **Documents → Select Company Name → Download Word document**.

- This folder is private. The dashboard serves only `dist/client`; nothing here has a URL.
- Masters are read-only originals. The generator reads a fresh copy into memory for every request, edits that copy and returns it. It never writes here, never stores a completed document and never reuses a previous download.
- Each master's SHA-256 is pinned in its template module. If the file on disk differs, or its placeholders, table or highlight counts differ from the module's `expected` values, generation stops with an error and no file is downloaded.
- The folder ships with the dashboard code, so masters survive restarts and redeployments. Commit a new master together with its module.

## Registered masters

| Document | File | Module |
|---|---|---|
| Compliance Monitoring Programme | `compliance-monitoring-programme.master.docx` | `source/lib/master-documents/compliance-monitoring-programme.ts` |
| Compliance Procedures Document | `compliance-procedures-document.master.docx` | `source/lib/master-documents/compliance-procedures-document.ts` |
| Regulatory Business Plan | `regulatory-business-plan.master.docx` | `source/lib/master-documents/regulatory-business-plan.ts` |
| Financial Crime Procedures | `financial-crime-procedures.master.docx` | `source/lib/master-documents/financial-crime-procedures.ts` (uses `name-only.ts`) |
| Mitigation Statement | `mitigation-statement.master.docx` | `source/lib/master-documents/mitigation-statement.ts` (uses `name-only.ts`) |
| Organisational Structure Chart | `organisational-structure-chart.master.docx` | `source/lib/master-documents/organisational-structure-chart.ts` |

Fields used by more than one master (company name, registration number, registered office, trading address, VAT number, telephone and email) live in `source/lib/master-documents/company-fields.ts`. Proposal details (stock count, prices, directors, SMF29 director, responsibilities) are read through `source/lib/master-documents/proposal.ts`.

## Adding the next master

The shared engine (`source/lib/master-documents/engine.ts`) and the route (`/api/documents/master`) do not change.

1. Copy the original `.docx` here as `<id>.master.docx` and mark it read-only. Do not edit or re-save it.
2. Add `source/lib/master-documents/<id>.ts` exporting a `MasterTemplate`:
   - `id`, `name`, `file`, `sha256` (of the file you copied);
   - `fields`: the saved company fields it needs, each with the message shown when blank. Optional per field: `fix` (the Company Details input the “Fix in Company Details” link focuses, matching a `data-field` attribute in the form; defaults to `key`), `maxLength` (default 160), `hint` (a short on-screen explanation, never written to Word). `read` may return `{missing, fix}` instead of a value when the reason is more specific than “blank” (see the VAT field);
   - `removableElements`: exact elements it may delete (for example the yellow highlight);
   - `filename`: the download name;
   - `apply(doc, values)`: locate each placeholder with `doc.paragraphs` / `doc.tables()`, call `doc.replaceText(paragraph, placeholder, value)` and `doc.removeElement(paragraph, element)`, and assert every count with `doc.expect(...)`. Keep table logic and highlight rules in this module;
   - `review(values)` (optional): notes for values long enough to need a manual layout check;
   - `notes` (optional): fixed review notes shown on the document's card only, never in the Word file.
3. Add it to the array in `source/lib/master-documents/registry.ts`. It then appears as a card on the Documents page with its own readiness check; the page itself needs no change.
4. If it needs a company field that does not exist yet, add that one field to `Company` (`source/lib/model.ts`), the save schema (`source/app/api/data/route.ts`) and the Company Details form (`source/app/dashboard.tsx`). Keep it optional.
5. Copy `tests/master-documents.test.cjs` or `tests/master-documents-procedures.test.cjs` as the pattern: assert the substitution counts, unchanged surrounding text and formatting, no leftover placeholders or highlights, the unchanged master hash and a mismatch case.
6. Render the master and sample outputs in Microsoft Word, compare page counts and the pages that carry replacements, and set the `review` thresholds from what you measured.
7. `npm --prefix dashboard run typecheck && npm --prefix dashboard run build && npm --prefix dashboard test`.

## Compliance Monitoring Programme layout check (18 December 2026, Microsoft Word)

The unchanged master layout was used; no pagination controls, font, margin or table changes were needed.

| Rendered | Pages | Schedule heading, header and 13 rows |
|---|---|---|
| Master | 16 | all on page 16 |
| Example Motor Group Ltd / Alex Taylor | 16 | all on page 16 |
| A & B Motors Ltd / Anne-Marie O’Neill | 16 | all on page 16 |
| Accented names | 16 | all on page 16 |
| 80-character company name and 60-character director name (wide capitals) | 16 | all on page 16 |
| 100-character company name or 70-character director name (wide capitals) | 17 | spills to an extra page |

Names longer than 80 characters (company) or 60 characters (director) are therefore still generated, unshrunk and untruncated, but the dashboard flags them for a manual check in Word.

## Compliance Procedures Document rules

- Nine replacements in seven paragraphs: company name ×6, company number ×1, registered office address ×1, VAT number ×1. All thirteen yellow highlights are removed. The module asserts each count, the location of each name, and the exact wording of the registration paragraph before anything is produced.
- The registered office address is the saved address parts joined with commas in one line. Both line breaks and the “Registered in England and Wales:”, “Registered Office:” and “VAT No:” labels are kept.
- VAT: `vatRegistered` is `yes`, `no` or unset. Unset blocks this document and asks for an answer; it is never read as “No”. `yes` needs a saved number. `no` writes `vatMask` (`XXXXXXXXX`, exported from the module) even if an old number is still stored.
- “(FCA No. XXXXX)” is sample wording, not a field. It is asserted to be present and unhighlighted, and is never changed.
- No director details are inserted. Missing SMF29 details do not block this document, and missing VAT details do not block the Compliance Monitoring Programme.

## Compliance Procedures Document layout check (18 December 2026, Microsoft Word)

The unchanged master layout was used. Every render below has 11 pages with “Statement” and “Diversity and Inclusion” on page 7 and the “Website footer” section on page 11, as in the master.

| Rendered | Pages |
|---|---|
| Master | 11 |
| Example Motor Group Ltd, 01234567, two-line Leeds address, VAT number | 11 |
| A & B Motors Ltd, SC045678, not VAT registered (`XXXXXXXXX`) | 11 |
| Accented name with a 150-character address | 11 |
| Company names of 60, 80 and 100 wide capitals | 11 |
| Company names of 120 and 160 wide capitals | 11, but “Diversity and Inclusion” moves from page 7 to page 8 |
| Addresses of 100 to 400 characters | 11 |

Company names longer than 100 characters are therefore still generated in full but flagged for a manual check in Word.

## Categories in Documents

`source/lib/master-documents/categories.ts` groups documents for display. All six masters are in one category, `fca-application-documents` ("FCA Application Documents"). To put a new master in a category, add its registry ID to that category's `templateIds`; to add a category, add another entry. The Documents page draws whatever the server sends and needs no change. A category is a display grouping only: IDs, files and endpoints do not move. The module refuses to load if a document is listed twice or is not registered.

## Proposal details

There is no proposal import. Staff enter the values from the company's proposal in Documents → Proposal details, tick the confirmation and save. They are stored inside that company's record (`company.proposal`, which names its own company ID) and re-read on the server for every download. The Regulatory Business Plan and the Organisational Structure Chart stay paused until the details are confirmed. The other four documents never depend on them.

| Proposal detail | Used for |
|---|---|
| Current vehicle stock count | Business plan Section 4 target: count + 10, e.g. 37 gives "47+" |
| Lowest and highest vehicle selling price | Business plan Section 7 ("£7,500 - £24,995") and the closing market section ("£7,500 and £24,995") |
| Directors (name, years, areas of experience) | Business plan Section 8, one bullet each; chart director lines |
| Director for SMF29 and status | Chart statement; kept in step with Company Details, which the Monitoring Programme uses |
| Responsibilities (six lines, each given to a person or marked not applicable) | Chart responsibility groups |

## Regulatory Business Plan rules

- 32 company-name fields (27 + 1 + 3 + 1 by spelling), 74 yellow highlights in 42 paragraphs and 5 tables are checked before anything is produced.
- Section 1 is left exactly as in the master, bracketed prompts included. Only the highlighted name in "These documents set out…" is filled.
- Six headings start a new page with a real page-break-before property. The 50 empty spacer paragraphs directly above them are removed (8, 14, 1, 6, 15, 6).
- Left for manual review, unchanged: "Firm Reference Number xxxxxx", "FCA No. XXXXX", "(insert link to privacy policy)", the example names, dates and commission figures. The master has no space in "please contact(Insert Dealer Name)"; the output keeps that and the card says so.

Word check, 18 December 2026: master 68 pages; outputs 68 pages (70 with an 86-character name). Page starts at pages 11, 23, 34, 47, 56 and 68, each at the top of its page with the previous text ending on the page before. Still correct with Section 1 lengthened by one page and by five pages in test copies.

## Financial Crime Procedures and Mitigation Statement rules

Only the company name is used: four fields in Financial Crime Procedures (title, Introduction, Policy Statement, Certification of Compliance) and one in the Mitigation Statement title. Word check: 5 and 3 pages, the same as the masters, including with an 86-character name.

## Organisational Structure Chart rules

- One "Director – name" line per director. "Sole Director" is kept for one director and removed for more.
- The SMF29 director is chosen in Proposal details (never defaulted) and must match Company Details exactly, or the chart is paused and both values are shown.
- Lines given to the SMF29 director stay under their statement. Lines given to anyone else are listed under that person. A line marked "does not apply" is left out. Every line must be settled.
- Word check: one page up to 23 lines (for example five directors each with their own group). 26 lines runs to a second page; the card then warns staff to check the layout. Nothing is shortened or shrunk.
