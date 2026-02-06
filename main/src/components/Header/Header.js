import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import './Header.css';

const Header = () => {
  const { isAuthenticated, logout } = useAuth();
  const { cart } = useCart();

  return (
    <header className="header">
      <div className="header-left">
        <Link to="/" className="logo">
          WebStore
        </Link>
      </div>
      <div className="header-right">
        <Link to="/" className="auth-link">
          Home
        </Link>
        <Link to="/wishlist" className="auth-link">
          Wishlist
        </Link>
        <Link to="/cart" className="auth-link cart-link">
          <i className="fas fa-shopping-cart"></i> ({cart.reduce((acc, item) => acc + item.quantity, 0)})
        </Link>
        {isAuthenticated ? (
          <Link to="/profile" className="auth-link">
            <i className="fas fa-user-circle"></i>
          </Link>
        ) : (
          <Link to="/sign-in" className="auth-link">
            <i className="fas fa-user-circle"></i>
          </Link>
        )}
      </div>
    </header>
  );
};

export default Header;
