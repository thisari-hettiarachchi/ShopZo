<img width="1716" height="916" alt="shopzo" src="https://github.com/user-attachments/assets/c5d7073e-d150-4f16-a4ae-0431ad11e3f2" />


## 🛍️ ShopZo – Multi-Vendor Online Marketplace

ShopZo is a full-stack, multi-vendor e-commerce platform designed to bring customers, independent vendors, and administrators together in one seamless marketplace.

Customers can explore products, discover great deals, manage shopping carts, and purchase products online. Vendors can manage their stores, products, inventory, and orders, while administrators oversee marketplace operations through a dedicated management dashboard.

Built with React, Node.js, Express, and MongoDB, ShopZo provides three independent frontend applications and three dedicated backend APIs to support a scalable marketplace experience. 🚀

## ✨ Key Features

### 🛒 Customer Storefront
- Browse products across multiple categories.
- Search and filter products easily.
- Explore detailed product pages.
- Discover new arrivals and best-selling products.
- Explore flash sales and promotional offers.

### 👤 Customer Account Management
- Register and securely sign in.
- Manage personal profile information.
- Add and manage delivery addresses.
- View order history and order details.
- Track notifications, returns, and cancellations.

### ❤️ Shopping Cart & Wishlist
- Add and remove products from the shopping cart.
- Manage selected products before checkout.
- Save favourite products to a wishlist.
- Conveniently manage shopping selections.

### 💳 Checkout & Payments
- Complete the online checkout process.
- Create and manage customer orders.
- Integrate Stripe for payment processing.
- Support checkout currency configuration.

### 🏪 Vendor Dashboard
- Manage vendor store profiles.
- Add, update, and manage products.
- Maintain product inventory.
- View and process customer orders.
- Manage promotions and discount coupons.
- Monitor store earnings.

### 📊 Vendor Analytics & Management
- View store performance analytics.
- Manage customer reviews.
- Receive notifications.
- Communicate with customers.
- Manage store-related promotional activities.

### 🧑‍💼 Administrator Dashboard
- Manage marketplace products and vendors.
- Manage product categories and banners.
- Configure marketplace settings.
- Manage commissions and promotions.
- Monitor marketplace analytics.
- Oversee overall marketplace operations.

### 📧 Email & Notifications
- Support transactional email delivery.
- Send order and vendor-related notifications.
- Manage newsletter subscriptions.
- Integrate email services for application communication.

### ☁️ Cloud Media Management
- Upload and host product images using Cloudinary.
- Manage uploaded marketplace media.
- Integrate cloud-based image hosting.

### 📱 Responsive User Interfaces
- Dedicated customer storefront.
- Independent vendor dashboard.
- Separate administrator dashboard.
- Responsive layouts for different screen sizes.
- Smooth navigation and interactive UI components.

## 🧰 Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, Vite, React Router |
| Styling | Tailwind CSS |
| UI & Animations | Framer Motion |
| HTTP Requests | Axios |
| Backend Runtime | Node.js |
| Backend Framework | Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JWT |
| Payment Integration | Stripe |
| Image Hosting | Cloudinary |
| Email Services | Resend, Nodemailer |
| Background Workflows | Inngest |

## 📋 Prerequisites

Before running ShopZo locally, ensure you have:

- Node.js (current LTS version recommended).
- npm package manager.
- MongoDB database or MongoDB Atlas connection.
- Git for version control.
- A modern web browser.
- Required third-party service credentials for integrations you intend to use.

**Optional integrations:**
- Stripe account for payment processing.
- Cloudinary account for media uploads.
- Resend or SMTP credentials for email delivery.
- Inngest configuration for background workflows.

## 📁 Project Structure

ShopZo follows a multi-application architecture with separate frontend and backend applications for customers, vendors, and administrators.

```text
ShopZo/
│
├── frontend/
│   │
│   ├── client/                 # Customer storefront
│   │                            # React + Vite (Port 5173)
│   │
│   ├── vendor/                 # Vendor dashboard
│   │                            # React + Vite (Port 5174)
│   │
│   └── admin/                  # Administrator dashboard
│                                # React + Vite (Port 5175)
│
├── backend/
│   │
│   ├── client/                 # Customer API
│   │                            # Express.js (Port 5000)
│   │
│   ├── vendor/                 # Vendor API
│   │                            # Express.js (Port 5001)
│   │
│   └── admin/                  # Administrator API
│                                # Express.js (Port 5002)
│
└── README.md                   # Project documentation
```

Each frontend and backend application maintains its own `package.json`, dependencies, and configuration.

## 🚀 Getting Started

Follow these steps to set up ShopZo on your local development environment.

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ShopZo
```

### 2. Configure Backend Environment Variables

Create a `.env` file inside each backend directory:

```text
backend/
├── client/.env
├── vendor/.env
└── admin/.env
```

Configure the required environment variables according to each backend's implementation.

| Variable | Purpose |
|---|---|
| `PORT` | Backend server port |
| `MONGO_URI` / `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | JWT authentication signing secret |
| `CORS_ORIGIN` | Allowed frontend origins |
| `CLOUDINARY_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `STRIPE_SECRET_KEY` | Stripe payment processing |
| `STRIPE_CURRENCY` | Checkout currency (defaults to `lkr`) |
| `CLIENT_FRONTEND_URL` | Customer frontend URL for checkout redirects |
| `RESEND_API_KEY` | Resend email service authentication |

Additional integration-specific variables may be required depending on the backend configuration.

**Important:** The client API uses a Stripe webhook endpoint at `/api/checkout/webhook`. Configure the corresponding webhook signing secret when enabling Stripe webhooks.

Refer to each backend's configuration and source files for the exact environment variables required.

### 3. Install Dependencies

Install dependencies for all six applications.

```bash
npm --prefix backend/client install
npm --prefix backend/vendor install
npm --prefix backend/admin install

npm --prefix frontend/client install
npm --prefix frontend/vendor install
npm --prefix frontend/admin install
```

### 4. Start the Backend APIs

Start each backend in a separate terminal.

**Customer API**

```bash
cd backend/client
npm run dev
```

**Vendor API**

```bash
cd backend/vendor
npm run dev
```

**Admin API**

```bash
cd backend/admin
npm run dev
```

Default backend addresses:

| Application | Local API URL |
|---|---|
| Customer API | `http://localhost:5000` |
| Vendor API | `http://localhost:5001` |
| Admin API | `http://localhost:5002` |

### 5. Start the Frontend Applications

Open three additional terminals.

**Customer Storefront**

```bash
cd frontend/client
npm run dev
```

**Vendor Dashboard**

```bash
cd frontend/vendor
npm run dev
```

**Admin Dashboard**

```bash
cd frontend/admin
npm run dev
```

Default frontend addresses:

| Application | Local URL |
|---|---|
| Customer Storefront | `http://localhost:5173` |
| Vendor Dashboard | `http://localhost:5174` |
| Admin Dashboard | `http://localhost:5175` |

> **Note:** Vite may automatically select another available port if the default port is already occupied. Frontend API URLs can be configured through the relevant `VITE_*_API_BASE_URL` or `VITE_API_URL` variables referenced in the application service files.

## 🧑‍💻 Development Commands

The following commands are available depending on the application directory.

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm start` | Start a backend using Node.js |
| `npm run build` | Build a frontend for production |
| `npm run preview` | Preview a production frontend build |
| `npm run lint` | Run ESLint on a frontend |
| `npm run seed:admin` | Create or update an admin account |

### 🔑 Create an Administrator Account

The admin backend provides an administrator seeding script.

Configure the following variables in `backend/admin/.env`:

```env
ADMIN_EMAIL=your-admin-email
ADMIN_PASSWORD=your-secure-password
ADMIN_NAME=Administrator
```

Run the command from the admin backend directory:

```bash
npm run seed:admin
```

## 🔌 API Overview

ShopZo uses three independent Express APIs to separate customer, vendor, and administrator functionality.

| Backend | Main Responsibilities |
|---|---|
| Customer API | Authentication, products, cart, wishlist, categories, banners, profiles, addresses, orders, checkout, chat, notifications, and newsletter |
| Vendor API | Vendor authentication, store profiles, products, orders, analytics, coupons, chat, reviews, banners, and categories |
| Admin API | Administrator authentication, dashboard analytics, products, categories, settings, and banners |

Each API provides a root health response at `/`, with application routes mounted under `/api`.

## 🔐 Security & Privacy

Security is essential for an e-commerce platform that handles customer accounts, payments, and marketplace transactions.

Before deploying ShopZo, consider the following:

- 🔑 Store sensitive credentials in environment variables or deployment secret managers.
- 🛡️ Use strong, unique JWT secrets.
- 🚫 Never commit `.env` files or private API credentials.
- 🔒 Never expose backend secrets through frontend `VITE_*` environment variables.
- 👤 Implement appropriate authentication and role-based authorization.
- 🗄️ Configure secure MongoDB access and database permissions.
- 💳 Verify Stripe payment and webhook requests securely.
- ☁️ Configure appropriate Cloudinary upload permissions.
- 📧 Protect customer information used in transactional emails.
- 🌐 Use HTTPS for deployed applications.
- 🔍 Validate and sanitize incoming user data.

**Privacy note:** Customer and marketplace information is stored in MongoDB, while relevant media, payment, and email operations may involve the configured third-party services.

## 🚀 Future Enhancements

Potential improvements to expand the ShopZo marketplace:

- 📱 Dedicated mobile shopping application.
- 🤖 AI-powered personalized product recommendations.
- 📦 Advanced shipment and delivery tracking.
- ⭐ Enhanced product ratings and review management.
- 🎟️ Advanced promotional campaigns and loyalty rewards.
- 📊 Advanced marketplace analytics and reporting.
- 🔔 Real-time order and delivery notifications.
- 🌍 Multi-language and multi-currency support.

## 📄 License

No license file is currently included in this repository. Add a `LICENSE` file if you intend to distribute ShopZo under a specific open-source license.

---

<div align="center">

### 🛍️ Shop Smart. Sell Better. Grow Together.

**One marketplace. Three experiences. Endless possibilities.** 💙

Built with ❤️ using React, Node.js, Express, and MongoDB.

</div>
