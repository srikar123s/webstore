import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Box,
  Heart,
  ShoppingBag,
  User,
  Sun,
  Moon,
  Menu,
  X,
  Layers,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useTheme } from '../context/ThemeContext';

const navLinkClass = ({ isActive }) =>
  `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
  }`;

export default function Header() {
  const { isAuthenticated, user } = useAuth();
  const { itemCount } = useCart();
  const { wishlist } = useWishlist();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-slate-900 dark:text-white group"
          onClick={closeMobile}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm transition-transform group-hover:scale-105">
            <Box className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block font-display text-base font-bold tracking-tight">
              AR Web Store
            </span>
            <span className="hidden sm:block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              3D &amp; Spatial Commerce
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
          <NavLink to="/" end className={navLinkClass}>
            Catalog
          </NavLink>
          <NavLink to="/multi-ar-mobile" className={navLinkClass}>
            <Layers className="h-4 w-4" />
            3D Room Studio
          </NavLink>
          <NavLink to="/wishlist" className={navLinkClass}>
            <Heart className="h-4 w-4" />
            Wishlist
            {wishlist.length > 0 && (
              <span className="ml-0.5 rounded-full bg-blue-100 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-900/60 dark:text-blue-200">
                {wishlist.length}
              </span>
            )}
          </NavLink>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            to="/cart"
            aria-label={`Shopping cart (${itemCount} items)`}
            className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 sm:px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-blue-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">
              {itemCount}
            </span>
          </Link>

          <Link
            to={isAuthenticated ? '/profile' : '/sign-in'}
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 transition-colors"
          >
            <User className="h-4 w-4" />
            <span className="max-w-[96px] truncate">
              {isAuthenticated ? user?.name?.split(' ')[0] || 'Profile' : 'Sign In'}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 px-4 py-3 flex flex-col space-y-1">
          <NavLink to="/" end className={navLinkClass} onClick={closeMobile}>
            Catalog
          </NavLink>
          <NavLink to="/multi-ar-mobile" className={navLinkClass} onClick={closeMobile}>
            <Layers className="h-4 w-4" />
            3D Room Studio
          </NavLink>
          <NavLink to="/wishlist" className={navLinkClass} onClick={closeMobile}>
            <Heart className="h-4 w-4" />
            Wishlist ({wishlist.length})
          </NavLink>
          <NavLink
            to={isAuthenticated ? '/profile' : '/sign-in'}
            className={navLinkClass}
            onClick={closeMobile}
          >
            <User className="h-4 w-4" />
            {isAuthenticated ? `Account (${user?.name || 'Profile'})` : 'Sign In'}
          </NavLink>
        </div>
      )}
    </header>
  );
}
