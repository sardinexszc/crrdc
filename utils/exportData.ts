import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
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
    
    // Auto-size columns
    const columnWidths = Object.keys(data[0]).map((key) => ({
      wch: Math.max(key.length, 15),
    }));
    worksheet['!cols'] = columnWidths;
    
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

    const columns = Object.keys(data[0]);
    const rows = data.map((item) => columns.map((col) => {
      const value = item[col];
      // Handle arrays and objects
      if (Array.isArray(value)) {
        return value.join(', ');
      }
      if (typeof value === 'object' && value !== null) {
        return JSON.stringify(value);
      }
      return String(value || '');
    }));

    // Add title
    doc.setFontSize(14);
    doc.text(options.fileName, 14, 10);

    // Add table using autoTable plugin fallback
    let yPosition = 20;
    const pageHeight = doc.internal.pageSize.getHeight();
    const columnWidth = (doc.internal.pageSize.getWidth() - 28) / columns.length;

    // Header row
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.setFillColor(66, 133, 244);
    
    columns.forEach((col, index) => {
      doc.text(
        col.substring(0, 20),
        14 + index * columnWidth,
        yPosition,
        { maxWidth: columnWidth - 2 }
      );
    });

    // Data rows
    yPosition += 7;
    doc.setTextColor(0, 0, 0);
    let rowIndex = 0;

    rows.forEach((row) => {
      if (yPosition > pageHeight - 10) {
        doc.addPage();
        yPosition = 10;
        
        // Repeat header on new page
        doc.setTextColor(255, 255, 255);
        doc.setFillColor(66, 133, 244);
        columns.forEach((col, index) => {
          doc.text(
            col.substring(0, 20),
            14 + index * columnWidth,
            yPosition,
            { maxWidth: columnWidth - 2 }
          );
        });
        yPosition += 7;
        doc.setTextColor(0, 0, 0);
      }

      // Alternate row background
      if (rowIndex % 2 === 0) {
        doc.setFillColor(240, 240, 240);
        doc.rect(12, yPosition - 5, doc.internal.pageSize.getWidth() - 24, 6, 'F');
      }

      row.forEach((cell, index) => {
        doc.text(
          String(cell).substring(0, 20),
          14 + index * columnWidth,
          yPosition,
          { maxWidth: columnWidth - 2 }
        );
      });

      yPosition += 7;
      rowIndex++;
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
