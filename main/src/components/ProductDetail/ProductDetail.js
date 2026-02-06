import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import productItems from '../../data/ProductItems';
import ModelViewer from '../ModelViewer/ModelViewer';
import { useCart } from '../../context/CartContext';
import QRCode from 'qrcode.react';
import './ProductDetail.css';

const ProductDetail = ({ addToWishlist, wishlist, removeFromWishlist }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [cartMessage, setCartMessage] = useState('');
  const product = productItems.find((item) => item.id === parseInt(id));

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!product) {
    return <div>Product not found</div>;
  }

  // ✅ Find similar products by category (exclude current product)
  const similarProducts = productItems.filter(
    (item) => item.category === product.category && item.id !== product.id
  ).slice(0, 4); // limit to 4 products

  const handleAddToCart = () => {
    addToCart(product);
    setCartMessage('Added to Cart!');
    setTimeout(() => {
      setCartMessage('');
    }, 2000);
  };

  return (
    <div className="product-detail-container">
      {cartMessage && <div className="cart-message">{cartMessage}</div>}
      <button className="back-button" onClick={() => navigate(-1)}>
        &larr;
      </button>
      <div className="product-detail-card">
        <ModelViewer
          item={product}
          addToWishlist={addToWishlist}
          wishlist={wishlist}
          removeFromWishlist={removeFromWishlist}
          showQR={false}
        />
        <div className="product-detail-info">
          <h2>{product.name}</h2>
          <p className="product-price">Rs. {product.price}</p>
          <p className="product-description">{product.description}</p>
          <div className="qr-code-container">
            <QRCode
              id={product.name}
              value={` https://6d83c8d748e5.ngrok-free.app/?ar=true&model=${product.id}`}
              size={110}
              bgColor="#ffffff"
              fgColor="#000000"
              level="H"
              includeMargin
            />
            <h5>Scan to view {product.name} in AR</h5>
          </div>
          <button className="add-to-cart-btn" onClick={handleAddToCart}>
            Add to Cart
          </button>
        </div>
      </div>

      {/* ✅ Similar Products Section */}
      {/* ✅ Similar Products Section */}
{similarProducts.length > 0 && (
  <div className="similar-products-section">
    <h3>Similar Products</h3>
    <div className="similar-products-grid">
      <div className="similar-products-grid">
  {similarProducts.map((item) => (
    <Link 
      key={item.id} 
      to={`/product/${item.id}`} 
      style={{ textDecoration: "none", color: "inherit" }}
    >
      <div className="model-viewer-card">
        <ModelViewer
          item={item}
          addToWishlist={addToWishlist}
          wishlist={wishlist}
          removeFromWishlist={removeFromWishlist}
          showActions={false}
          showQR={false}
        />
      </div>
    </Link>
  ))}
</div>

    </div>
  </div>
)}

    </div>
  );
};

export default ProductDetail;
