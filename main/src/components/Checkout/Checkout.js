import React, { useState } from 'react';
import { useCart } from '../../context/CartContext';
import { useNavigate } from 'react-router-dom';
import './Checkout.css';

const Checkout = () => {
  const { cart, clearCart } = useCart();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    address: '',
    city: '',
    state: '',
    zip: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('creditCard');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePaymentChange = (e) => {
    setPaymentMethod(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ items: cart })
      });

      if (response.ok) {
        console.log('Order submitted:', { formData, cart, paymentMethod });
        clearCart();
        navigate('/order-confirmation');
      } else {
        console.error('Failed to create order');
      }
    } catch (error) {
      console.error('Error creating order:', error);
    }
  };

  const totalPrice = cart.reduce((total, item) => total + item.price * item.quantity, 0);

  return (
    <div className="checkout-container">
      <div className="checkout-form-container">
        <h2>Shipping Information</h2>
        <form id="shipping-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <input type="text" name="name" placeholder="Full Name" value={formData.name} onChange={handleChange} required />
          </div>
          <div className="form-row">
            <input type="email" name="email" placeholder="Email" value={formData.email} onChange={handleChange} required />
          </div>
          <div className="form-row">
            <input type="text" name="address" placeholder="Address" value={formData.address} onChange={handleChange} required />
          </div>
          <div className="form-row form-row-split">
            <input type="text" name="city" placeholder="City" value={formData.city} onChange={handleChange} required />
            <input type="text" name="state" placeholder="State" value={formData.state} onChange={handleChange} required />
            <input type="text" name="zip" placeholder="Zip Code" value={formData.zip} onChange={handleChange} required />
          </div>
        </form>

        <h2>Payment Method</h2>
        <div className="payment-methods">
          <label className="payment-option">
            <input type="radio" name="payment" value="creditCard" checked={paymentMethod === 'creditCard'} onChange={handlePaymentChange} />
            Credit Card
          </label>
          <label className="payment-option">
            <input type="radio" name="payment" value="paypal" checked={paymentMethod === 'paypal'} onChange={handlePaymentChange} />
            PayPal
          </label>
          <label className="payment-option">
            <input type="radio" name="payment" value="cod" checked={paymentMethod === 'cod'} onChange={handlePaymentChange} />
            Cash on Delivery
          </label>
        </div>
      </div>

      <div className="order-summary-container">
        <h2>Order Summary</h2>
        <div className="order-summary">
          {cart.map((item) => (
            <div key={item.id} className="summary-item">
              <span className="summary-item-name">{item.name} (x{item.quantity})</span>
              <span className="summary-item-price">₹{(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
          <div className="summary-total">
            <strong>Total</strong>
            <strong>₹{totalPrice.toFixed(2)}</strong>
          </div>
        </div>
        <button type="submit" form="shipping-form" className="place-order-btn">Place Order</button>
      </div>
    </div>
  );
};

export default Checkout;
