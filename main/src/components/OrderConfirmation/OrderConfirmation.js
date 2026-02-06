import React from 'react';
import { Link } from 'react-router-dom';
import './OrderConfirmation.css';

const OrderConfirmation = () => {
  return (
    <div className="order-confirmation-container">
      <div className="confirmation-box">
        <h2>Thank You for Your Order!</h2>
        <p>Your order has been placed successfully.</p>
        <p>We've sent a confirmation to your email address.</p>
        <Link to="/" className="continue-shopping-btn">
          Continue Shopping
        </Link>
      </div>
    </div>
  );
};

export default OrderConfirmation;
