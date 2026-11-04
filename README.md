# AR Web Store

An AR-enabled e-commerce application for browsing 3D products, previewing them in real-world surroundings, managing a cart and wishlist, and placing orders.

**React** · **Express** · **Three.js** · **WebXR** · **Node.js**

## 1. Overview

AR Web Store combines a furniture catalog with browser-based augmented reality. Users can inspect products as interactive 3D models and place single or multiple items in their environment on supported devices.

## 2. Problem Statement

Online shoppers cannot easily judge a product's scale, appearance, or suitability for their room from static images alone. This project addresses that limitation with interactive 3D and AR previews.

## 3. Objectives

- Provide an accessible 3D product catalog.
- Enable single-product and multi-product AR visualization.
- Support authentication, cart, wishlist, checkout, and order history.
- Demonstrate a modular React and Express implementation.

## 4. Key Features

- Six catalog products with GLB/USDZ assets.
- Interactive model rotation, zoom, fullscreen, annotations, and variants.
- AR placement through WebXR, Scene Viewer, and iOS Quick Look.
- Multi-object placement with drag, pinch-to-scale, and rotate gestures.
- User registration, login, JWT authentication, and logout.
- Cart quantity management and order submission.
- Wishlist management and QR codes for mobile AR access.
- Order history for authenticated users.

## 5. Screenshots & Demo

The project includes AR and 3D interfaces, but screenshots and a hosted demo are not currently published. To view the application locally, follow the setup instructions below. AR requires a compatible HTTPS-enabled browser and device.

## 6. System Architecture

```text
Browser
  └── React frontend
      ├── Catalog and product details
      ├── Cart, wishlist, checkout
      ├── Authentication state
      └── Model viewer and WebXR AR
              │
              └── Express HTTPS API
                  ├── Registration and login
                  ├── Product endpoints
                  └── Order endpoints
```

The current backend stores users and orders in memory for demonstration purposes.

## 7. Technology Stack

- **Frontend:** React 17, React Router, JavaScript, JSX, CSS
- **3D/AR:** Three.js, WebXR API, `@google/model-viewer`, GLTF/GLB, USDZ
- **Backend:** Node.js, Express 5, HTTPS
- **Authentication:** JWT and bcryptjs
- **Utilities:** Font Awesome, QR code libraries, React LazyLoad
- **Build tooling:** Create React App and `react-scripts`

Python, FastAPI, and AI/ML are not used in the current implementation.

## 8. Project Structure

```text
main/
├── public/                 Static web assets
├── src/
│   ├── components/         Catalog, cart, auth, AR, and UI components
│   ├── context/            Authentication and cart state
│   ├── data/               Product catalog data
│   ├── assets/models/      GLB and USDZ product models
│   ├── App.js              Routes and application composition
│   └── index.js            React entry point
├── WebXR/                  Standalone multi-model WebXR page
├── server.js               Express HTTPS server and API
├── package.json            Dependencies and scripts
├── cert.pem                Local HTTPS certificate
└── key.pem                 Local HTTPS key
```

## 9. Installation & Setup

### Prerequisites

- Node.js and npm
- A modern browser
- A compatible AR-capable mobile device for WebXR testing

### Install dependencies

```bash
cd main
npm install
```

## 10. Environment Configuration

The frontend currently uses `/api` for API requests and contains development URLs for QR-based AR access. Before deployment:

- Store the JWT secret in an environment variable.
- Replace hardcoded public/ngrok URLs with configuration.
- Use trusted TLS certificates instead of local self-signed certificates.
- Configure the API, frontend, and asset base URLs for the target environment.

## 11. Running the Application

### Development frontend

```bash
cd main
npm start
```

### Production build

```bash
cd main
npm run build
```

### HTTPS API server

```bash
cd main
node server.js
```

The server is configured to listen on HTTPS port `443`. Port and certificate configuration may need to be adjusted for local permissions and deployment.

## 12. API Documentation

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| POST | `/api/register` | Register a user | No |
| POST | `/api/login` | Authenticate and return a JWT | No |
| GET | `/api/products` | List products | No |
| GET | `/api/products/:id` | Retrieve one product | No |
| POST | `/api/orders` | Create an order | JWT |
| GET | `/api/orders/history` | Retrieve the current user's orders | JWT |

Authenticated requests use:

```http
Authorization: Bearer <token>
```

## 13. Dataset & Data Sources

Product metadata is maintained in [main/src/data/ProductItems.js](<C:/Users/srikar/Downloads/all projects/webstore/main/src/data/ProductItems.js>). Product models are stored locally as GLB and USDZ assets. No external product database or machine-learning dataset is currently used.

## 14. Methodology & Implementation

The application uses component-based React views and Context API state management. React Router handles navigation, `model-viewer` provides browser 3D/AR support, and Three.js/WebXR handles multi-object AR placement and touch interaction. Express exposes authentication, catalog, and order APIs.

## 15. Results & Evaluation

- Production build completes successfully.
- Six products are available in the catalog.
- Single-object and multi-object AR flows are implemented.
- Cart, wishlist, authentication, checkout, and order-history flows are implemented.
- The project currently has no automated test files or formal usability/performance benchmark.

## 16. Limitations

- Users and orders are stored in memory and are lost after server restart.
- Payment providers are not integrated.
- AR support depends on browser and device capabilities.
- Development URLs and local TLS configuration require deployment changes.
- The application has build lint warnings and no automated test coverage.

## 17. Future Scope

- Add a persistent database and product administration.
- Integrate a payment gateway.
- Add automated unit, API, and end-to-end tests.
- Improve AR tracking, placement feedback, and accessibility.
- Add analytics for product views, AR usage, and conversions.
- Deploy with managed TLS, environment-based configuration, and scalable hosting.

## 18. Contributing

1. Fork the repository.
2. Create a feature branch.
3. Make focused changes and test the application.
4. Open a pull request with a clear description.

## 19. License

The project currently declares the ISC license in [main/package.json](<C:/Users/srikar/Downloads/all projects/webstore/main/package.json>). See the repository license file or package metadata for the applicable terms.

## 20. Authors & Acknowledgements

This project was developed as an AR e-commerce prototype. It acknowledges the React, Three.js, WebXR, Google Model Viewer, and open-source JavaScript communities.
