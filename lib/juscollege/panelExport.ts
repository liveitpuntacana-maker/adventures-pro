import type { PanelRow } from "./db";

export type ExportInput = {
  rows: PanelRow[];
  /** Column titles in the page language, in table order, then "notes". */
  columns: string[];
  notesColumn: string;
  title: string;
  generated: string;
  count: string;
  filters: string;
  sheet: string;
  pendingArrival: string;
  pendingDeparture: string;
  formatDay: (iso: string) => string;
  formatStamp: (iso: string) => string;
  pickedLabel: (who: string | null, when: string) => string;
  fileDate: string;
};

function pickup(at: string | null, by: string | null, pending: string, input: ExportInput) {
  return at ? input.pickedLabel(by, input.formatStamp(at)) : pending;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5_000);
}

/** The list exactly as it is on screen (same order, same filters), landscape A4. */
export async function downloadPdf(input: ExportInput) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const autoTable = autoTableModule.default;
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(input.title, 28, 34);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(90);
  doc.text(`${input.generated} | ${input.count}`, 28, 49);
  if (input.filters) doc.text(input.filters, 28, 61, { maxWidth: 780 });

  autoTable(doc, {
    startY: input.filters ? 70 : 60,
    head: [input.columns],
    body: input.rows.map((r) => [
      r.ref,
      `${r.first_name} ${r.last_name}`,
      r.college,
      r.hotel,
      r.phone,
      r.email,
      `${input.formatDay(r.arrival_date)}\n${r.arrival_time}`,
      `${r.arrival_airline}\n${r.arrival_flight}`,
      `${input.formatDay(r.departure_date)}\n${r.departure_time}`,
      `${r.departure_airline}\n${r.departure_flight}`,
      pickup(r.arrival_picked_at, r.arrival_picked_by, input.pendingArrival, input),
      pickup(r.departure_picked_at, r.departure_picked_by, input.pendingDeparture, input),
    ]),
    styles: { fontSize: 7.5, cellPadding: 3, overflow: "linebreak", valign: "top" },
    headStyles: { fillColor: [10, 25, 47], textColor: 255, fontSize: 7.5 },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    margin: { left: 28, right: 28, bottom: 28 },
    rowPageBreak: "avoid",
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFontSize(7.5);
    doc.setTextColor(120);
    doc.text(`${page} / ${pages}`, doc.internal.pageSize.getWidth() - 28, doc.internal.pageSize.getHeight() - 14, {
      align: "right",
    });
  }

  download(doc.output("blob"), `juscollege-${input.fileDate}.pdf`);
}

/** The same rows as a spreadsheet. Dates are written as 2027-03-20 so Excel sorts them correctly. */
export async function downloadExcel(input: ExportInput) {
  const excelModule = (await import("exceljs")) as unknown as { default?: typeof import("exceljs") } & typeof import("exceljs");
  const ExcelJS = excelModule.default ?? excelModule;
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(input.sheet.slice(0, 31), { views: [{ state: "frozen", ySplit: 1 }] });

  const headers = [...input.columns, input.notesColumn];
  const widths = [9, 26, 24, 30, 18, 30, 17, 22, 17, 22, 28, 28, 40];
  sheet.columns = headers.map((header, i) => ({ header, width: widths[i] ?? 18 }));

  for (const r of input.rows) {
    sheet.addRow([
      r.ref,
      `${r.first_name} ${r.last_name}`,
      r.college,
      r.hotel,
      r.phone,
      r.email,
      `${r.arrival_date} ${r.arrival_time}`,
      `${r.arrival_airline} ${r.arrival_flight}`,
      `${r.departure_date} ${r.departure_time}`,
      `${r.departure_airline} ${r.departure_flight}`,
      pickup(r.arrival_picked_at, r.arrival_picked_by, input.pendingArrival, input),
      pickup(r.departure_picked_at, r.departure_picked_by, input.pendingDeparture, input),
      r.notes ?? "",
    ]);
  }

  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0A192F" } };
  header.alignment = { vertical: "middle", wrapText: true };
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };

  const buffer = await workbook.xlsx.writeBuffer();
  download(
    new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    `juscollege-${input.fileDate}.xlsx`,
  );
}
