import React from 'react';
import { useCart } from '../../context/CartContext';
import { Link } from 'react-router-dom';
import './Cart.css';

const Cart = () => {
  const { cart, removeFromCart, increaseQuantity, decreaseQuantity } = useCart();

  const total = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  if (cart.length === 0) {
    return (
      <div className="cart-container empty-cart">
        <h2>Shopping Cart</h2>
        <p>Your cart is empty. Time to start shopping!</p>
        <Link to="/" className="continue-shopping-btn">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="cart-container">
      <h2 className="cart-header">Shopping Cart</h2>
      <div className="cart-items-grid">
        {cart.map((item) => (
          <div key={item.id} className="cart-item">
            <div className="cart-item-image">
              
            </div>
            <div className="cart-item-details">
              <h3>{item.name}</h3>
              <p className="cart-item-price">Rs. {item.price.toFixed(2)}</p>
            </div>
            <div className="cart-item-quantity">
              <button onClick={() => decreaseQuantity(item.id)} className="quantity-btn">-</button>
              <span>{item.quantity}</span>
              <button onClick={() => increaseQuantity(item.id)} className="quantity-btn">+</button>
            </div>
            <div className="cart-item-total">
              <p>Rs. {(item.price * item.quantity).toFixed(2)}</p>
            </div>
            <div className="cart-item-remove">
              <button onClick={() => removeFromCart(item.id)} className="remove-btn">&times;</button>
            </div>
          </div>
        ))}
      </div>
      <div className="cart-summary">
        <div className="cart-total">
          <h3>Total:</h3>
          <span>Rs. {total.toFixed(2)}</span>
        </div>
        <Link to="/checkout" className="checkout-btn">
          Proceed to Checkout
        </Link>
      </div>
    </div>
  );
};

export default Cart;
