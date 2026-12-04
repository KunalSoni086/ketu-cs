import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Search, ShoppingBag, X } from 'lucide-react';
import MenuItem from '../components/MenuItem.jsx';
import Cart from '../components/Cart.jsx';
import BillModal from '../components/BillModal.jsx';
import ReceiptModal from '../components/ReceiptModal.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage, menuApi } from '../services/api.js';
import { formatCurrency } from '../utils/currency.js';

export default function MenuBilling() {
  const { items: cartItems, totalItems, subtotal, clear } = useCart();
  const toast = useToast();

  const [menu, setMenu] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [m, c] = await Promise.all([menuApi.list(), menuApi.categories()]);
      setMenu(m.items);
      setCategories(c.categories);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories
      .filter((c) => category === 'All' || c.name === category)
      .map((c) => ({
        name: c.name,
        items: menu.filter((i) => i.category === c.name && (!q || i.name.toLowerCase().includes(q))),
      }))
      .filter((s) => s.items.length > 0);
  }, [menu, categories, category, search]);

  const handleMakeBill = () => {
    if (cartItems.length === 0) {
      toast.error('Your cart is empty. Add at least one item to make a bill.');
      return;
    }
    setDrawerOpen(false);
    setShowConfirm(true);
  };

  const handleBilled = (bill) => {
    clear();
    setShowConfirm(false);
    setDrawerOpen(false);
    setReceipt(bill);
    toast.success(`Bill ${bill.billNumber} generated successfully.`);
  };

  return (
    <div className="flex gap-6 pb-24 lg:pb-0">
      <section className="min-w-0 flex-1">
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
          <input
            className="input pl-10 pr-10"
            placeholder="Search menu items"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search menu items"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink/50 hover:text-velvet" aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </div>

        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:px-0">
          {['All', ...categories.map((c) => c.name)].map((name) => (
            <button
              key={name}
              onClick={() => setCategory(name)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${
                category === name ? 'bg-velvet text-cream-light shadow-soft' : 'bg-cream-light text-velvet ring-1 ring-velvet/15 hover:bg-velvet/5'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24 text-velvet"><Loader2 className="animate-spin" size={30} /></div>
        ) : error ? (
          <div className="card mt-6 p-8 text-center">
            <p className="text-sm text-red-800">{error}</p>
            <button className="btn-primary mt-4" onClick={load}>Reload menu</button>
          </div>
        ) : sections.length === 0 ? (
          <div className="card mt-6 p-10 text-center text-sm text-ink/60">
            No items match “{search}”. Try a different name or choose All.
          </div>
        ) : (
          sections.map((s) => (
            <div key={s.name} className="mt-6">
              <h2 className="mb-3 font-display text-lg font-semibold text-velvet">{s.name}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {s.items.map((item) => <MenuItem key={item._id} item={item} />)}
              </div>
            </div>
          ))
        )}
      </section>

      {/* Desktop cart */}
      <aside className="card sticky top-[4.75rem] hidden h-[calc(100vh-6.5rem)] w-[24rem] shrink-0 lg:block">
        <Cart onMakeBill={handleMakeBill} />
      </aside>

      {/* Mobile cart bar + drawer */}
      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-velvet/10 bg-cream-light/95 p-3 backdrop-blur lg:hidden">
        <button onClick={() => setDrawerOpen(true)} className="btn-primary w-full justify-between py-3.5">
          <span className="flex items-center gap-2"><ShoppingBag size={18} /> {totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
          <span>View cart · {formatCurrency(subtotal)}</span>
        </button>
      </div>
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fadeIn bg-velvet-deep/50" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] animate-slideUp flex-col rounded-t-3xl bg-cream-light shadow-lift">
            <Cart onMakeBill={handleMakeBill} onClose={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      {showConfirm && <BillModal onClose={() => setShowConfirm(false)} onSuccess={handleBilled} />}
      {receipt && <ReceiptModal bill={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}
