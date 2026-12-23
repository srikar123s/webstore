import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, ArrowRight, User } from 'lucide-react';
import { formatPrice } from '../utils/format';

export default function OrderConfirmationPage() {
  const location = useLocation();
  const order = location.state?.order;

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
          Thank you for your order!
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Your order has been confirmed and saved to your account history.
        </p>

        {order && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left text-sm dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Order #{order.orderId}</span>
              <span>{order.status}</span>
            </div>
            <ul className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
              {order.items?.map((item) => (
                <li key={item.id} className="flex justify-between text-slate-800 dark:text-slate-200">
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-medium">{formatPrice(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 font-bold text-slate-900 dark:border-slate-800 dark:text-white">
              <span>Total Paid</span>
              <span>{formatPrice(order.totalAmount)}</span>
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            to="/profile"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <User className="h-4 w-4" />
            View Order History
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Continue Shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
