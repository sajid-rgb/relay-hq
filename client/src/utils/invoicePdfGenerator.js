import { jsPDF } from 'jspdf';
import { formatCurrency } from './formatters';

/**
 * Generates and downloads an authentic 80mm thermal POS receipt PDF.
 * Styled to look exactly like a real restaurant/cafe thermal paper receipt slip.
 *
 * @param {Object} order - Order object containing details, items, tax, and totals
 */
export const generateInvoicePdf = (order) => {
  if (!order) return;

  const items = order.items || [];
  const receiptWidth = 80;
  const margin = 4.5;
  const printableWidth = receiptWidth - (margin * 2);
  const centerX = receiptWidth / 2;
  const rightX = receiptWidth - margin;

  const baseHeight = 115;
  const itemHeight = items.length * 8.5;
  const calculatedHeight = Math.max(130, Math.ceil(baseHeight + itemHeight));

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [receiptWidth, calculatedHeight]
  });

  let y = 6.5;

  const drawDashedDivider = (currentY, doubleLine = false) => {
    doc.setDrawColor(120, 120, 120);
    doc.setLineWidth(0.25);
    doc.setLineDashPattern([1.2, 1.2], 0);
    doc.line(margin, currentY, rightX, currentY);
    if (doubleLine) {
      doc.line(margin, currentY + 0.8, rightX, currentY + 0.8);
    }
    doc.setLineDashPattern([], 0); 
  };

  doc.setFont('courier', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);

  const outletTitle = (order.outletName || 'F&B STORE').toUpperCase();
  const splitTitle = doc.splitTextToSize(outletTitle, printableWidth);
  splitTitle.forEach((line) => {
    doc.text(line, centerX, y, { align: 'center' });
    y += 4;
  });

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(75, 85, 99);
  doc.text('RELAY HQ FOOD & BEVERAGE', centerX, y, { align: 'center' });
  y += 3.2;

  const outletCodeStr = order.outletCode ? `STORE: ${order.outletCode}` : `STORE #${order.outletId || 1}`;
  doc.text(outletCodeStr, centerX, y, { align: 'center' });
  y += 3.2;

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(31, 41, 55);
  doc.text('*** CUSTOMER SALES RECEIPT ***', centerX, y, { align: 'center' });
  y += 3.5;

  drawDashedDivider(y);
  y += 3.5;

  const formattedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleString('en-US', {
        dateStyle: 'short',
        timeStyle: 'short'
      })
    : new Date().toLocaleString();

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(31, 41, 55);

  const metaRows = [
    ['RECEIPT #:', order.receiptNumber || `REC-${order.id}`],
    ['ORDER ID:', `#${order.id}`],
    ['DATE/TIME:', formattedDate],
    ['CASHIER:', (order.cashierName || 'Staff').slice(0, 18)]
  ];

  metaRows.forEach(([label, val]) => {
    doc.text(label, margin, y);
    doc.setFont('courier', 'bold');
    doc.text(String(val), rightX, y, { align: 'right' });
    doc.setFont('courier', 'normal');
    y += 3.3;
  });

  y += 0.5;
  drawDashedDivider(y);
  y += 3.5;
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(17, 24, 39);

  doc.text('ITEM', margin, y);
  doc.text('QTY', rightX - 22, y, { align: 'center' });
  doc.text('AMOUNT', rightX, y, { align: 'right' });
  y += 2.8;

  drawDashedDivider(y);
  y += 3.5;
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);

  if (items.length === 0) {
    doc.text('No items recorded', margin, y);
    y += 5;
  } else {
    items.forEach((item) => {
      const name = item.name || item.itemName || 'Menu Item';
      const unitPrice = Number(item.unitPrice || 0);
      const qty = Number(item.quantity || 1);
      const subtotal = Number(item.subtotal || unitPrice * qty);
      doc.setFont('courier', 'bold');
      doc.setTextColor(17, 24, 39);
      const maxNameWidth = printableWidth - 25;
      const truncatedName = doc.splitTextToSize(name, maxNameWidth)[0];
      doc.text(truncatedName, margin, y);
      doc.text(formatCurrency(subtotal), rightX, y, { align: 'right' });
      y += 3.2;
      doc.setFont('courier', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(107, 114, 128);
      doc.text(`  ${qty} x ${formatCurrency(unitPrice)}`, margin, y);
      y += 4;
      doc.setFontSize(7.5);
    });
  }

  y += 0.5;
  drawDashedDivider(y);
  y += 3.5;
  const subtotal = Number(order.subtotal || 0);
  const tax = Number(order.taxAmount || 0);
  const total = Number(order.totalAmount || 0);

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(31, 41, 55);

  doc.text('SUBTOTAL:', margin, y);
  doc.text(formatCurrency(subtotal), rightX, y, { align: 'right' });
  y += 3.3;

  doc.text('TAX (VAT/SALES):', margin, y);
  doc.text(formatCurrency(tax), rightX, y, { align: 'right' });
  y += 3.5;

  drawDashedDivider(y);
  y += 3.8;
  doc.setFont('courier', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text('TOTAL:', margin, y);
  doc.text(formatCurrency(total), rightX, y, { align: 'right' });
  y += 3.5;

  drawDashedDivider(y, true);
  y += 4.5;
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(22, 101, 52);
  doc.text('STATUS: PAID (COMPLETE)', centerX, y, { align: 'center' });
  y += 4;

  doc.setFont('courier', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(75, 85, 99);
  doc.text('*** THANK YOU FOR YOUR VISIT ***', centerX, y, { align: 'center' });
  y += 3.2;
  doc.text('Please retain this slip for returns', centerX, y, { align: 'center' });
  y += 4;
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(75, 85, 99);
  const barcodeStr = `||| | ||||| || |||||| | |||`;
  doc.text(barcodeStr, centerX, y, { align: 'center' });
  y += 3.5;

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(156, 163, 175);
  doc.text(`* ${order.receiptNumber || order.id} *`, centerX, y, { align: 'center' });
  const cleanNum = String(order.receiptNumber || order.id).replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `Receipt_${cleanNum}.pdf`;

  doc.save(fileName);
  return fileName;
};

export const generateReceiptPdf = generateInvoicePdf;
