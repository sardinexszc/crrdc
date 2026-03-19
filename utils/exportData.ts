import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import 'jspdf/dist/jspdf.umd.min.js';

export interface ExportOptions {
  fileName: string;
  sheetName?: string;
}

/**
 * Export data to Excel format
 */
export const exportToExcel = (data: any[], options: ExportOptions) => {
  if (data.length === 0) {
    alert('No data to export');
    return;
  }

  try {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    
    // Auto-size columns based on content with wrapping support
    const columns = Object.keys(data[0]);
    const maxColumnWidths = columns.map((key) => {
      const headerLength = String(key).length;
      const cellLength = data.reduce((max, row) => {
        const value = row[key];
        const str = value === null || value === undefined ? '' : String(value);
        return Math.max(max, str.length);
      }, 0);
      const raw = Math.max(headerLength, cellLength, 10);
      // Cap width to keep sheets readable, allow wrap for long text
      return Math.min(raw, 40);
    });

    worksheet['!cols'] = maxColumnWidths.map((wch) => ({ wch }));

    // Enable wrap text for all cells (best effort)
    Object.keys(worksheet).forEach((cellKey) => {
      if (cellKey.startsWith('!')) return;
      const cell = worksheet[cellKey] as XLSX.CellObject & { s?: any };
      cell.s = cell.s || {};
      cell.s.alignment = { wrapText: true, vertical: 'top' };
    });
    
    XLSX.utils.book_append_sheet(workbook, worksheet, options.sheetName || 'Data');
    XLSX.writeFile(workbook, `${options.fileName}.xlsx`);
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    alert('Error exporting data to Excel');
  }
};

/**
 * Export data to PDF format
 */
export const exportToPDF = (data: any[], options: ExportOptions) => {
  if (data.length === 0) {
    alert('No data to export');
    return;
  }

  try {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    const sanitizeValue = (value: any) => {
      if (value === null || value === undefined) return '';
      if (Array.isArray(value)) return value.join(', ');
      if (typeof value === 'object') return JSON.stringify(value);
      return String(value).replace(/\s+/g, ' ').trim();
    };

    const columns = Object.keys(data[0]);
    const rows = data.map((item) => columns.map((col) => sanitizeValue(item[col])));

    // Add title
    doc.setFontSize(14);
    doc.text(options.fileName, 14, 10);

    autoTable(doc, {
      head: [columns],
      body: rows,
      startY: 16,
      theme: 'striped',
      styles: {
        fontSize: 8,
        cellPadding: 2,
        overflow: 'linebreak',
        cellWidth: 'wrap',
      },
      headStyles: {
        fillColor: [66, 133, 244],
        textColor: 255,
        fontStyle: 'bold',
      },
      margin: { left: 10, right: 10 },
    });

    doc.save(`${options.fileName}.pdf`);
  } catch (error) {
    console.error('Error exporting to PDF:', error);
    alert('Error exporting data to PDF');
  }
};

/**
 * Detect duplicate entries based on specified fields
 */
export const findDuplicates = (
  data: any[],
  compareFields: string[]
): { duplicates: any[], unique: any[] } => {
  const seen = new Set<string>();
  const duplicates: any[] = [];
  const unique: any[] = [];

  data.forEach((item) => {
    const key = compareFields
      .map((field) => String(item[field] || ''))
      .join('|');

    if (seen.has(key)) {
      duplicates.push(item);
    } else {
      seen.add(key);
      unique.push(item);
    }
  });

  return { duplicates, unique };
};

/**
 * Normalize data by removing duplicates and sorting
 */
export const normalizeData = (
  data: any[],
  deduplicateFields: string[]
): any[] => {
  const { unique } = findDuplicates(data, deduplicateFields);
  return unique.sort((a, b) => {
    // Sort by first deduplication field
    const aVal = String(a[deduplicateFields[0]] || '');
    const bVal = String(b[deduplicateFields[0]] || '');
    return aVal.localeCompare(bVal);
  });
};
