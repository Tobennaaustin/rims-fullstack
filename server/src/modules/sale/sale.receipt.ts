import PDFDocument from 'pdfkit';
import { env } from '@/config/env';

interface ReceiptItem {
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface ReceiptData {
  receiptNo: string;
  saleDate: Date | string;
  cashier: string;
  customer?: string | null;
  items: ReceiptItem[];
  subTotal: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  amountPaid: number;
  changeGiven: number;
  paymentMethod: string;
}

function fmt(amount: number): string {
  return `${env.currency} ${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Render a point-of-sale receipt as a narrow-format PDF buffer. */
export function generateReceiptPdf(data: ReceiptData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // 80mm-style receipt width.
    const doc = new PDFDocument({ size: [226, 700], margin: 12 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const left = doc.page.margins.left;
    const right = left + width;

    doc.fontSize(14).font('Helvetica-Bold').text('RIMS RESTAURANT', { align: 'center' });
    doc.fontSize(8).font('Helvetica').text('Sales Receipt', { align: 'center' });
    doc.moveDown(0.5);

    const date = new Date(data.saleDate);
    doc.fontSize(8).font('Helvetica');
    doc.text(`Receipt: ${data.receiptNo}`);
    doc.text(`Date: ${date.toLocaleString()}`);
    doc.text(`Cashier: ${data.cashier}`);
    if (data.customer) doc.text(`Customer: ${data.customer}`);

    const hr = () => {
      doc.moveTo(left, doc.y).lineTo(right, doc.y).dash(1, { space: 2 }).stroke().undash();
      doc.moveDown(0.4);
    };

    doc.moveDown(0.3);
    hr();

    doc.font('Helvetica-Bold').fontSize(8);
    doc.text('Item', left, doc.y, { continued: true });
    doc.text('Amount', { align: 'right' });
    doc.font('Helvetica');
    hr();

    data.items.forEach((item) => {
      doc.text(item.productName, left, doc.y, { width });
      doc.text(`${item.quantity} x ${fmt(item.unitPrice)}`, left, doc.y, { continued: true });
      doc.text(fmt(item.subtotal), { align: 'right' });
      doc.moveDown(0.2);
    });

    hr();

    const row = (label: string, value: string, bold = false) => {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica');
      doc.text(label, left, doc.y, { continued: true });
      doc.text(value, { align: 'right' });
    };

    row('Subtotal', fmt(data.subTotal));
    row(`VAT (${(data.vatRate * 100).toFixed(1)}%)`, fmt(data.vatAmount));
    row('TOTAL', fmt(data.totalAmount), true);
    doc.moveDown(0.2);
    row('Paid', fmt(data.amountPaid));
    row('Change', fmt(data.changeGiven));
    row('Method', data.paymentMethod);

    doc.moveDown(0.5);
    hr();
    doc.fontSize(8).font('Helvetica').text('Thank you for your patronage!', { align: 'center' });

    doc.end();
  });
}
