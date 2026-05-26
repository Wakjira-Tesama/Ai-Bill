import { Injectable } from '@nestjs/common';
import PDFDocument = require('pdfkit');
import { StorageService } from '../storage/storage.service';

export interface ReceiptData {
  billName: string;
  provider: string;
  amount: number;
  currency: string;
  reference: string;
  transactionId: string;
  paidAt: Date;
  accountNumber: string;
}

@Injectable()
export class ReceiptService {
  constructor(private storage: StorageService) {}

  async generateAndUpload(data: ReceiptData): Promise<{ pdfUrl: string }> {
    const buffer = await this.generatePdf(data);
    const filename = `receipt-${data.transactionId}.pdf`;
    const pdfUrl = await this.storage.uploadBuffer(
      buffer,
      'receipts',
      filename,
      'application/pdf',
    );
    return { pdfUrl };
  }

  private generatePdf(data: ReceiptData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(22).text('Telebirr Payment Receipt', { align: 'center' });
      doc.moveDown();
      doc.fontSize(12);
      doc.text(`Bill: ${data.billName}`);
      doc.text(`Provider: ${data.provider}`);
      doc.text(`Account: ${data.accountNumber}`);
      doc.text(`Amount: ${data.amount} ${data.currency}`);
      doc.text(`Transaction ID: ${data.transactionId}`);
      doc.text(`Reference: ${data.reference}`);
      doc.text(`Paid at: ${data.paidAt.toISOString()}`);
      doc.moveDown();
      doc.text('Paid via Telebirr — Automated Bill Payment System', {
        align: 'center',
      });
      doc.end();
    });
  }
}
