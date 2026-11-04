# AR Web Store

AR Web Store is a web-based e-commerce application that combines a product catalog with interactive 3D visualization and browser-based augmented reality. Customers can inspect furniture and decorative products, preview them in their physical surroundings, maintain a wishlist and shopping cart, authenticate with the application, place orders, and review their order history.

The project is implemented as a React single-page application with an Express HTTPS server. It supports both the high-level `model-viewer` AR experience and a lower-level Three.js/WebXR experience for placing and manipulating multiple objects.

**React** · **Node.js** · **Express** · **Three.js** · **WebXR** · **GLB/USDZ** · **JWT**

---

## 1. Overview

Traditional online stores generally represent products through photographs, descriptions, and measurements. That approach is less effective for furniture and other physical objects because customers must mentally estimate how a product will look and fit in a real room.

AR Web Store adds an immersive visualization layer to the normal shopping workflow:

1. A customer opens the product catalog.
2. The customer selects a product and inspects its 3D model.
3. The customer can rotate, zoom, annotate, or view the product in AR.
4. Products can be added to a wishlist or shopping cart.
5. An authenticated customer can complete checkout and create an order.
6. Wishlist products can be transferred to a multi-object AR experience.

The project currently contains six locally defined catalog items:

- Sheen Chair
- Office Chair
- Red Pot
- Painting
- Modern Chair
- Night Stand Lamp

The application is a prototype and demonstration system. Its user and order data are currently stored in server memory rather than in a persistent database.

## 2. Problem Statement

Customers shopping for furniture online face several uncertainties:

- Will the product fit in the intended room?
- Is the product correctly scaled compared with nearby objects?
- Does the color and design match the room?
- Will multiple selected products look appropriate together?
- Can the customer understand the product without visiting a physical store?

Static images and text descriptions do not provide a complete answer to these questions. The purpose of this project is to reduce that uncertainty by allowing customers to view products as interactive 3D assets and place them in a real environment through supported AR devices.

The project also demonstrates how AR functionality can be integrated into a conventional shopping workflow instead of being implemented as an isolated visualization demo.

## 3. Objectives

### Primary objectives

- Build a responsive online product catalog.
- Represent products as interactive 3D models.
- Support single-product AR placement.
- Support multiple-product AR placement.
- Provide normal e-commerce capabilities such as cart and checkout.

### Secondary objectives

- Provide authentication using password hashing and JWTs.
- Allow customers to save products to a wishlist.
- Generate QR codes that can be opened on a mobile device.
- Support iOS and Android-compatible AR paths where the device and browser allow them.
- Keep the frontend divided into reusable React components.
- Expose product and order operations through a REST-style API.

## 4. Key Features

### Product catalog

The catalog is defined in `src/data/ProductItems.js`. Each product includes an identifier, name, category, color, price, rating, description, 3D model path, and optional AR annotation data.

The catalog UI uses lazy loading for model cards so that the browser does not need to render every 3D component immediately.

### Interactive 3D product viewer

The product viewer is built around Google Model Viewer and provides:

- Camera controls
- Automatic rotation
- Fullscreen mode
- Product annotations and hotspots
- Camera orbit and target changes
- Model variant selection when variants are available
- AR activation
- QR code generation for mobile access

### Single-product AR

Products can be opened in AR using the following modes where supported:

- WebXR
- Android Scene Viewer
- iOS Quick Look

The product detail page also provides a QR code that encodes a URL containing the selected product ID. A mobile device can scan the code and open the product directly in AR mode.

### Multi-product AR

The wishlist can be passed to a multi-object AR flow. The Three.js/WebXR implementation supports:

- Surface hit testing
- Reticle-based placement
- Selecting a product from the available furniture list
- Placing multiple objects
- Selecting an already placed object
- Dragging an object
- Pinch-to-scale interaction
- Two-finger rotation
- Basic collision-distance feedback

### Authentication

Users can register and sign in. Passwords are hashed with `bcryptjs`. After a successful login, the server returns a JWT that is stored by the frontend and decoded to restore the current user session.

Protected functionality includes order creation and order-history retrieval. The protected route component redirects unauthenticated users to the sign-in page.

### Shopping cart

The cart is managed through React Context and supports:

- Add product
- Remove product
- Increase quantity
- Decrease quantity
- Set quantity
- Clear cart
- Calculate product totals
- Calculate the complete order total

The cart is currently stored in browser memory and is reset when the application state is lost.

### Wishlist

The wishlist is managed in the top-level application state. Customers can add or remove products and open all wishlist items in the multi-product AR flow.

### Checkout and orders

The checkout page collects shipping information and presents payment method choices. It submits the cart contents to the protected order endpoint. The current implementation does not connect to a real payment provider; the payment option is recorded only in the frontend flow.

### Order history

Authenticated customers can open their profile page and retrieve orders associated with their user ID. Each order displays its ID, date, status, products, quantities, and calculated item prices.

## 5. Screenshots & Demo

Screenshots are not currently stored in the repository. Recommended screenshots for a future release include:

1. Product catalog showing 3D product cards.
2. Product detail page with model controls and product information.
3. Single-product AR placement view.
4. Wishlist and multi-object AR selection.
5. Cart and checkout pages.
6. User profile with order history.

### Local demonstration flow

1. Start the frontend and backend according to the setup instructions.
2. Open the catalog in a supported browser.
3. Select a product.
4. Rotate and zoom the 3D model.
5. Select the AR option if the device supports it.
6. Add products to the wishlist.
7. Open the multi-product AR page.
8. Register or sign in.
9. Add a product to the cart.
10. Submit the checkout form and inspect the order in the profile page.

AR testing requires a compatible device, camera permissions, WebXR support, and a secure HTTPS origin. A local desktop browser can still be used to test the catalog, product pages, cart, authentication, and non-AR interfaces.

## 6. System Architecture

```text
+-----------------------------+
| Browser                     |
|                             |
| React application           |
|  - React Router             |
|  - Catalog                  |
|  - Product details          |
|  - Cart and wishlist        |
|  - Authentication UI        |
|  - Checkout and profile     |
|  - Model Viewer / WebXR     |
+--------------+--------------+
               |
               | HTTP(S) / JSON
               v
+-----------------------------+
| Express HTTPS server       |
|                             |
| /api/register              |
| /api/login                 |
| /api/products              |
| /api/orders                |
| /api/orders/history        |
+--------------+--------------+
               |
               v
+-----------------------------+
| In-memory application data |
| - Users                    |
| - Orders                   |
| - Product catalog          |
+-----------------------------+
```

### Frontend architecture

The frontend entry point is `src/index.js`, which renders the root React application. `App.js` configures the browser router and composes the authentication and cart providers.

The main frontend responsibilities are separated into:

- Presentation components for screens and controls.
- Context providers for authentication and cart state.
- Product data and local 3D assets.
- AR components for model-viewer and Three.js/WebXR.
- CSS files scoped by feature or component.

### Backend architecture

The backend is implemented in `server.js`. It:

- Serves static frontend files.
- Parses JSON request bodies.
- Creates and verifies JWTs.
- Hashes passwords before storing them.
- Exposes product endpoints.
- Creates orders for authenticated users.
- Filters order history by the authenticated user ID.
- Serves the application over HTTPS.

### State flow

```text
ProductItems.js
       |
       v
ProductList -> ProductDetail -> ModelViewer
       |             |
       v             v
   Wishlist       CartContext
                       |
                       v
                   Checkout
                       |
                       v
              POST /api/orders
```

## 7. Technology Stack

### Frontend

- **React 17:** Component-based user interface.
- **React DOM:** Browser rendering.
- **React Router DOM:** Client-side routing.
- **JavaScript and JSX:** Application implementation.
- **CSS:** Layout, responsive styling, and component presentation.
- **React LazyLoad:** Deferred rendering of catalog model components.

### 3D and augmented reality

- **`@google/model-viewer`:** High-level 3D and AR product presentation.
- **Three.js:** Scene, camera, renderer, model, and interaction management.
- **WebXR API:** Immersive AR sessions and hit testing.
- **GLTFLoader:** Loading GLB models in Three.js.
- **GLB:** Web-compatible binary 3D model format.
- **USDZ:** Apple Quick Look-compatible model format.
- **QR code libraries:** Generating mobile AR access links.

### Backend

- **Node.js:** JavaScript runtime.
- **Express 5:** HTTP server and API routing.
- **HTTPS:** Secure local server transport.
- **bcryptjs:** Password hashing and comparison.
- **jsonwebtoken:** JWT creation and verification.
- **body-parser / Express JSON parsing:** Request body handling.

### Build and validation

- **Create React App**
- **react-scripts**
- **ESLint through the React configuration**
- **Jest through the configured React test script**

Python, FastAPI, artificial intelligence, and machine learning are not part of the current implementation.

## 8. Project Structure

```text
webstore/
├── README.md
├── package.json                 Root dependency metadata
├── package-lock.json
└── main/
    ├── .env                     Local environment settings
    ├── package.json             Frontend and server dependencies/scripts
    ├── package-lock.json
    ├── server.js                Express HTTPS server and API endpoints
    ├── cert.pem                 Local HTTPS certificate
    ├── key.pem                  Local HTTPS private key
    ├── public/
    │   ├── index.html           HTML shell
    │   ├── manifest.json        Web application manifest
    │   └── favicon.ico
    ├── src/
    │   ├── App.js               Route configuration and providers
    │   ├── index.js             React entry point
    │   ├── App.css
    │   ├── index.css
    │   ├── assets/models/       GLB and USDZ product assets
    │   ├── data/
    │   │   └── ProductItems.js  Product metadata
    │   ├── context/
    │   │   ├── AuthContext.js   Authentication state and actions
    │   │   └── CartContext.js   Cart state and actions
    │   └── components/
    │       ├── Cart/
    │       ├── Checkout/
    │       ├── ErrorPage/
    │       ├── Footer/
    │       ├── Header/
    │       ├── ModelViewer/
    │       ├── MultiARViewer/
    │       ├── OrderConfirmation/
    │       ├── ProductDetail/
    │       ├── ProductList/
    │       ├── Profile/
    │       ├── ProtectedRoute/
    │       ├── SignIn/
    │       ├── SignUp/
    │       └── Wishlist/
    └── WebXR/
        ├── index.html            Standalone WebXR page
        ├── js/main.js            Three.js AR entry point
        └── models/               WebXR model assets
```

## 9. Installation & Setup

### Prerequisites

- Node.js with npm.
- A modern browser such as Chrome, Edge, Safari, or Firefox.
- A compatible mobile device for AR testing.
- Camera and motion permissions for AR testing.
- HTTPS for WebXR and camera-based device testing.

### Install the application dependencies

The application package is located in the `main` directory:

```bash
cd main
npm install
```

### Verify the available scripts

```bash
npm run
```

The important scripts are:

| Script | Purpose |
|---|---|
| `npm start` | Start the React development server |
| `npm run build` | Create the optimized production frontend |
| `npm test` | Run the configured test runner |

The repository root package is not the application package. Run these commands from `main`.

## 10. Environment Configuration

The current application contains development-oriented configuration that should be replaced before production deployment.

### Current configuration considerations

- The frontend proxy points to `https://localhost:443`.
- QR codes contain a development/public tunnel URL.
- The backend JWT secret is currently defined directly in `server.js`.
- The server reads local `key.pem` and `cert.pem` files.
- The `.env` file contains a host-check setting used by the development setup.

### Recommended production configuration

Use environment variables for values such as:

```text
PORT=443
JWT_SECRET=<strong-random-secret>
PUBLIC_APP_URL=https://example.com
API_BASE_URL=https://example.com/api
NODE_ENV=production
```

Do not commit private keys, production secrets, database credentials, or payment-provider credentials to the repository.

### HTTPS requirements

WebXR generally requires a secure context. For local testing, the existing certificate files may be used if the browser and device trust them. For production, use a certificate issued by a trusted certificate authority and terminate TLS through a properly configured web server or cloud load balancer.

## 11. Running the Application

### Start the React development server

```bash
cd main
npm start
```

The development server normally opens the React application in the browser. API requests use the proxy configured in `main/package.json`.

### Create a production build

```bash
cd main
npm run build
```

The generated frontend files are placed in `main/build`.

### Start the HTTPS server

```bash
cd main
node server.js
```

The current server is configured to listen on port `443`. On many systems, ports below `1024` require elevated permissions. A non-privileged development port or a reverse proxy may be preferable for local work.

### Basic verification checklist

- Open the catalog page.
- Navigate to a product detail page.
- Confirm that a 3D model loads.
- Add and remove an item from the wishlist.
- Add an item to the cart and change its quantity.
- Register a test account.
- Sign in with the account.
- Submit a test order.
- Open the profile page and check order history.
- Test AR only on a compatible HTTPS device.

## 12. API Documentation

All API routes are defined in `main/server.js`.

### Register a user

```http
POST /api/register
Content-Type: application/json
```

Request body:

```json
{
  "name": "Example User",
  "email": "user@example.com",
  "password": "example-password"
}
```

The server hashes the password and creates an in-memory user record. It rejects an email address that already exists.

### Login

```http
POST /api/login
Content-Type: application/json
```

Request body:

```json
{
  "email": "user@example.com",
  "password": "example-password"
}
```

Successful response:

```json
{
  "token": "<jwt-token>"
}
```

The current token configuration uses a one-hour expiration.

### List products

```http
GET /api/products
```

Returns the catalog product array.

### Retrieve a product

```http
GET /api/products/:id
```

Example:

```http
GET /api/products/1
```

An unknown product ID returns a `404` response.

### Create an order

```http
POST /api/orders
Authorization: Bearer <jwt-token>
Content-Type: application/json
```

Request body:

```json
{
  "items": [
    {
      "id": 1,
      "name": "Sheen Chair",
      "price": 1250,
      "quantity": 1
    }
  ]
}
```

The server associates the order with the authenticated user ID, assigns an order ID, records the date, stores the submitted items, and sets the initial status to `Pending`.

### Retrieve order history

```http
GET /api/orders/history
Authorization: Bearer <jwt-token>
```

The response contains only orders whose stored user ID matches the authenticated JWT user ID.

### Authentication errors

Requests without a token or with an invalid token are rejected by the authentication middleware. Production systems should use consistent status codes, structured error responses, rate limiting, and server-side validation.

## 13. Dataset & Data Sources

### Product metadata

Product metadata is maintained in [main/src/data/ProductItems.js](<C:/Users/srikar/Downloads/all projects/webstore/main/src/data/ProductItems.js>). The metadata includes:

- Numeric product ID
- Product name
- GLB model source
- USDZ model source where available
- Category
- Color
- Price
- Rating
- Description
- Annotation positions and camera targets

### 3D assets

The main product assets are stored in `main/src/assets/models`. The standalone WebXR experience also uses models under `main/WebXR/models`.

### Data persistence

There is no external dataset, product database, recommendation dataset, or machine-learning dataset. The product catalog is static, while users and orders are held in memory by the Express process. Restarting the server clears registered users and orders.

### Asset preparation

For production use, each model should be checked for:

- Correct physical scale.
- Valid geometry and materials.
- Reasonable polygon count.
- Compressed textures.
- Mobile loading performance.
- Valid GLB and USDZ compatibility.
- Correct annotation coordinates.

## 14. Methodology & Implementation

### Component-based implementation

The application is divided into independent React components. Pages such as product listing, product detail, cart, checkout, profile, sign-in, and sign-up are connected through React Router.

### Context-based state management

`AuthContext` manages:

- Current user
- Authentication status
- Login
- Logout
- Registration requests
- JWT restoration from browser storage

`CartContext` manages:

- Current cart items
- Add, remove, and quantity operations
- Cart clearing
- Quantity-based total calculations

The wishlist is currently maintained in the top-level `AppContent` state and passed to the relevant components.

### Product and AR rendering

The high-level product viewer uses the custom `model-viewer` element. It receives the product model path and configuration attributes such as `camera-controls`, `auto-rotate`, `ar`, and `ar-modes`.

The Three.js multi-object viewer creates:

1. A scene.
2. A perspective camera.
3. A WebGL renderer with XR enabled.
4. An AR button.
5. A hit-test source and reticle.
6. GLTF-loaded product objects.
7. Pointer and touch event handlers.

When a user selects the screen, the currently selected model is cloned and positioned using the reticle transform. Pointer movement changes the object position, while two-touch gestures change its scale and rotation.

### Cart calculation

The displayed total follows:

```text
Order total = sum(product price × product quantity)
```

### AR interaction calculation

Object distance is calculated using the Euclidean distance formula:

```text
d = sqrt((x2 - x1)^2 + (y2 - y1)^2 + (z2 - z1)^2)
```

Pinch scaling follows:

```text
scale factor = current touch distance / initial touch distance
```

Rotation follows the difference between the current and initial two-finger angles.

### Authentication methodology

At registration, the server hashes the submitted password using bcrypt. At login, it compares the submitted password with the stored hash. On success, the server signs a JWT containing the user identity and returns it to the frontend.

The frontend stores the token, checks its expiry when restoring the session, and sends it with protected API requests.

### Order methodology

The checkout page collects shipping and payment selections, calculates the cart total, and submits cart items to the protected order endpoint. The server creates the order record and associates it with the authenticated account.

The current implementation is a demonstration checkout and does not authorize or capture a real payment.

## 15. Results & Evaluation

### Implementation metrics

The current source inventory contains approximately:

| Metric | Value |
|---|---:|
| Catalog products | 6 |
| JavaScript/JSX files | 26 |
| CSS files | 19 |
| JavaScript source lines | 2,579 |
| CSS source lines | 2,467 |
| Main API endpoint groups | 6 |
| Main frontend routes, including fallback | 12 |

### Build validation

The production React build completes successfully with `npm run build` from the `main` directory. The generated JavaScript bundle is approximately `332.38 KB` gzipped and the generated CSS bundle is approximately `6.76 KB` gzipped in the current build.

The build reports lint warnings, including unused imports/state and React Hook dependency warnings. These warnings do not currently prevent the production bundle from being generated.

### Functional evaluation

Implemented flows include:

- Catalog navigation.
- Product detail navigation.
- 3D product inspection.
- Product annotations.
- Single-product AR activation.
- Wishlist add/remove.
- Multi-product AR navigation.
- Cart quantity operations.
- Registration and login.
- Protected order creation.
- Order history retrieval.

### Test status

The configured test command is present, but the repository currently contains no matching automated test files. Consequently, there is no automated unit-test coverage or formal end-to-end pass rate to report.

### Recommended evaluation metrics

Future evaluation should measure:

- Time required to locate a product.
- Time required to place a model in AR.
- AR placement success rate.
- Model loading time on mobile networks.
- Frame rate during AR interaction.
- Tracking stability.
- Checkout completion rate.
- User satisfaction and perceived usefulness.
- Conversion difference between 3D/AR and non-AR experiences.

## 16. Limitations

### Data and persistence

- Users and orders are stored in memory.
- Data is lost when the server restarts.
- There is no administrative product management.
- There is no database migration or backup strategy.

### Commerce

- No real payment provider is integrated.
- Shipping information is collected but not persisted with the order.
- Inventory, tax, shipping cost, refunds, and order cancellation are not implemented.
- Product prices are trusted from the submitted client payload and should be revalidated on the server.

### Security

- The JWT secret is currently hardcoded in the server source.
- Local certificates are not suitable for production.
- Input validation and rate limiting are limited.
- Browser local storage is used for the authentication token.
- Production deployment requires secure secret and certificate management.

### AR and 3D

- WebXR availability varies by device and browser.
- Models may load slowly on mobile devices.
- AR tracking depends on lighting, surfaces, camera quality, and device sensors.
- Annotation positions are model-specific and require careful asset preparation.
- The current collision detection is a basic distance check rather than full geometric collision detection.

### Quality and maintainability

- Automated tests are not currently present.
- Some unused variables and imports generate build warnings.
- There are duplicated or experimental AR implementation paths.
- Development URLs are embedded in parts of the frontend.

## 17. Future Scope

### Persistence and backend improvements

- Add PostgreSQL, MongoDB, or another production database.
- Create user, product, order, order-item, wishlist, and payment models.
- Add migrations, indexes, backups, and transactional order creation.
- Move product data from the frontend into the backend catalog API.

### Security improvements

- Move secrets to environment variables or a secret manager.
- Add schema validation for every request.
- Recalculate prices and validate product IDs on the server.
- Add rate limiting, secure headers, CSRF protection where applicable, and audit logging.
- Consider secure, HTTP-only cookies for session tokens.

### Commerce improvements

- Integrate Stripe, Razorpay, PayPal, or another payment provider.
- Add inventory availability and stock reservations.
- Persist shipping address and payment status.
- Add order status transitions, cancellation, returns, and notifications.

### AR improvements

- Add device capability detection and graceful non-AR fallback.
- Improve surface visualization and placement guidance.
- Add object deletion, duplication, and reset controls.
- Add better object selection and full geometric collision detection.
- Optimize models with compression, level of detail, and progressive loading.
- Support more product categories and configurable materials.

### Engineering improvements

- Add unit tests for contexts and calculation logic.
- Add API integration tests.
- Add browser end-to-end tests for catalog, authentication, cart, and checkout.
- Add performance monitoring and error reporting.
- Remove unused code and resolve React Hook warnings.
- Add CI checks for formatting, linting, tests, and production builds.

## 18. Contributing

Contributions are welcome.

### Suggested workflow

1. Fork the repository.
2. Create a descriptive feature branch.
3. Install dependencies from the `main` directory.
4. Make a focused change.
5. Test the affected user flow.
6. Run the production build.
7. Update documentation when behavior or setup changes.
8. Open a pull request with a clear summary and testing notes.

### Contribution guidelines

- Preserve existing React and component patterns.
- Do not commit credentials, private keys, or production secrets.
- Keep 3D assets optimized for web and mobile use.
- Include reproduction steps for bug fixes.
- Mention device and browser details for AR-related changes.

## 19. License

The application package declares the ISC license in [main/package.json](<C:/Users/srikar/Downloads/all projects/webstore/main/package.json>). Review the repository's license metadata before redistributing the project or its bundled 3D assets, because model assets may have terms separate from the application source.

## 20. Authors & Acknowledgements

AR Web Store was developed as an augmented-reality e-commerce prototype.

The project acknowledges:

- The React community for the component framework.
- The Express and Node.js communities for server-side tooling.
- Three.js contributors for WebGL and WebXR utilities.
- The WebXR community for browser-based immersive experiences.
- Google Model Viewer for simplified 3D and AR presentation.
- The open-source ecosystem used for routing, authentication, QR generation, lazy loading, and interface components.

For questions, improvements, or collaboration, open an issue or pull request in the repository.
