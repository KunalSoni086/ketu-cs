import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Loader2, Printer, X } from 'lucide-react';
import Receipt from './Receipt.jsx';
import { downloadReceiptPdf } from '../utils/receiptPdf.js';
import { useToast } from '../context/ToastContext.jsx';

export default function ReceiptModal({ bill, onClose, autoPrint = false }) {
  const paperRef = useRef(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (!autoPrint) return undefined;
    const t = setTimeout(() => window.print(), 350);
    return () => clearTimeout(t);
  }, [autoPrint]);

  const handlePdf = async () => {
    setPdfLoading(true);
    try {
      await downloadReceiptPdf(paperRef.current, bill.billNumber);
    } catch {
      toast.error('Could not create the PDF. Use Print Receipt and choose "Save as PDF" instead.');
    } finally {
      setPdfLoading(false);
    }
  };

  // Rendered in a portal so printing can hide the whole app (#root) and show only the receipt.
  return createPortal(
    <div className="receipt-overlay fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-velvet-deep/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Receipt ${bill.billNumber}`}>
      <div className="receipt-dialog my-auto w-full max-w-sm animate-slideUp rounded-3xl bg-cream p-4 shadow-lift">
        <div className="no-print mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-velvet">Receipt {bill.billNumber}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-velvet/5" aria-label="Close receipt">
            <X size={20} />
          </button>
        </div>

        <Receipt ref={paperRef} bill={bill} />

        <div className="no-print mt-4 grid grid-cols-2 gap-3">
          <button className="btn-primary" onClick={() => window.print()}>
            <Printer size={16} /> Print Receipt
          </button>
          <button className="btn-ghost" onClick={handlePdf} disabled={pdfLoading}>
            {pdfLoading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Download PDF
          </button>
          <button className="btn-ghost col-span-2" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
