import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { env } from '@/config/env';

export interface ReportColumn {
  header: string;
  key: string;
  width?: number; // excel width
  align?: 'left' | 'right' | 'center';
  money?: boolean;
}

export interface ReportMeta {
  title: string;
  subtitle?: string;
  columns: ReportColumn[];
  rows: Array<Record<string, unknown>>;
  summary?: Array<{ label: string; value: string }>;
}

function formatCell(value: unknown, money?: boolean): string {
  if (value === null || value === undefined) return '-';
  if (money && typeof value === 'number') {
    return `${env.currency} ${value.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (value instanceof Date) return value.toLocaleDateString();
  return String(value);
}

/** Render any tabular report to a landscape A4 PDF buffer. */
export function reportToPdf(meta: ReportMeta): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageLeft = doc.page.margins.left;
    const pageRight = doc.page.width - doc.page.margins.right;
    const usableWidth = pageRight - pageLeft;

    doc.fontSize(18).font('Helvetica-Bold').text('RIMS Restaurant', { align: 'left' });
    doc.fontSize(13).font('Helvetica-Bold').text(meta.title);
    if (meta.subtitle) doc.fontSize(9).font('Helvetica').fillColor('#555').text(meta.subtitle);
    doc.fillColor('#000');
    doc.fontSize(8).font('Helvetica').text(`Generated: ${new Date().toLocaleString()}`);
    doc.moveDown(0.6);

    const totalWidthUnits = meta.columns.reduce((sum, c) => sum + (c.width ?? 15), 0);
    const colX: number[] = [];
    let x = pageLeft;
    const colWidths = meta.columns.map((c) => {
      const w = ((c.width ?? 15) / totalWidthUnits) * usableWidth;
      colX.push(x);
      x += w;
      return w;
    });

    const drawRow = (cells: string[], opts: { bold?: boolean; fill?: boolean } = {}) => {
      const rowTop = doc.y;
      const heights = cells.map((text, i) =>
        doc.font(opts.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(8).heightOfString(text, {
          width: colWidths[i] - 6,
        }),
      );
      const rowHeight = Math.max(...heights, 12) + 4;

      if (doc.y + rowHeight > doc.page.height - doc.page.margins.bottom) {
        doc.addPage({ size: 'A4', layout: 'landscape', margin: 36 });
      }

      if (opts.fill) {
        doc.rect(pageLeft, doc.y - 1, usableWidth, rowHeight).fill('#f0f0f0');
        doc.fillColor('#000');
      }

      cells.forEach((text, i) => {
        doc
          .font(opts.bold ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(8)
          .text(text, colX[i] + 3, rowTop + 1, {
            width: colWidths[i] - 6,
            align: meta.columns[i].align ?? 'left',
          });
      });
      doc.y = rowTop + rowHeight;
      doc
        .moveTo(pageLeft, doc.y)
        .lineTo(pageRight, doc.y)
        .strokeColor('#dddddd')
        .lineWidth(0.5)
        .stroke()
        .strokeColor('#000');
    };

    drawRow(meta.columns.map((c) => c.header), { bold: true, fill: true });
    if (meta.rows.length === 0) {
      doc.moveDown(0.5).fontSize(9).font('Helvetica-Oblique').text('No records for the selected period.');
    } else {
      meta.rows.forEach((row) => {
        drawRow(meta.columns.map((c) => formatCell(row[c.key], c.money)));
      });
    }

    if (meta.summary && meta.summary.length > 0) {
      doc.moveDown(0.8);
      doc.fontSize(10).font('Helvetica-Bold').text('Summary');
      doc.moveDown(0.2);
      meta.summary.forEach((s) => {
        doc.fontSize(9).font('Helvetica').text(`${s.label}: `, { continued: true });
        doc.font('Helvetica-Bold').text(s.value);
      });
    }

    doc.end();
  });
}

/** Render any tabular report to an .xlsx buffer. */
export async function reportToExcel(meta: ReportMeta): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'RIMS';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(meta.title.slice(0, 28) || 'Report');

  sheet.mergeCells(1, 1, 1, meta.columns.length);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = `RIMS Restaurant — ${meta.title}`;
  titleCell.font = { size: 14, bold: true };

  if (meta.subtitle) {
    sheet.mergeCells(2, 1, 2, meta.columns.length);
    const sub = sheet.getCell(2, 1);
    sub.value = meta.subtitle;
    sub.font = { size: 10, italic: true, color: { argb: 'FF666666' } };
  }

  const headerRowIndex = meta.subtitle ? 4 : 3;
  const headerRow = sheet.getRow(headerRowIndex);
  meta.columns.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.header;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
    cell.alignment = { horizontal: col.align ?? 'left' };
    sheet.getColumn(i + 1).width = col.width ?? 18;
  });
  headerRow.commit();

  meta.rows.forEach((row, r) => {
    const excelRow = sheet.getRow(headerRowIndex + 1 + r);
    meta.columns.forEach((col, i) => {
      const cell = excelRow.getCell(i + 1);
      const raw = row[col.key];
      cell.value = (raw === null || raw === undefined ? '' : (raw as ExcelJS.CellValue));
      if (col.money && typeof raw === 'number') cell.numFmt = '#,##0.00';
      cell.alignment = { horizontal: col.align ?? 'left' };
    });
    excelRow.commit();
  });

  if (meta.summary && meta.summary.length > 0) {
    let r = headerRowIndex + meta.rows.length + 3;
    sheet.getCell(r, 1).value = 'Summary';
    sheet.getCell(r, 1).font = { bold: true };
    meta.summary.forEach((s) => {
      r += 1;
      sheet.getCell(r, 1).value = s.label;
      sheet.getCell(r, 1).font = { bold: true };
      sheet.getCell(r, 2).value = s.value;
    });
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
