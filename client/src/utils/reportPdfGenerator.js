import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency } from './formatters';

/**
 * Generates and downloads an executive Sales & Financial Analytics PDF report.
 *
 * @param {Object} options
 * @param {string} options.outletName - Name of current outlet scope
 * @param {string} options.outletCode - Code of outlet (e.g. OUT-DT)
 * @param {string} options.startDate - Selected start date filter (YYYY-MM-DD or empty)
 * @param {string} options.endDate - Selected end date filter (YYYY-MM-DD or empty)
 * @param {Array} options.topItems - Array of top selling items
 * @param {Array} options.chainRevenue - Array of outlet revenue breakdown (HQ Admin only)
 * @param {boolean} options.isHqAdmin - Whether current user is HQ Admin
 * @param {Object} options.user - Current user object { name, role, email }
 */
export const generateReportPdf = ({
  outletName = 'Central HQ',
  outletCode = 'HQ-MAIN',
  startDate = '',
  endDate = '',
  topItems = [],
  chainRevenue = [],
  isHqAdmin = false,
  user = {}
}) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let currentY = margin;

  // Colors
  const primaryColor = [30, 41, 59]; // Slate 800
  const accentColor = [59, 130, 246]; // Blue 500
  const secondaryColor = [100, 116, 139]; // Slate 500
  const lightBg = [248, 250, 252]; // Slate 50
  const borderColor = [226, 232, 240]; // Slate 200

  doc.setFillColor(...accentColor);
  doc.rect(0, 0, pageWidth, 4, 'F');

  currentY += 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...primaryColor);
  doc.text('RELAY HQ', margin, currentY + 6);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...secondaryColor);
  doc.text('Central Multi-Outlet Food & Beverage Management System', margin, currentY + 11);

  const reportType = isHqAdmin ? 'EXECUTIVE CHAIN REPORT' : 'STORE PERFORMANCE REPORT';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...accentColor);
  doc.text(reportType, pageWidth - margin, currentY + 6, { align: 'right' });

  const generatedDateStr = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...secondaryColor);
  doc.text(`Generated: ${generatedDateStr}`, pageWidth - margin, currentY + 11, { align: 'right' });

  currentY += 18;

  // Horizontal divider
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.5);
  doc.line(margin, currentY, pageWidth - margin, currentY);

  currentY += 6;
  const panelHeight = 18;
  doc.setFillColor(...lightBg);
  doc.roundedRect(margin, currentY, pageWidth - (margin * 2), panelHeight, 2, 2, 'F');
  doc.setDrawColor(...borderColor);
  doc.roundedRect(margin, currentY, pageWidth - (margin * 2), panelHeight, 2, 2, 'S');

  const col1X = margin + 5;
  const col2X = margin + 52;
  const col3X = margin + 110;

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...secondaryColor);
  doc.text('STORE SCOPE', col1X, currentY + 6);
  doc.setFontSize(9);
  doc.setTextColor(...primaryColor);
  doc.text(`${outletName} (${outletCode})`, col1X, currentY + 12);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...secondaryColor);
  doc.text('PERIOD / DATE RANGE', col2X, currentY + 6);
  doc.setFontSize(9);
  doc.setTextColor(...primaryColor);
  const dateRangeText = startDate && endDate
    ? `${startDate}  to  ${endDate}`
    : startDate
    ? `From ${startDate}`
    : endDate
    ? `Until ${endDate}`
    : 'All Time (Cumulative)';
  doc.text(dateRangeText, col2X, currentY + 12);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...secondaryColor);
  doc.text('PREPARED FOR', col3X, currentY + 6);
  doc.setFontSize(9);
  doc.setTextColor(...primaryColor);
  const userText = user?.name ? `${user.name} [${user.role || 'Staff'}]` : 'Authorized Staff';
  doc.text(userText, col3X, currentY + 12);

  currentY += panelHeight + 8;

  const totalTopUnits = topItems.reduce((acc, item) => {
    return acc + Number(item.totalQuantitySold ?? item.totalSold ?? 0);
  }, 0);

  const totalTopRevenue = topItems.reduce((acc, item) => {
    return acc + Number(item.totalRevenueGenerated ?? item.totalRevenue ?? 0);
  }, 0);

  const totalChainRevenue = chainRevenue.reduce((acc, r) => acc + Number(r.totalRevenue || 0), 0);
  const totalChainOrders = chainRevenue.reduce((acc, r) => acc + Number(r.totalTransactions || 0), 0);
  const cards = isHqAdmin
    ? [
        { label: 'CHAIN REVENUE', val: formatCurrency(totalChainRevenue), sub: `${chainRevenue.length} Outlets Tracked` },
        { label: 'TOTAL ORDERS', val: totalChainOrders.toLocaleString(), sub: 'Completed Transactions' },
        { label: 'TOP ITEMS REVENUE', val: formatCurrency(totalTopRevenue), sub: `${totalTopUnits.toLocaleString()} units sold` },
        { label: 'BEST SELLER', val: topItems[0]?.itemName || topItems[0]?.name || 'N/A', sub: `${topItems[0]?.totalQuantitySold || 0} units` }
      ]
    : [
        { label: 'STORE TOP SALES', val: formatCurrency(totalTopRevenue), sub: 'From ranked items' },
        { label: 'UNITS DISPATCHED', val: totalTopUnits.toLocaleString(), sub: 'Volume sold' },
        { label: 'STAR PERFORMER', val: topItems[0]?.itemName || topItems[0]?.name || 'N/A', sub: `${topItems[0]?.totalQuantitySold || 0} units` }
      ];

  const cardGap = 4;
  const cardWidth = (pageWidth - (margin * 2) - ((cards.length - 1) * cardGap)) / cards.length;
  const cardHeight = 18;

  cards.forEach((c, idx) => {
    const cardX = margin + (idx * (cardWidth + cardGap));
    doc.setFillColor(...lightBg);
    doc.roundedRect(cardX, currentY, cardWidth, cardHeight, 1.5, 1.5, 'F');
    doc.setDrawColor(...borderColor);
    doc.roundedRect(cardX, currentY, cardWidth, cardHeight, 1.5, 1.5, 'S');

    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...secondaryColor);
    doc.text(c.label, cardX + 3.5, currentY + 5);

    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...primaryColor);
    const displayVal = doc.splitTextToSize(String(c.val), cardWidth - 7)[0];
    doc.text(displayVal, cardX + 3.5, currentY + 11);

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...secondaryColor);
    doc.text(c.sub, cardX + 3.5, currentY + 15.5);
  });

  currentY += cardHeight + 8;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text(`Top-Selling Menu Items (${outletName})`, margin, currentY);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...secondaryColor);
  doc.text('Ranked by total quantity sold and cumulative gross revenue generated', margin, currentY + 4.5);

  currentY += 6.5;

  const topItemsTableData = topItems.map((item, idx) => {
    const qty = Number(item.totalQuantitySold ?? item.totalSold ?? 0);
    const rev = Number(item.totalRevenueGenerated ?? item.totalRevenue ?? 0);
    const avgPrice = qty > 0 ? rev / qty : 0;
    const share = totalTopRevenue > 0 ? `${((rev / totalTopRevenue) * 100).toFixed(1)}%` : '0%';

    return [
      `#${idx + 1}`,
      item.sku || '—',
      item.itemName || item.name || 'Unnamed Item',
      item.category || 'Standard',
      qty.toLocaleString(),
      formatCurrency(avgPrice),
      formatCurrency(rev),
      share
    ];
  });

  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    head: [['Rank', 'SKU', 'Menu Item Name', 'Category', 'Units Sold', 'Avg Price', 'Gross Sales', 'Share']],
    body: topItemsTableData.length > 0 ? topItemsTableData : [['—', '—', 'No sales transactions recorded for this period', '—', '0', '$0.00', '$0.00', '0%']],
    theme: 'grid',
    headStyles: {
      fillColor: primaryColor,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left',
      cellPadding: 2.5
    },
    styles: {
      fontSize: 8,
      cellPadding: 2,
      textColor: primaryColor,
      lineColor: borderColor,
      lineWidth: 0.2
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14, fontStyle: 'bold' },
      1: { cellWidth: 22, font: 'courier' },
      2: { cellWidth: 'auto', fontStyle: 'bold' },
      3: { cellWidth: 24 },
      4: { halign: 'right', cellWidth: 20 },
      5: { halign: 'right', cellWidth: 22 },
      6: { halign: 'right', cellWidth: 24, fontStyle: 'bold', textColor: [15, 23, 42] },
      7: { halign: 'right', cellWidth: 16 }
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    }
  });

  currentY = doc.lastAutoTable.finalY + 10;

  if (isHqAdmin && chainRevenue.length > 0) {
    if (currentY + 50 > pageHeight - margin) {
      doc.addPage();
      currentY = margin + 6;
    }

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...primaryColor);
    doc.text('Cross-Outlet Financial Performance Breakdown', margin, currentY);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...secondaryColor);
    doc.text('Comparative revenue distribution and average transaction size across chain outlets', margin, currentY + 4.5);

    currentY += 6.5;

    const chainTableData = chainRevenue.map((outlet) => {
      const rev = Number(outlet.totalRevenue || 0);
      const orders = Number(outlet.totalTransactions || 0);
      const aov = Number(outlet.averageOrderValue || (orders > 0 ? rev / orders : 0));
      const share = totalChainRevenue > 0 ? `${((rev / totalChainRevenue) * 100).toFixed(1)}%` : '0%';

      return [
        outlet.outletCode || `OUT-${outlet.outletId}`,
        outlet.outletName || 'Outlet',
        orders.toLocaleString(),
        formatCurrency(aov),
        formatCurrency(rev),
        share
      ];
    });

    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [['Outlet Code', 'Store / Outlet Name', 'Orders (Tx)', 'Avg Order Value', 'Total Revenue', 'Chain Share']],
      body: chainTableData,
      theme: 'grid',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'left',
        cellPadding: 2.5
      },
      styles: {
        fontSize: 8,
        cellPadding: 2,
        textColor: primaryColor,
        lineColor: borderColor,
        lineWidth: 0.2
      },
      columnStyles: {
        0: { cellWidth: 26, font: 'courier', fontStyle: 'bold' },
        1: { cellWidth: 'auto', fontStyle: 'bold' },
        2: { halign: 'right', cellWidth: 24 },
        3: { halign: 'right', cellWidth: 30 },
        4: { halign: 'right', cellWidth: 32, fontStyle: 'bold' },
        5: { halign: 'right', cellWidth: 24 }
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      }
    });

    currentY = doc.lastAutoTable.finalY + 8;
  }

  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    doc.setDrawColor(...borderColor);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...secondaryColor);
    doc.text('Relay HQ System - Confidential & Proprietary Financial Document', margin, pageHeight - 7);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
  }
  const dateStamp = new Date().toISOString().split('T')[0];
  const sanitizedOutlet = outletCode.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `RelayHQ_Sales_Report_${sanitizedOutlet}_${dateStamp}.pdf`;

  doc.save(fileName);
  return fileName;
};
