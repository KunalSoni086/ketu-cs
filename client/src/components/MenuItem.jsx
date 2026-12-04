import { Minus, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { formatCurrency } from '../utils/currency.js';

export default function MenuItem({ item }) {
  const { add, decrement, getQty, maxQty } = useCart();
  const qty = getQty(item._id);

  return (
    <div
      className={`card flex flex-col gap-3 p-4 transition-shadow ${
        qty > 0 ? 'ring-2 ring-gold' : 'hover:shadow-lift'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[15px] font-semibold leading-snug">{item.name}</h3>
        <span className="shrink-0 font-display text-lg font-semibold text-velvet">{formatCurrency(item.price)}</span>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button className="stepper-btn" onClick={() => decrement(item._id)} disabled={qty === 0} aria-label={`Decrease ${item.name}`}>
            <Minus size={15} />
          </button>
          <span key={qty} className="w-7 animate-pop text-center text-sm font-semibold tabular-nums">{qty}</span>
          <button className="stepper-btn" onClick={() => add(item)} disabled={qty >= maxQty} aria-label={`Increase ${item.name}`}>
            <Plus size={15} />
          </button>
        </div>
        <button className="btn-primary px-5 py-2" onClick={() => add(item)} disabled={qty >= maxQty}>
          Add
        </button>
      </div>
    </div>
  );
}
