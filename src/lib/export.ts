import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export type ExportFormat = 'png' | 'pdf';
export type ExportResolution = 'standard' | 'print'; // standard = 1x, print = 2x

export interface ExportOptions {
  format: ExportFormat;
  resolution: ExportResolution;
  filename?: string;
}

interface Html2CanvasOptions {
  scale: number;
  useCORS: boolean;
  allowTaint: boolean;
  backgroundColor: string | null;
}

const RESOLUTION_MAP: Record<ExportResolution, number> = {
  standard: 1,
  print: 2,
};

const PAGE_SIZES = {
  a4: { width: 210, height: 297 }, // mm
};

/**
 * Export an HTML element as an image (PNG)
 */
async function exportAsImage(
  element: HTMLElement,
  options: ExportOptions
): Promise<void> {
  const scale = RESOLUTION_MAP[options.resolution];

  const canvas = await html2canvas(element, {
    scale,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
  } as Html2CanvasOptions);

  const link = document.createElement('a');
  link.download = options.filename || `menu-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/**
 * Export an HTML element as a PDF (A4)
 */
async function exportAsPdf(
  element: HTMLElement,
  options: ExportOptions
): Promise<void> {
  const scale = RESOLUTION_MAP[options.resolution];

  const canvas = await html2canvas(element, {
    scale,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
  } as Html2CanvasOptions);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = PAGE_SIZES.a4.width;
  const pageHeight = PAGE_SIZES.a4.height;

  // Calculate dimensions to fit the page while maintaining aspect ratio
  const imgWidth = pageWidth;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  // If content is taller than one page, we need to handle pagination
  if (imgHeight > pageHeight) {
    // For simplicity, we'll scale down to fit one page
    const scaledHeight = pageHeight;
    const scaledWidth = (canvas.width * scaledHeight) / canvas.height;

    // Center horizontally
    const xOffset = (pageWidth - scaledWidth) / 2;
    pdf.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      xOffset,
      0,
      scaledWidth,
      scaledHeight
    );
  } else {
    // Center vertically on the page
    const yOffset = (pageHeight - imgHeight) / 2;
    pdf.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      0,
      yOffset,
      imgWidth,
      imgHeight
    );
  }

  pdf.save(options.filename || `menu-${Date.now()}.pdf`);
}

/**
 * Export an HTML element as image or PDF
 */
export async function exportElement(
  element: HTMLElement,
  options: ExportOptions
): Promise<void> {
  if (options.format === 'pdf') {
    await exportAsPdf(element, options);
  } else {
    await exportAsImage(element, options);
  }
}

/**
 * Generate a preview data URL of an element
 */
export async function generatePreview(
  element: HTMLElement,
  resolution: ExportResolution = 'standard'
): Promise<string> {
  const scale = RESOLUTION_MAP[resolution];

  const canvas = await html2canvas(element, {
    scale,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
  } as Html2CanvasOptions);

  return canvas.toDataURL('image/png');
}