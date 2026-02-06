import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import QRCode from 'qrcode.react';
import '@google/model-viewer';
import './MultiARViewer.css';

const MultiARViewer = () => {
  const location = useLocation();
  const wishlist = location.state?.wishlist || [];

  const ngrokUrl = "https://6d83c8d748e5.ngrok-free.app"; 
  const arUrl = `${ngrokUrl}/multi-ar-mobile`;

  return (
    <div className="multi-ar-container">
      <Link to="/wishlist" className="back-button">&larr;</Link>

      <div className="qr-code-container">
        <h2>View in Your Space</h2>
        <p>Scan the QR code with your mobile device to view all {wishlist.length} items in AR.</p>
        <div className="qr-code">
          {wishlist.length > 0 ? (
            <QRCode value={`${arUrl}?ids=${wishlist.map(item => item.id).join(',')}`} size={256} />
          ) : (
            <p>Your wishlist is empty.</p>
          )}
        </div>
        <p className="ar-url-text">
          Or open this URL on your device: <a href={arUrl} target="_blank" rel="noopener noreferrer">{arUrl}</a>
        </p>
      </div>

      <div className="model-grid">
        {wishlist.map((item) => (
          <div key={item.id} className="model-card">
            <model-viewer
              src={item.modelSrc}
              alt={item.name}
              camera-controls
              auto-rotate
              disable-zoom
              style={{ width: '100%', height: '300px' }}
            ></model-viewer>
            <div className="model-name">{item.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MultiARViewer;
