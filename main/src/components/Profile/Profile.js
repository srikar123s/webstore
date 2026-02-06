import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './Profile.css';

const Profile = () => {
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/orders/history', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          setOrders(data);
        } else {
          console.error('Failed to fetch orders');
        }
      } catch (error) {
        console.error('Error fetching orders:', error);
      }
    };

    if (user) {
      fetchOrders();
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/sign-in');
  };

  if (!user) {
    return <div>Please log in to view your profile.</div>;
  }

  return (
    <div className="profile-container">
      <div className="profile-header">
        <h2>My Profile</h2>
        <button onClick={handleLogout} className="logout-button">Logout</button>
      </div>
      <div className="user-info">
        <div className="avatar-placeholder">
          <span className="initials">{user && user.name ? user.name.charAt(0) : ''}</span>
        </div>
        <div className="user-details">
            <p><strong>Name:</strong> {user && user.name}</p>
            <p><strong>Email:</strong> {user && user.email}</p>
        </div>
      </div>
      <h3>My Orders</h3>
      <div className="order-history">
        {orders.length > 0 ? (
          orders.map(order => (
            <div key={order.orderId} className="order-card">
              <div className="order-header">
                <div>
                    <span className="order-label">Order ID:</span>
                    <span>{order.orderId}</span>
                </div>
                <div>
                    <span className="order-label">Date:</span>
                    <span>{new Date(order.date).toLocaleDateString()}</span>
                </div>
                <div>
                    <span className="order-label">Status:</span>
                    <span className={`status status-${order.status.toLowerCase()}`}>{order.status}</span>
                </div>
              </div>
              <div className="order-items">
                {order.items.map(item => (
                  <div key={item.id} className="order-item">
                    <span className="item-name">{item.name} (x{item.quantity})</span>
                    <span className="item-price">₹{(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <p className="no-orders">You have no past orders.</p>
        )}
      </div>
    </div>
  );
};

export default Profile;
