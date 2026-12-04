import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);
const MAX_QTY = 99;

function reducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      const found = state.find((l) => l._id === action.item._id);
      if (found) {
        return state.map((l) => (l._id === found._id ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + 1) } : l));
      }
      const { _id, name, price } = action.item;
      return [...state, { _id, name, price, quantity: 1 }];
    }
    case 'DEC':
      return state
        .map((l) => (l._id === action.id ? { ...l, quantity: l.quantity - 1 } : l))
        .filter((l) => l.quantity > 0);
    case 'REMOVE':
      return state.filter((l) => l._id !== action.id);
    case 'CLEAR':
      return [];
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, []);
  const { user } = useAuth();

  // Never carry a cart across logins.
  useEffect(() => {
    if (!user) dispatch({ type: 'CLEAR' });
  }, [user]);

  const add = useCallback((item) => dispatch({ type: 'ADD', item }), []);
  const decrement = useCallback((id) => dispatch({ type: 'DEC', id }), []);
  const remove = useCallback((id) => dispatch({ type: 'REMOVE', id }), []);
  const clear = useCallback(() => dispatch({ type: 'CLEAR' }), []);

  const value = useMemo(() => {
    const qtyMap = new Map(items.map((l) => [l._id, l.quantity]));
    return {
      items,
      add,
      decrement,
      remove,
      clear,
      getQty: (id) => qtyMap.get(id) || 0,
      totalItems: items.reduce((s, l) => s + l.quantity, 0),
      subtotal: items.reduce((s, l) => s + l.price * l.quantity, 0),
      maxQty: MAX_QTY,
    };
  }, [items, add, decrement, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
