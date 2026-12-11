'use client';

import { jsPDF } from 'jspdf';
import {
  BUSINESS_INFO,
  FastagApplicationRecord,
  ApplicationDocumentRecord,
  STATUS_CONFIG,
  formatTimestamp,
  formatBytes,
} from './constants';

export function downloadApplicationReceiptPdf(
  app: FastagApplicationRecord,
  docs: ApplicationDocumentRecord[]
) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  // Header Navy Banner
  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageW, 96, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(BUSINESS_INFO.name, 40, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Official Service Application Acknowledgement Receipt', 40, 62);
  doc.text(`Ref: ${app.referenceNo}`, pageW - 40, 42, { align: 'right' });
  doc.text(`Status: ${STATUS_CONFIG[app.status]?.label || app.status}`, pageW - 40, 62, {
    align: 'right',
  });

  // Body Metadata
  let y = 130;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Application & Applicant Details', 40, y);

  doc.setDrawColor(226, 232, 240);
  doc.line(40, y + 8, pageW - 40, y + 8);
  y += 28;

  const rows: [string, string][] = [
    ['Reference Number', app.referenceNo],
    ['Service Requested', app.serviceTitle],
    ['Application Status', STATUS_CONFIG[app.status]?.label || app.status],
    ['Applicant Name', app.citizenName],
    ['Applicant Email', app.citizenEmail],
    ['Mobile Number', app.citizenPhone],
    ['Vehicle Number', app.vehicleNumber],
    ['Vehicle Class', app.vehicleClass],
    ['FASTag Issuer / Bank', app.fastagBank],
    ['Tag / Account ID', app.tagOrAccountId || 'Not specified'],
    ['Submitted Date', formatTimestamp(app.createdAt)],
    ['Last Updated', formatTimestamp(app.updatedAt)],
  ];

  doc.setFontSize(10);
  rows.forEach(([label, val]) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(label, 40, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(val, pageW - 240);
    doc.text(wrapped, 200, y);
    y += Math.max(20, wrapped.length * 14 + 4);
  });

  if (app.staffRemarks) {
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(11, 31, 58);
    doc.text('Processing Remarks', 40, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    const remarkLines = doc.splitTextToSize(app.staffRemarks, pageW - 80);
    doc.text(remarkLines, 40, y);
    y += remarkLines.length * 14 + 10;
  }

  // Attached Documents
  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(11, 31, 58);
  doc.text(`Attached Documents (${docs.length})`, 40, y);
  doc.line(40, y + 6, pageW - 40, y + 6);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  if (docs.length === 0) {
    doc.setTextColor(100, 116, 139);
    doc.text('No supporting documents attached.', 40, y);
    y += 18;
  } else {
    docs.forEach((d, idx) => {
      if (y > 730) {
        doc.addPage();
        y = 50;
      }
      doc.setTextColor(15, 23, 42);
      doc.text(`${idx + 1}. ${d.docType} — ${d.fileName} (${formatBytes(d.sizeBytes)})`, 40, y);
      y += 16;
    });
  }

  // Footer
  const footerY = 780;
  doc.setDrawColor(226, 232, 240);
  doc.line(40, footerY - 14, pageW - 40, footerY - 14);
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `${BUSINESS_INFO.name} (${BUSINESS_INFO.founder}) · ${BUSINESS_INFO.address}`,
    40,
    footerY
  );
  doc.text(
    `Helpline: ${BUSINESS_INFO.phones.join(' / ')} · Email: ${BUSINESS_INFO.email}`,
    40,
    footerY + 13
  );

  doc.save(`FASTAG-SOLUTIONS-Receipt-${app.referenceNo}.pdf`);
}

export function downloadOperationsReportPdf(
  title: string,
  apps: FastagApplicationRecord[],
  filterNote: string
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageW, 74, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`${BUSINESS_INFO.name} — ${title}`, 36, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Generated: ${new Date().toLocaleString('en-IN')} · Scope: ${filterNote} · Total Records: ${apps.length}`,
    36,
    54
  );

  let y = 104;
  const cols = [
    { label: 'Reference', x: 36, w: 96 },
    { label: 'Citizen', x: 136, w: 120 },
    { label: 'Mobile', x: 260, w: 86 },
    { label: 'Vehicle No.', x: 350, w: 92 },
    { label: 'Service', x: 446, w: 155 },
    { label: 'Bank', x: 605, w: 105 },
    { label: 'Status', x: 714, w: 92 },
  ];

  const drawTableHeader = (topY: number) => {
    doc.setFillColor(241, 245, 249);
    doc.rect(32, topY - 14, pageW - 64, 22, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    cols.forEach((c) => doc.text(c.label, c.x, topY));
  };

  drawTableHeader(y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);

  if (apps.length === 0) {
    doc.setTextColor(100, 116, 139);
    doc.text('No application records match the selected filter criteria.', 36, y);
  } else {
    apps.forEach((a) => {
      if (y > 540) {
        doc.addPage();
        y = 52;
        drawTableHeader(y);
        y += 22;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
      }
      doc.setTextColor(15, 23, 42);
      doc.text(a.referenceNo, cols[0].x, y);
      doc.text(a.citizenName.slice(0, 22), cols[1].x, y);
      doc.text(a.citizenPhone.slice(0, 15), cols[2].x, y);
      doc.text(a.vehicleNumber.slice(0, 16), cols[3].x, y);
      doc.text(a.serviceTitle.slice(0, 30), cols[4].x, y);
      doc.text(a.fastagBank.slice(0, 18), cols[5].x, y);
      doc.text(STATUS_CONFIG[a.status]?.label || a.status, cols[6].x, y);
      doc.setDrawColor(226, 232, 240);
      doc.line(32, y + 6, pageW - 32, y + 6);
      y += 20;
    });
  }

  doc.save(`FASTAG-SOLUTIONS-Report-${Date.now()}.pdf`);
}

export function downloadApplicationsCsv(apps: FastagApplicationRecord[]) {
  const headers = [
    'Reference No',
    'Citizen Name',
    'Email',
    'Phone',
    'Vehicle Number',
    'Vehicle Class',
    'Service',
    'FASTag Bank',
    'Tag ID',
    'Status',
    'Staff Remarks',
    'Created At',
  ];
  const escape = (v: unknown) => {
    const s = String(v ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const lines = [
    headers.map(escape).join(','),
    ...apps.map((a) =>
      [
        a.referenceNo,
        a.citizenName,
        a.citizenEmail,
        a.citizenPhone,
        a.vehicleNumber,
        a.vehicleClass,
        a.serviceTitle,
        a.fastagBank,
        a.tagOrAccountId,
        STATUS_CONFIG[a.status]?.label || a.status,
        a.staffRemarks,
        formatTimestamp(a.createdAt),
      ]
        .map(escape)
        .join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `FASTAG-SOLUTIONS-Applications-${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
