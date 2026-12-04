import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

// Captures the on-screen receipt (so the ₹ symbol and fonts render correctly) into an 80 mm wide PDF.
export async function downloadReceiptPdf(element, fileName) {
  const canvas = await html2canvas(element, { scale: 3, backgroundColor: '#ffffff', useCORS: true });
  const widthMm = 80;
  const heightMm = (canvas.height * widthMm) / canvas.width;
  const pdf = new jsPDF({ unit: 'mm', format: [widthMm, heightMm], orientation: 'portrait' });
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, widthMm, heightMm);
  pdf.save(`${fileName}.pdf`);
}
