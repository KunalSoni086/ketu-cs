// import { forwardRef } from 'react';
// import { formatCurrency, formatDate, formatTime } from '../utils/currency.js';

// const Receipt = forwardRef(function Receipt({ bill }, ref) {
//   return (
//     <div
//       ref={ref}
//       id="receipt-paper"
//       className="receipt-paper mx-auto w-[302px] max-w-full bg-white px-4 py-5 font-mono text-[12px] leading-snug text-black shadow-soft"
//     >
//       <div className="text-center">
//         <div className="text-xl font-bold tracking-widest">KETU CAFE</div>
//         <div className="mt-0.5">Cafe Billing Receipt</div>
//       </div>

//       <div className="mt-3 space-y-0.5">
//         <div className="flex justify-between"><span>Bill No:</span><span className="font-bold">{bill.billNumber}</span></div>
//         <div className="flex justify-between"><span>Date:</span><span>{formatDate(bill.createdAt)}</span></div>
//         <div className="flex justify-between"><span>Time:</span><span>{formatTime(bill.createdAt)}</span></div>
//       </div>

//       <div className="my-2 border-t border-dashed border-black" />
//       <div className="grid grid-cols-[1fr_2rem_4.5rem] gap-1 font-bold">
//         <span>ITEM</span><span className="text-center">QTY</span><span className="text-right">PRICE</span>
//       </div>
//       <div className="my-2 border-t border-dashed border-black" />

//       <div className="space-y-1.5">
//         {bill.items.map((l, i) => (
//           <div key={`${l.itemId}-${i}`} className="grid grid-cols-[1fr_2rem_4.5rem] gap-1">
//             <span className="break-words">{l.name}</span>
//             <span className="text-center">{l.quantity}</span>
//             <span className="text-right">{formatCurrency(l.total)}</span>
//           </div>
//         ))}
//       </div>

//       <div className="my-2 border-t border-dashed border-black" />
//       <div className="flex justify-between text-sm font-bold">
//         <span>TOTAL</span><span>{formatCurrency(bill.grandTotal)}</span>
//       </div>
//       <div className="my-2 border-t border-dashed border-black" />

//       <div className="mt-3 text-center">Thank you for visiting KETU CAFE!</div>
//     </div>
//   );
// });

// export default Receipt;

























































import { forwardRef } from 'react';
import { formatCurrency, formatDate, formatTime } from '../utils/currency.js';

const Receipt = forwardRef(function Receipt({ bill }, ref) {
  const paymentMethod = bill.paymentMethod || 'cash';

  const cashAmount = Number(bill.cashAmount || 0);
  const upiAmount = Number(bill.upiAmount || 0);

  const paymentLabel = {
    cash: 'CASH',
    upi: 'UPI',
    split: 'CASH + UPI',
  };

  return (
    <div
      ref={ref}
      id="receipt-paper"
      className="receipt-paper mx-auto w-[302px] max-w-full bg-white px-4 py-5 font-mono text-[12px] leading-snug text-black shadow-soft"
    >
      {/* HEADER */}
      <div className="text-center">
        <div className="text-xl font-bold tracking-widest">
          KETU CAFE
        </div>
        <div className="mt-0.5">
          Cafe Billing Receipt
        </div>
      </div>

      {/* BILL DETAILS */}
      <div className="mt-3 space-y-0.5">
        <div className="flex justify-between gap-2">
          <span>Bill No:</span>
          <span className="break-all text-right font-bold">
            {bill.billNumber}
          </span>
        </div>

        <div className="flex justify-between">
          <span>Date:</span>
          <span>{formatDate(bill.createdAt)}</span>
        </div>

        <div className="flex justify-between">
          <span>Time:</span>
          <span>{formatTime(bill.createdAt)}</span>
        </div>
      </div>

      <div className="my-2 border-t border-dashed border-black" />

      {/* ITEMS HEADER */}
      <div className="grid grid-cols-[1fr_2rem_4.5rem] gap-1 font-bold">
        <span>ITEM</span>
        <span className="text-center">QTY</span>
        <span className="text-right">PRICE</span>
      </div>

      <div className="my-2 border-t border-dashed border-black" />

      {/* ITEMS */}
      <div className="space-y-1.5">
        {bill.items.map((l, i) => (
          <div
            key={`${l.itemId}-${i}`}
            className="grid grid-cols-[1fr_2rem_4.5rem] gap-1"
          >
            <span className="break-words">
              {l.name}
            </span>

            <span className="text-center">
              {l.quantity}
            </span>

            <span className="text-right">
              {formatCurrency(l.total)}
            </span>
          </div>
        ))}
      </div>

      <div className="my-2 border-t border-dashed border-black" />

      {/* BILL TOTAL */}
      <div className="flex justify-between text-sm font-bold">
        <span>TOTAL</span>
        <span>{formatCurrency(bill.grandTotal)}</span>
      </div>

      <div className="my-2 border-t border-dashed border-black" />

      {/* PAYMENT DETAILS */}
      <div className="space-y-1">
        <div className="mb-2 text-center font-bold">
          PAYMENT DETAILS
        </div>

        <div className="flex justify-between gap-2">
          <span>Payment Method:</span>
          <span className="font-bold">
            {paymentLabel[paymentMethod] || paymentMethod.toUpperCase()}
          </span>
        </div>

        {paymentMethod === 'cash' && (
          <div className="flex justify-between">
            <span>Cash Paid:</span>
            <span>{formatCurrency(cashAmount || bill.grandTotal)}</span>
          </div>
        )}

        {paymentMethod === 'upi' && (
          <div className="flex justify-between">
            <span>UPI Paid:</span>
            <span>{formatCurrency(upiAmount || bill.grandTotal)}</span>
          </div>
        )}

        {paymentMethod === 'split' && (
          <>
            <div className="flex justify-between">
              <span>Cash Paid:</span>
              <span>{formatCurrency(cashAmount)}</span>
            </div>

            <div className="flex justify-between">
              <span>UPI Paid:</span>
              <span>{formatCurrency(upiAmount)}</span>
            </div>
          </>
        )}

        <div className="my-2 border-t border-dashed border-black" />

        <div className="flex justify-between text-sm font-bold">
          <span>TOTAL PAID:</span>
          <span>
            {formatCurrency(bill.grandTotal)}
          </span>
        </div>
      </div>

      <div className="my-2 border-t border-dashed border-black" />

      {/* FOOTER */}
      <div className="mt-3 text-center">
        Thank you for visiting KETU CAFE!
      </div>

      <div className="mt-1 text-center text-[10px]">
        Please visit again.
      </div>
    </div>
  );
});

export default Receipt;
