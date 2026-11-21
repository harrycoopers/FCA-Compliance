"""Build downloads/fca-application-document-tracker.xlsx from config/fca-application-documents.json.

The workbook mirrors the FCA list shown in the application documents guide (one source, two outputs).
No macros, no external links, no 009 Compliance prices and no pre-written policy text.
Run from the repository root: python docs/guide-batch-a-2026-11/build-tracker.py
"""
import json
import pathlib
from datetime import date

from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter

ROOT = pathlib.Path(__file__).resolve().parents[2]
data = json.loads((ROOT / "config" / "fca-application-documents.json").read_text(encoding="utf-8"))
checked = date.fromisoformat(data["checked"]).strftime("%-d %B %Y") if False else date.fromisoformat(data["checked"]).strftime("%d %B %Y").lstrip("0")

WINE, WINE_SOFT, CREAM, GOLD_SOFT, LINE = "4A1830", "F8EEE4", "FFF6E6", "FBECC8", "E2D2C0"
head_font = Font(name="Calibri", bold=True, color=CREAM, size=11)
head_fill = PatternFill("solid", fgColor=WINE)
title_font = Font(name="Calibri", bold=True, size=16, color=WINE)
note_font = Font(name="Calibri", italic=True, size=10, color="5F4D55")
thin = Side(style="thin", color=LINE)
box = Border(left=thin, right=thin, top=thin, bottom=thin)
wrap = Alignment(wrap_text=True, vertical="top")
FOOT = ("An administrative aid for organising your application pack. It is not an FCA form and does not replace the "
        "FCA's guidance or your own checks. 009 Compliance Ltd provides administrative assistance, not legal or regulatory "
        "advice. The FCA makes authorisation decisions.")


def header(ws, row, labels, widths):
    for col, (label, width) in enumerate(zip(labels, widths), start=1):
        cell = ws.cell(row=row, column=col, value=label)
        cell.font, cell.fill, cell.border = head_font, head_fill, box
        cell.alignment = Alignment(wrap_text=True, vertical="center")
        ws.column_dimensions[get_column_letter(col)].width = width
    ws.row_dimensions[row].height = 32


def title(ws, text, sub):
    ws["A1"] = text
    ws["A1"].font = title_font
    ws["A2"] = sub
    ws["A2"].font = note_font


def body(ws, first, last, cols):
    for r in range(first, last + 1):
        for c in range(1, cols + 1):
            cell = ws.cell(row=r, column=c)
            cell.border, cell.alignment = box, wrap


def validation(ws, options, ref):
    dv = DataValidation(type="list", formula1='"' + ",".join(options) + '"', allow_blank=True)
    dv.error, dv.errorTitle = "Choose a value from the list.", "Invalid entry"
    ws.add_data_validation(dv)
    dv.add(ref)


wb = Workbook()

# ------------------------------------------------------------------ Read me
ws = wb.active
ws.title = "Read me"
ws.column_dimensions["A"].width = 110
lines = [
    ("FCA application document tracker for motor dealers", title_font),
    (f"FCA list checked {checked}. Source: {data['source']['label']} — {data['source']['href']}", note_font),
    ("", None),
    ("What this workbook is for", Font(bold=True, size=12, color=WINE)),
    ("Track every form and document the FCA lists for a motor-dealer application: who owns it, what is outstanding and whether it is ready for review.", None),
    ("", None),
    ("How to use it", Font(bold=True, size=12, color=WINE)),
    ("1. Pack tracker: mark whether each item applies to your firm, then add an owner, due date, status and where the evidence is saved.", None),
    ("2. 'Ready for review?' shows Yes when an item's status is Final and nothing is listed as outstanding.", None),
    ("3. Business plan coverage: record where your plan covers each point the FCA expects from a motor dealer.", None),
    ("4. Consistency check: enter the same facts as they appear in each document; any difference is flagged 'Check'.", None),
    ("5. FCA questions log: after you submit, log each question from your case officer and the answer you sent.", None),
    ("", None),
    ("Check the FCA's pages before you rely on this list", Font(bold=True, size=12, color=WINE)),
    (f"Supporting material: {data['source']['href']}", None),
    (f"Motor dealers: {data['motorDealerSource']['href']}", None),
    ("Sample business plan: https://www.fca.org.uk/firms/authorisation/sample-business-plan", None),
    ("Preparing your financial information: https://www.fca.org.uk/firms/authorisation/apply/preparing-financial-information", None),
    ("", None),
    (FOOT, note_font),
]
for i, (text, font) in enumerate(lines, start=1):
    cell = ws.cell(row=i, column=1, value=text)
    cell.alignment = Alignment(wrap_text=True, vertical="top")
    if font:
        cell.font = font

# ------------------------------------------------------------------ Pack tracker
ws = wb.create_sheet("Pack tracker")
title(ws, "Pack tracker", f"Pre-filled with the FCA's list for motor-dealer applications (checked {checked}). Add the working columns for your firm.")
cols = ["Ref", "Item", "Where it goes", "What the FCA says", "FCA source", "Applies to us?", "Owner", "Due date", "Status",
        "Version / date", "Evidence location", "Outstanding action", "Ready for review?"]
header(ws, 4, cols, [7, 34, 20, 48, 16, 13, 16, 12, 15, 14, 26, 30, 12])
conditional = {"F06", "F07", "F08", "F09", "F10", "S11", "O01", "O02", "O03", "O04", "X01"}
rows = data["items"] + data["alsoRequired"]
for i, item in enumerate(rows):
    r = 5 + i
    source = item.get("source", data["source"])
    values = [item["ref"], item["item"], item["where"], item["note"], None, "Check" if item["ref"] in conditional else "Yes",
              None, None, "Not started", None, None, None,
              f'=IF(OR(F{r}="No",I{r}="Not applicable"),"n/a",IF(AND(I{r}="Final",L{r}=""),"Yes","No"))']
    for c, value in enumerate(values, start=1):
        ws.cell(row=r, column=c, value=value)
    link = ws.cell(row=r, column=5, value="FCA page")
    link.hyperlink, link.font = source["href"], Font(color="8A1F3C", underline="single")
    ws.cell(row=r, column=8).number_format = "DD/MM/YYYY"
last = 4 + len(rows)
body(ws, 5, last, len(cols))
for r in range(5, last + 1):
    for c in (1, 2):
        ws.cell(row=r, column=c).font = Font(bold=(c == 2), color="24161D")
    if ws.cell(row=r, column=1).value.startswith(("F",)):
        ws.cell(row=r, column=3).fill = PatternFill("solid", fgColor=WINE_SOFT)
    if ws.cell(row=r, column=1).value.startswith(("O",)):
        ws.cell(row=r, column=3).fill = PatternFill("solid", fgColor=GOLD_SOFT)
validation(ws, ["Yes", "No", "Check"], f"F5:F{last}")
validation(ws, ["Not started", "Drafting", "With reviewer", "Final", "Not applicable"], f"I5:I{last}")
dates = DataValidation(type="date", operator="greaterThan", formula1="DATE(2020,1,1)", allow_blank=True)
ws.add_data_validation(dates)
dates.add(f"H5:H{last}")
ws.conditional_formatting.add(f"M5:M{last}", CellIsRule(operator="equal", formula=['"Yes"'], fill=PatternFill("solid", fgColor="D9EFD9"), font=Font(bold=True, color="1E5B2C")))
ws.conditional_formatting.add(f"I5:I{last}", CellIsRule(operator="equal", formula=['"Final"'], fill=PatternFill("solid", fgColor="D9EFD9")))
ws.conditional_formatting.add(f"F5:F{last}", CellIsRule(operator="equal", formula=['"Check"'], fill=PatternFill("solid", fgColor="FFF1CC")))
ws.freeze_panes = "C5"
ws.auto_filter.ref = f"A4:{get_column_letter(len(cols))}{last}"
ws.cell(row=last + 2, column=1, value="Where it goes: 'Connect form' items are completed on Connect with your main application form; 'Supporting material' is sent with the application; the last four FCA items apply only if you will offer your own finance.").font = note_font
ws.cell(row=last + 3, column=1, value=FOOT).font = note_font
ws.print_title_rows = "4:4"
ws.page_setup.orientation = "landscape"
ws.page_setup.fitToWidth = 1
ws.sheet_properties.pageSetUpPr.fitToPage = True
ws.page_setup.fitToHeight = 0

# ------------------------------------------------------------------ Business plan coverage
ws = wb.create_sheet("Business plan coverage")
title(ws, "Business plan coverage", f"What the FCA expects to see from a motor dealer (checked {checked}). Record where your documents cover each point.")
header(ws, 4, ["Group", "FCA expectation", "Where we cover it (document, section or page)", "Status", "Notes"], [22, 62, 34, 15, 34])
groups = ([("Regulatory business plan", t) for t in data["businessPlan"]] + [("Other supporting material", t) for t in data["otherSupporting"]]
          + [("Consumer Duty requirements", t) for t in data["consumerDuty"]])
for i, (group, text) in enumerate(groups):
    r = 5 + i
    ws.cell(row=r, column=1, value=group)
    ws.cell(row=r, column=2, value=text)
    ws.cell(row=r, column=4, value="Not started")
last = 4 + len(groups)
body(ws, 5, last, 5)
validation(ws, ["Not started", "Drafting", "Covered", "Not applicable"], f"D5:D{last}")
ws.conditional_formatting.add(f"D5:D{last}", CellIsRule(operator="equal", formula=['"Covered"'], fill=PatternFill("solid", fgColor="D9EFD9")))
ws.freeze_panes = "C5"
ws.cell(row=last + 2, column=1, value=f"Sources: {data['motorDealerSource']['href']} (business plan and other supporting material); {data['source']['href']} (Consumer Duty requirements).").font = note_font

# ------------------------------------------------------------------ Consistency check
ws = wb.create_sheet("Consistency check")
title(ws, "Consistency check", "Enter each fact exactly as it appears in each document. 'Check' means at least one document differs from the application form.")
docs = ["Application form", "Business plan", "Forecasts", "Website", "Policies"]
header(ws, 4, ["Fact"] + docs + ["Match?"], [34, 24, 24, 20, 20, 20, 10])
facts = ["Legal name", "Trading names", "Directors", "Controllers and ownership percentages", "Regulated activities and permissions applied for",
         "Lenders and brokers you will work with", "How you are paid commission", "Fees charged to customers", "Forecast revenue (first year)"]
for i, fact in enumerate(facts):
    r = 5 + i
    ws.cell(row=r, column=1, value=fact).font = Font(bold=True)
    ws.cell(row=r, column=7, value=f'=IF(B{r}="","",IF(COUNTIFS(C{r}:F{r},"<>",C{r}:F{r},"<>"&B{r})=0,"Match","Check"))')
last = 4 + len(facts)
body(ws, 5, last, 7)
ws.conditional_formatting.add(f"G5:G{last}", CellIsRule(operator="equal", formula=['"Check"'], fill=PatternFill("solid", fgColor="FFE1DE"), font=Font(bold=True, color="8A1F3C")))
ws.conditional_formatting.add(f"G5:G{last}", CellIsRule(operator="equal", formula=['"Match"'], fill=PatternFill("solid", fgColor="D9EFD9")))
ws.freeze_panes = "B5"

# ------------------------------------------------------------------ FCA questions log
ws = wb.create_sheet("FCA questions log")
title(ws, "FCA questions log", "After you submit: log each question from your case officer, the evidence used and the answer sent.")
header(ws, 4, ["Date received", "Question (as asked)", "Response due", "Owner", "Evidence used", "Consistent with earlier material?", "Date sent", "Notes"],
       [13, 50, 13, 16, 30, 16, 12, 30])
body(ws, 5, 40, 8)
for col in ("A", "C", "G"):
    for r in range(5, 41):
        ws[f"{col}{r}"].number_format = "DD/MM/YYYY"
validation(ws, ["Yes", "No", "Not sure"], "F5:F40")
ws.freeze_panes = "B5"

wb["Pack tracker"].sheet_view.tabSelected = False
wb.active = 1
for sheet in wb.worksheets:
    sheet.sheet_view.showGridLines = sheet.title == "Read me"
wb.properties.title = "FCA application document tracker for motor dealers"
wb.properties.creator = "009 Compliance Ltd"
out = ROOT / "downloads" / "fca-application-document-tracker.xlsx"
out.parent.mkdir(exist_ok=True)
wb.save(out)
print(f"Saved {out} ({len(rows)} pack items)")
