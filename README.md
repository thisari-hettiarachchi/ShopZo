<img width="1716" height="916" alt="shopzo" src="https://github.com/user-attachments/assets/0f8b5e8a-07d3-40fb-a7fa-d0c9f753150c" />

## 🛍️ ShopZo – Multi-Vendor Online Marketplace

ShopZo is a full-stack e-commerce platform that brings customers, independent vendors, and administrators together. Customers can discover and purchase products, vendors can manage their stores and orders, and administrators can oversee marketplace operations through separate web dashboards.

The project is organized as three React frontends and three Express APIs. MongoDB stores application data, while integrations support product media, payments, and transactional email.

## ✨ Features

- 🛒 **Customer storefront** – Browse categories, search and filter products, view product details, and explore new arrivals, best sellers, and flash sales.
- 👤 **Customer accounts** – Register and sign in, manage profile and addresses, and view orders, notifications, returns, and cancellations.
- ❤️ **Cart and wishlist** – Save products and manage a shopping cart across the shopping experience.
- 💳 **Checkout and payments** – Create orders and process checkout through Stripe.
- 🏪 **Vendor dashboard** – Manage store profile, products, inventory, orders, promotions, coupons, and earnings.
- 📈 **Vendor insights** – View analytics, reviews, notifications, and customer conversations.
- 🧑‍💼 **Admin dashboard** – Manage products, vendors, categories, banners, settings, commissions, promotions, and marketplace analytics.
- 📧 **Email and notifications** – Support order and vendor notifications, newsletter subscriptions, and email delivery integrations.
- ☁️ **Media hosting** – Use Cloudinary for product and other uploaded images.
- 📱 **Responsive interfaces** – Separate customer, vendor, and admin web applications built with React.

## 🧰 Built With

- **Frontend:** React, Vite, React Router, Tailwind CSS, Axios, Framer Motion
- **Backend:** Node.js, Express, Mongoose, JWT authentication
- **Database:** MongoDB
- **Integrations:** Stripe, Cloudinary, Resend/Nodemailer, Inngest

## 📋 Requirements

- Node.js (a current LTS release) and npm
- MongoDB connection string
- Credentials for the integrations you intend to use (for example Stripe and Cloudinary)

## 📁 Project Structure

```text
ShopZo/
├── frontend/
│   ├── client/                 # Customer storefront (Vite, port 5173)
│   ├── vendor/                 # Vendor dashboard (Vite, port 5174)
│   └── admin/                  # Admin dashboard (Vite, port 5175)
├── backend/
│   ├── client/                 # Customer API (port 5000)
│   ├── vendor/                 # Vendor API (port 5001)
│   └── admin/                  # Admin API (port 5002)
└── README.md
```

Each frontend and backend has its own `package.json` and dependencies. Run commands from the corresponding directory.

## 🚀 Getting Started

### 1. Get the source

```bash
git clone <repository-url>
cd ShopZo
```

### 2. Configure the backends

Create a `.env` file in each backend directory (`backend/client`, `backend/vendor`, and `backend/admin`) before starting its API. At minimum, configure the MongoDB connection using `MONGO_URI` (or `MONGODB_URI`). Add credentials for the services used by that API.

Common backend settings include:

| Variable | Purpose |
|---|---|
| `PORT` | API port; defaults to 5000 (client), 5001 (vendor), or 5002 (admin) |
| `MONGO_URI` or `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign and verify authentication tokens |
| `CORS_ORIGIN` | Optional comma-separated list of allowed frontend origins |
| `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary media uploads |
| `STRIPE_SECRET_KEY` | Stripe checkout (client API) |
| `STRIPE_CURRENCY` | Checkout currency; defaults to `lkr` |
| `CLIENT_FRONTEND_URL` | Customer frontend URL used for checkout redirects |
| `RESEND_API_KEY` and email settings | Newsletter and transactional email, as configured |

The client API also uses Stripe's webhook endpoint at `/api/checkout/webhook`; configure the matching webhook secret in the environment when enabling Stripe webhooks. See each backend's `src/config` and `src` files for integration-specific settings. Keep `.env` files private and never commit real credentials.

### 3. Install dependencies

Install dependencies in all six application directories:

```bash
npm --prefix backend/client install
npm --prefix backend/vendor install
npm --prefix backend/admin install
npm --prefix frontend/client install
npm --prefix frontend/vendor install
npm --prefix frontend/admin install
```

### 4. Start the APIs

In separate terminals, run:

```bash
cd backend/client && npm run dev
cd backend/vendor && npm run dev
cd backend/admin && npm run dev
```

The APIs default to `http://localhost:5000`, `http://localhost:5001`, and `http://localhost:5002` respectively.

### 5. Start the frontends

In three more terminals, run:

```bash
cd frontend/client && npm run dev
cd frontend/vendor && npm run dev
cd frontend/admin && npm run dev
```

Vite normally uses ports 5173, 5174, and 5175 for the customer, vendor, and admin applications. If a port is occupied, Vite may select another one. The frontends include local API URL fallbacks; to set URLs explicitly, use the relevant `VITE_*_API_BASE_URL` or `VITE_API_URL` variables referenced in their service files.

## 🧑‍💻 Useful Commands

Run these from the relevant application directory:

| Command | Description |
|---|---|
| `npm run dev` | Start a frontend with Vite, or a backend with Nodemon |
| `npm start` | Start a backend with Node.js |
| `npm run build` | Build a frontend for production |
| `npm run preview` | Preview a built frontend locally |
| `npm run lint` | Run ESLint on a frontend |
| `npm run seed:admin` | Create or update an admin account (`backend/admin`) |

For the admin seed script, set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optionally `ADMIN_NAME` in `backend/admin/.env` before running it.

## 🔌 API Overview

- **Client API** (`backend/client`): authentication, products, cart, wishlist, categories, banners, user profile and addresses, orders, checkout, chat, notifications, and newsletter.
- **Vendor API** (`backend/vendor`): vendor authentication and profile, products, orders, analytics, coupons, chat, reviews, banners, and categories.
- **Admin API** (`backend/admin`): admin authentication, dashboard analytics, products, categories, settings, and banners.

Each API exposes a root health response at `/`. API routes are mounted under `/api`.

## 🔐 Security and Privacy

- Store secrets in local environment files or your deployment provider's secret manager.
- Use strong, unique values for JWT secrets and admin credentials.
- Do not expose backend secrets in frontend `VITE_*` variables; Vite variables are bundled into browser code.
- Customer and marketplace data is persisted in the configured MongoDB database. Media, payment, and email processing may send the relevant data to the configured third-party providers.

## 📄 License

No license file is currently included in this repository. Add a `LICENSE` file if you intend to publish the project with a specific license.
