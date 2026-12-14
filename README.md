# Backend Final Project - Group 6

> [!NOTE]
> **This is a demo of an archived course project.** The live version runs on an in-memory database with sample data: nothing you do there is saved, and all data resets whenever the server restarts. See [Live Demo](#live-demo).

A comprehensive inventory and asset management system with role-based access control, dual authentication methods (web + API), and multi-database support (MongoDB & Supabase).

## Overview

This is a full-stack backend application built with **Express.js** that provides:

- **User Authentication & Authorization** - JWT-based login, registration, and role management
- **Inventory Management** - Full CRUD operations for items with history tracking
- **Check-in/Check-out System** - Track item transactions with timestamps
- **Admin Dashboard** - User management, API key management, and reporting
- **Dual Interfaces** - Web UI (Handlebars templating) + RESTful API
- **Multi-Database Support** - Switch between MongoDB and Supabase seamlessly, plus an in-memory provider for the demo

## Live Demo

**Demo:** [https://inventory-sys-project.onrender.com](https://inventory-sys-project.onrender.com)

This project was built as a university group project (Group 6) and is no longer actively developed. The original deployments are offline. The demo was added afterwards so the project can be tried without setting up a database.

- **Sample data only.** The demo uses the in-memory provider (`DB_PROVIDER=memory`), seeded with fictional users and items on startup.
- **Nothing is saved.** Changes, uploads and new accounts are lost whenever the server restarts.
- **Slow first load.** The demo is on a free host that sleeps when idle, so the first request can take up to a minute.
- **Upload limits.** Files are capped at 2 MB each and 50 MB in total.

### Demo Accounts

All accounts use the password `demo1234`.

| Email | Role | Notes |
| --- | --- | --- |
| `admin@demo.test` | Admin | User and API key management |
| `tech1@demo.test` | Technician | Has an item checked out |
| `tech2@demo.test` | Technician | Has an item checked out |
| `disabled@demo.test` | Technician | Disabled account, login is rejected |

## Getting Started

### Prerequisites

- **Node.js** v18+ and npm
- **MongoDB** (local or cloud URI) OR **Supabase** account with credentials
- **Git** for version control

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/DuckFromAPond/Inventory-sys-project.git
   cd Inventory-sys-project
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**
   - Copy `.env.example` to `.env`
   - Fill in your configuration (see [Configuration](#configuration) below)

   ```bash
   cp .env.example .env
   ```

4. **Start the application**

   ```bash
   # Development (with hot-reload)
   npm run dev

   # Production
   npm start
   ```

The application will be available at `http://localhost:3000` (or your configured port/domain/base_url).

> **Quickest way to try it locally:** set `DB_PROVIDER=memory` in `.env`. No database is needed, and the app starts with the demo accounts above.

## Configuration

Create a `.env` file in the project root with the following variables:

```env
# Server Configuration
PORT=3000                              # Server port (default: 3000)
DOMAIN=localhost                       # Domain name for local development
BASE_URL=http://localhost:3000         # Full base URL (used in production)
NODE_ENV=development                   # Environment: development or production

# Database Configuration
DB_PROVIDER=mongodb                    # Database provider: mongodb, supabase or memory
MONGO_URI=mongodb://...                # MongoDB connection string (if using MongoDB)
SUPABASE_URL=https://...               # Supabase project URL (if using Supabase)
SUPABASE_SERVICE_ROLE_KEY=...          # Supabase service role key (if using Supabase)

# Security
JWT_SECRET=your-jwt-secret-key         # Secret for JWT token signing
SESSION_SECRET=your-session-secret     # Secret for session management
```

### Database Provider Selection

The application supports three database backends:

#### MongoDB

- Set `DB_PROVIDER=mongodb`
- Provide a valid `MONGO_URI` (e.g., `mongodb://localhost:27017/inventory`)
- Supports local MongoDB or MongoDB Atlas

- Run `npm run seed` to reset a **local** database and fill it with the demo data (refuses to run against a remote database)

#### Memory (demo)

- Set `DB_PROVIDER=memory`
- No database or credentials needed
- Seeds itself with the demo data on startup; all data, including uploaded files, is held in RAM and lost on restart
- Used for the hosted demo

#### Supabase (PostgreSQL)

- Set `DB_PROVIDER=supabase`
- Provide `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
- Full PostgreSQL support with Supabase Auth integration
- **Note:** Supabase is deprecated and is no longer updated to match current production build (the design is left here in case anyone wants to build upon it)

## Project Structure

```
backend-final-project-group-6/
├── app.js                          # Main Express application
├── config/
│   └── app.config.js               # Configuration loader
├── controllers/                    # Request handlers
│   ├── auth.controller.js          # Authentication logic
│   ├── public.controller.js        # Web UI controllers
│   ├── api.controller.js           # API endpoint handlers
│   ├── admin.controller.js         # Admin functions
│   └── key.controller.js           # API key management
├── routes/                         # Express route definitions
│   ├── auth.routes.js              # Authentication routes
│   ├── public.routes.js            # Web UI routes
│   ├── api.routes.js               # API routes
│   └── admin.routes.js             # Admin routes (optional)
├── middleware/                     # Custom middleware
│   ├── authMiddleware.js           # JWT verification & auth
│   ├── apiAuthMiddleware.js        # API key verification
│   ├── roleCheck.js                # Role-based access control
│   └── rateLimiter.js              # Rate limiting
├── services/                       # Business logic
│   ├── itemService.js              # Item operations
│   ├── userService.js              # User operations
│   └── adminService.js             # Admin operations
├── data/                           # Database providers & models
│   ├── MongoDBProvider.js          # MongoDB implementation
│   ├── SupabaseProvider.js         # Supabase implementation
│   ├── MemoryProvider.js           # In-memory implementation (demo)
│   ├── demoData.js                 # Demo data for seeding
│   ├── databaseProvider.js         # Base interface
│   ├── models/                     # Data models/schemas
│   └── databaseSchema/             # Schema definitions
├── utils/                          # Utility functions
│   ├── createDBProvider.js         # Database provider factory
│   └── dbProviderShared.js         # Shared DB context
├── views/                          # Handlebars templates
│   ├── layouts/                    # Layout templates
│   └── partials/                   # Reusable partial components
├── scripts/
│   └── seed.js                     # Reset a local MongoDB with demo data
├── public/                         # Static assets (CSS, JS, images)
├── package.json                    # Dependencies & scripts
└── .env.example                    # Environment variable template
```

## Key Features

### 1. **Authentication & Authorization**

#### Web Authentication

- **Login** (`POST /login`) - JWT-based authentication
- **Register** (`POST /register`) - Create new user accounts
- **Logout** (`GET /logout`) - Clear session and JWT
- **Rate Limiting** - Login attempts limited to prevent brute force

#### API Authentication

- **API Login** (`POST /api/login`) - Generate JWT for API use
- **API Keys** - Generate and manage persistent API keys for long-lived access
- **Header-based Auth** - `Authorization: Bearer <token>` for API requests

#### Role-Based Access Control (RBAC)

- **User Roles**
  - `Admin` - Full system access, user/key management
  - `Technician` - Regular user, item access
- **Protected Routes** - All sensitive endpoints require authentication
- **Role Enforcement** - Admin-only routes check role status

### 2. **Inventory Management**

#### Items CRUD

- **View Items** (`GET /items`) - List all items with optional filtering
- **Item Details** (`GET /items/:id`) - View full item information
- **Create Item** (`POST /items`) - Add new items to inventory
- **Update Item** (`PUT /items/:id`) - Modify existing items
- **Delete Item** (`DELETE /items/:id`) - Remove items (Admin only)
- **Item History** (`GET /items/:id/history`) - View transaction history

#### Transaction System

- **Check-In** (`POST /transactions/checkin`) - User checks in an item
- **Check-Out** (`POST /transactions/checkout`) - User checks out an item
- **Admin Check-Out** (`POST /transactions/adminCheckout`) - Force check-out as Admin
- **Transaction Logging** - All transactions tracked with timestamps

### 3. **Admin Dashboard**

#### User Management

- **List Users** (`GET /users`) - View all system users
- **Change Role** (`POST /users/:id/role`) - Promote/demote users
- **Toggle Status** (`POST /users/:id/status`) - Enable/disable user accounts

#### API Key Management

- **List Keys** (`GET /keys`) - View active API keys
- **Generate Key** (`POST /keys/generate`) - Create new API keys
- **Revoke Key** (`POST /keys/revoke/:id`) - Deactivate API keys

#### Reporting

- **Dashboard** (`GET /`) - Home overview with user's activity
- **Report Page** (`GET /report`) - Generate inventory reports
- **Activity Logs** (`GET /logs`) - View system activity

### 4. **Web Interface**

Built with **Express Handlebars** templating:

- Responsive HTML pages for all major features
- Dynamic navigation based on user roles
- Form handling for create/update operations
- Error pages (403, 404, 500)

### 5. **API Interface**

RESTful API with JSON request/response:

- All functionality accessible via `/api/*` routes
- API key and JWT authentication
- Proper HTTP status codes and error messages
- Rate limiting on login endpoints

## PUBLIC-facing Endpoints

### Authentication

```
POST   /login                      - Web login
GET    /login                      - Show login form
POST   /register                   - Web registration
GET    /register                   - Show registration form
GET    /logout                     - Clear session
```

### Items

```
GET    /items                      - List all items
GET    /items/:id                  - Get item details
GET    /items/:id/history          - Get item transaction history
POST   /items                      - Create item
PUT    /items/:id                  - Update item
DELETE /items/:id                  - Delete item (Admin)
```

### Transactions

```
POST   /transactions/checkin       - Check in item
POST   /transactions/checkout      - Check out item
POST   /transactions/adminCheckout - Admin force checkout
POST   /transactions/adminCheckin  - Admin force checkout
```

### Admin - Users

```
GET    /users                      - List all users (Admin)
POST   /users/:id/role             - Change user role (Admin)
POST   /users/:id/status           - Toggle user status (Admin)
POST   /users/create               - Create user (Admin)
```

### Admin - API Keys

```
GET    /keys                       - List API keys (Admin)
POST   /keys/generate              - Generate new key (Admin)
POST   /keys/revoke/:id            - Revoke key (Admin)
```

### Other

```
GET    /                           - Dashboard home
GET    /home                       - Home page
GET    /owned                      - User's owned items
GET    /report                     - Reports page
GET    /logs                       - Activity logs
GET    /files/:bucket/:id          - Reference/Image file
```

## API Examples
The examples below use a local server. To try them against the demo, replace `http://localhost:3000` with the [demo URL](#live-demo) and use the demo accounts.

### Authentication

#### Login

Authenticates a user and provides a session token.

- **Endpoint:** `POST /api/login`
- **Inputs:** `email` and `password` (JSON).
- **Outputs:** A success message, a **JWT token** for session management, and a **user object** containing the `id`, `email`, and `role`.

```bash
curl -X POST http://localhost:3000/api/login \
     -H "Content-Type: application/json" \
     -d '{"email": "admin@demo.test", "password": "demo1234"}'
```

---

### User Management

#### List Users (Admin)

Retrieves a complete list of all users in the system.

- **Endpoint:** `GET /api/users`
- **Inputs:** None (requires Bearer Token in Header).
- **Outputs:** A success flag, user count, and an array of **user objects** containing detailed profile and status information (id, email, name, role, status, createdAt, disabledAt).
- **Role Requirement:** Admin-only

```bash
curl -X GET http://localhost:3000/api/users \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer [your_token]"
```

---

#### Create User (Admin)

Registers a new user account within the system.

- **Endpoint:** `POST /api/users`
- **Inputs:** `email`, `name`, `password`, and `role` (Admin/Technician).
- **Outputs:** The newly created user object and a success status.
- **Role Requirement:** Admin-only

```bash
curl -X POST http://localhost:3000/api/users \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer [your_token]" \
     -d '{
       "email": "user@example.com",
       "name": "John Doe",
       "password": "superStrongPassword",
       "role": "Technician"
     }'
```

---

#### Update User Role (Admin)

Modifies the access level assigned to a specific user.

- **Endpoint:** `PATCH /api/users/[USER_ID]/role`
- **Inputs:** `role` (Admin/Technician) (JSON) and `USER_ID` (URL Parameter).
- **Outputs:** Success confirmation and the updated user object.
- **Role Requirement:** Admin-only

```bash
curl -X PATCH http://localhost:3000/api/users/[USER_ID]/role \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer [your_token]" \
     -d '{
       "role": "Admin"
     }'
```

---

#### Update User Status (Admin)

Changes a user's account status (e.g., to "Disabled" or "Active").

- **Endpoint:** `PATCH /api/users/[USER_ID]/status`
- **Inputs:** `status` (Disabled/Active) and `USER_ID` (URL Parameter).
- **Outputs:** Success confirmation and updated status details.
- **Role Requirement:** Admin-only

```bash
curl -X PATCH http://localhost:3000/api/users/[USER_ID]/status \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer [your_token]" \
     -d '{
       "status": "Disabled"
     }'
```

---

### Key Management

#### List API Keys (Admin)

Retrieves all generated API keys in the system.

- **Endpoint:** `GET /api/keys`
- **Inputs:** None (requires Admin Bearer Token in Header).
- **Outputs:** A success flag and an array containing all API key objects.
- **Role Requirement:** Admin-only

```bash
curl -X GET http://localhost:3000/api/keys \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer [your_token]"
```

---

#### Create API Key (Admin)

Generates a new API key for a specific user. **Note:** This is the only time the raw key is visible.

- **Endpoint:** `POST /api/keys`
- **Inputs:** `name` (label for the key) and `userId` (the owner of the key).
- **Outputs:** A success flag and the `raw` API key string.
- **Role Requirement:** Admin-only

```bash
curl -X POST http://localhost:3000/api/keys \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer [your_token]" \
     -d '{"name": "My Key", "userId": "123"}'
```

---

#### Revoke API Key (Admin)

Permanently deletes/invalidates an existing API key.

- **Endpoint:** `DELETE /api/keys/[KEY_ID]`
- **Inputs:** `KEY_ID` (URL Parameter).
- **Outputs:** A success flag and a confirmation message.
- **Role Requirement:** Admin-only

```bash
curl -X DELETE http://localhost:3000/api/keys/[KEY_ID] \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer [your_token]"
```

---

### Item Management

#### Get All Items

Retrieves a list of all items along with available categories and statuses.

- **Endpoint:** `GET /api/items`
- **Inputs:** None
- **Outputs:** List of items, categories, and statuses.
- **Auth:** API Key or Admin JWT

```bash
curl -X GET http://localhost:3000/api/items \
     -H "X-API-Key: [your_api_key]"
# or
curl -X GET http://localhost:3000/api/items \
     -H "Authorization: Bearer [your_token]"
```

---

#### Get Item by ID

Retrieves details of a specific item including its statuses and retirement state.

- **Endpoint:** `GET /api/items/[ITEM_ID]`
- **Inputs:** `ITEM_ID` (URL Parameter)
- **Outputs:** Item object with full details.
- **Auth:** API Key or Admin JWT

```bash
curl -X GET http://localhost:3000/api/items/[ITEM_ID] \
     -H "X-API-Key: [your_api_key]"
# or
curl -X GET http://localhost:3000/api/items/[ITEM_ID] \
     -H "Authorization: Bearer [your_token]"
```

---

#### Get Item History

Retrieves the borrowing/assignment history of a specific item.

- **Endpoint:** `GET /api/items/[ITEM_ID]/history`
- **Inputs:** `ITEM_ID` (URL Parameter)
- **Outputs:** Item details and its history records.
- **Auth:** API Key or Admin JWT

```bash
curl -X GET http://localhost:3000/api/items/[ITEM_ID]/history \
     -H "X-API-Key: [your_api_key]"
# or
curl -X GET http://localhost:3000/api/items/[ITEM_ID]/history \
     -H "Authorization: Bearer [your_token]"
```

---

#### Create Item

Adds a new item to the inventory. Serial number must be unique.

- **Endpoint:** `POST /api/items`
- **Inputs:** `name`, `description`, `brand`, `model`, `category`, `subCategory`, `serial`, `status`, `dateAcquired`, `image` (all `multipart/form-data`)
- **Outputs:** Success confirmation and the created item object.
- **Auth:** API Key or Admin JWT

```bash
curl -X POST http://localhost:3000/api/items \
     -H "X-API-Key: [your_api_key]" \
     -F "name=Mac Mini M2" \
     -F "description=Apple Mac Mini with M2 chip" \
     -F "brand=Apple" \
     -F "model=Mac Mini M2" \
     -F "category=Computers" \
     -F "subCategory=Desktop" \
     -F "serial=[unique_serial]" \
     -F "status=Available" \
     -F "dateAcquired=2023-11-05" \
     -F "image=@images/image_1.png"
```

> `category` accepts: `Computers`, `Peripherals`  
> `subCategory` accepts: `Laptop`, `Desktop`, `Server`, `Monitor`, `Keyboard`, `Mouse`, `Scanner`, `Printer`  
> `status` accepts: `Available`, `Maintenance`

---

#### Edit Item

Updates an existing item. All fields are required. Items with status `In-Use` cannot be edited.

- **Endpoint:** `PUT /api/items/[ITEM_ID]`
- **Inputs:** `ITEM_ID` (URL Parameter) and all item fields (same as Create) (`multipart/form-data`)
- **Outputs:** Success confirmation and the updated item object.
- **Auth:** API Key or Admin JWT

```bash
curl -X PUT http://localhost:3000/api/items/[ITEM_ID] \
     -H "X-API-Key: [your_api_key]" \
     -F "name=Mac Mini M2" \
     -F "description=Apple Mac Mini with M2 chip" \
     -F "brand=Apple" \
     -F "model=Mac Mini M2" \
     -F "category=Computers" \
     -F "subCategory=Desktop" \
     -F "serial=[unique_serial]" \
     -F "status=Available" \
     -F "dateAcquired=2023-11-05" \
     -F "image=@images/image_1.png"
```

---

#### Delete Item (Admin)

Retires an item from the inventory (sets status to `Retired`).

- **Endpoint:** `DELETE /api/items/[ITEM_ID]`
- **Inputs:** `ITEM_ID` (URL Parameter)
- **Outputs:** Success confirmation and the retired item object.
- **Auth:** API Key or Admin JWT
- **Role Requirement:** Admin-only

```bash
curl -X DELETE http://localhost:3000/api/items/[ITEM_ID] \
     -H "X-API-Key: [your_api_key]"
# or
curl -X DELETE http://localhost:3000/api/items/[ITEM_ID] \
     -H "Authorization: Bearer [your_token]"
```

### Transaction

Both endpoints require a logged-in user JWT token. API keys are **not accepted**.

---

#### Checkout Item

Borrows an item for a specified duration.

- **Endpoint:** `POST /api/transactions/checkout`
- **Inputs:** `itemId`, `duration` (hours - optional if don't have exact duration), `document` (PDF or Word file) — `multipart/form-data`
- **Outputs:** Success confirmation and transaction record.
- **Auth:** JWT only

```bash
curl -X POST http://localhost:3000/api/transactions/checkout \
     -H "Authorization: Bearer [your_jwt_token]" \
     -F "itemId=[ITEM_ID]" \
     -F "duration=7" \
     -F "document=@/path/to/reference.pdf"
```

---

#### Checkin Item

Returns a previously checked-out item.

- **Endpoint:** `POST /api/transactions/checkin`
- **Inputs:** `itemId`, `document` (PDF or Word file) — `multipart/form-data`
- **Outputs:** Success confirmation and transaction record.
- **Auth:** JWT only

```bash
curl -X POST http://localhost:3000/api/transactions/checkin \
     -H "Authorization: Bearer [your_jwt_token]" \
     -F "itemId=[ITEM_ID]" \
     -F "document=@/path/to/reference.pdf"
```

> **Document field requirements:** `.pdf`, `.doc`, `.docx` only — max 20MB

## Security Features

- **Password Hashing** - bcryptjs for secure password storage
- **JWT Tokens** - Stateless authentication with signed tokens
- **CORS Protection** - Whitelist-based origin validation
- **Rate Limiting** - Prevents brute force on login endpoints
- **Role-Based Access** - Fine-grained authorization per endpoint
- **Secure Headers** - Disables `X-Powered-By` header
- **Cookie Security** - HTTP-only cookies for sessions

### CORS Whitelist

Allowed origins are set in `app.js`:

- `BASE_URL` from `.env` (set this to the deployed URL in production)
- `http://localhost:<PORT>` (only for development)

## Dependencies

### Core

- **express** - Web framework
- **mongoose** - MongoDB ODM
- **@supabase/supabase-js** - Supabase client
- **express-handlebars** - Template engine
- **jsonwebtoken** - JWT authentication
- **bcryptjs** - Password hashing

### Middleware & Utils
- **cors** - Cross-origin resource sharing
- **cookie-parser** - Cookie parsing
- **morgan** - HTTP request logging
- **express-rate-limit** - Rate limiting
- **dotenv** - Environment variables
- **multiparty** - File upload parsing
- **sharp** - Image optimization by converting to webp


### Development

- **nodemon** - Auto-reload development server

## Scripts

```bash
npm start          # Run production server
npm run dev        # Run development server with hot-reload
npm run build      # Build Tailwind CSS
npm run seed       # Reset a local MongoDB with demo data
```

## Known Issues & TODOs

- [ ] Report page integration incomplete (needs frontend work)
- [ ] Admin routes file commented out (functionality in public.routes.js)
- [ ] Navigation system pending finalization
- [ ] CloudFlare hosting configuration needed

## Environment Notes

- **Node.js v22** - Requires DNS workaround for MongoDB connections
- **Development** - Uses `nodemon` for auto-reload on file changes
- **Database Switching** - Change `DB_PROVIDER` environment variable to switch providers

## Database Providers

All database providers implement the same interface (see `databaseProvider.js`):

### MongoDB Provider

- File: `data/MongoDBProvider.js`
- Uses Mongoose for schema management
- Supports local and Atlas deployments

### Memory Provider

- File: `data/MemoryProvider.js`
- Plain JavaScript `Map`s, no external services
- Added after the course for the hosted demo

### Supabase Provider

- File: `data/SupabaseProvider.js`
- Uses PostgreSQL backend
- Includes auth integration
- **Note:** Supabase is deprecated and is no longer updated (the design is left here in case anyone wants to build upon it)

## License

ISC License

## Repository

- **This repository (demo)**: https://github.com/DuckFromAPond/Inventory-sys-project
- **Original group repository**: https://github.com/TANGHuyming/backend-final-project-group-6

## Support

For issues or questions:

1. Check the [Known Issues](#-known-issues--todos) section
2. Review the code comments in `app.js` and routes
3. Open an issue on GitHub

---

**Last Updated**: 2026-12-14  
**Node Version**: v18+  
**Status**: Archived course project, maintained as a demo
