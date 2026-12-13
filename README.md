# FrontRow — Full-Stack Event Ticket Booking System

**FrontRow** is a full-stack Event Ticket Booking platform engineered with **Test-Driven Development (TDD)**, **SOLID architecture**, and atomic database transactions. Built with TypeScript, Node.js/Express, PostgreSQL (Prisma ORM), and a React + Tailwind CSS v4 dark-luxury interface, it supports role-based access control (RBAC), real-time multi-parameter event search, race-condition-safe ticket reservations, self-service booking cancellations, and an Admin Studio for live event and seat inventory management.

---

## Table of Contents

1. [Architecture & Design Highlights](#architecture--design-highlights)
2. [Tech Stack](#tech-stack)
3. [Environment Variables](#environment-variables)
4. [Local Setup & Running the Application](#local-setup--running-the-application)
5. [Demo Credentials](#demo-credentials)
6. [API Reference](#api-reference)
7. [Test Suite & Coverage Report](#test-suite--coverage-report)
8. [Application Screenshots](#application-screenshots)
9. [My AI Usage](#my-ai-usage)

---

## Architecture & Design Highlights

- **Strict Red-Green-Refactor TDD:** Every backend slice (Authentication, RBAC Middleware, Events CRUD, Multi-Parameter Search, Atomic Ticket Booking & Seat Top-Up, and Booking Cancellations) was built test-first with Jest and Supertest against a real PostgreSQL instance.
- **SOLID Layered Backend:**
  - **Controllers (`src/controllers/`):** Thin HTTP transport layer delegating validation and business logic to services.
  - **Services (`src/services/`):** Enforces domain rules (unique `eventCode`, positive integer ticket/seat counts, past-event guards, server-side total price calculation) and depends on repository interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`) rather than concrete database clients (Dependency Inversion).
  - **Repositories (`src/repositories/`):** Concrete Prisma implementations encapsulating queries and atomic `prisma.$transaction` blocks.
- **Zero-Oversell Concurrency Safety:** `POST /api/events/:id/book` executes inside a `prisma.$transaction` using conditional row-level seat decrements (`seatsAvailable: { gte: tickets }`), guaranteeing two simultaneous requests can never oversell remaining seats.
- **Server-Side Financial Integrity:** Ticket totals (`Number(event.ticketPrice) * tickets`) are computed strictly on the backend, ignoring any client-supplied price fields.
- **Atomic Seat Restoration on Cancellation:** `POST /api/bookings/:id/cancel` verifies booking ownership (`403` for non-owners), rejects already-cancelled bookings or started events (`400`), marks the booking `CANCELLED`, and restores seats to `seatsAvailable` within a single transaction.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Node.js, TypeScript, Express, Prisma ORM, JWT (`jsonwebtoken`), `bcryptjs` |
| **Database** | PostgreSQL (Neon Serverless / Local PostgreSQL) |
| **Testing** | Jest, `ts-jest`, Supertest (58 Unit & Integration Tests) |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), React Router, Axios, Lucide Icons |

---

## Environment Variables

### Backend (`backend/.env` and `backend/.env.test`)

Create `backend/.env` for development and `backend/.env.test` for isolated integration tests:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB_NAME?sslmode=require&connect_timeout=15&pool_timeout=15&socket_timeout=15"
JWT_SECRET="replace_with_a_strong_random_secret_key"
PORT=5000
```

### Frontend (`frontend/.env`)

Create `frontend/.env` (optional; defaults to `http://localhost:5000/api`):

```env
VITE_API_URL="http://localhost:5000/api"
```

---

## Local Setup & Running the Application

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd event-ticket-booking-system
```

### 2. Backend Setup

```bash
cd backend
npm install

# Generate Prisma Client and push schema to PostgreSQL
npx prisma generate
npx prisma db push

# Seed default Admin, Demo User, and sample upcoming events
npm run seed

# Start the Express API server (http://localhost:5000)
npm run dev
```

### 3. Frontend Setup

Open a second terminal at the project root:

```bash
cd frontend
npm install

# Start the Vite React dev server (http://localhost:5173)
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Demo Credentials

The database seed script (`npm run seed`) creates two ready-to-use accounts (also available via one-click quick-fill buttons on the Login screen):

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@eventhub.com` | `Admin@123` | Access Admin Studio, Create/Edit/Delete events, Add seats, Browse & Book events |
| **User** | `user@eventhub.com` | `User@123` | Browse & search upcoming events, Book tickets, View & cancel personal bookings |

---

## API Reference

### Authentication

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive signed JWT (`token`, `user`) |

### Events

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Authenticated | List all upcoming events (`dateTime > now`) ordered chronologically |
| `GET` | `/api/events/search` | Authenticated | Search/filter by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin Only | Create a new event with unique `eventCode` |
| `PUT` | `/api/events/:id` | Admin Only | Update event details (enforces unique `eventCode`) |
| `DELETE` | `/api/events/:id` | Admin Only | Delete an event |

### Bookings & Seat Allocation

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically book `{ "tickets": number }`, calculate `totalPrice`, and decrement seats |
| `POST` | `/api/events/:id/add-seats` | Admin Only | Atomically increment `seatsAvailable` by `{ "seats": number }` |
| `GET` | `/api/bookings/me` | Authenticated | Retrieve logged-in user's bookings with nested event details (newest first) |
| `POST` | `/api/bookings/:id/cancel` | Owner Only | Cancel a `CONFIRMED` booking prior to event start and restore seats |

---

## Test Suite & Coverage Report

Run the full unit and integration test suite from `backend/`:

```bash
cd backend
npm test -- --coverage  
```

- **Total Suites:** 7 Passing (4 Unit + 3 Integration across Auth, Middleware, Events CRUD, Search, Bookings/Add-Seats, Cancellations)
- **Total Tests:** 58 Passing (58/58 GREEN)

```text
backend> npm test -- --coverage

> backend@1.0.0 test
> dotenv -e .env.test --override -- jest --runInBand

 PASS  tests/integration/auth.integration.test.ts (29.984 s)
 PASS  tests/integration/booking.integration.test.ts (68.382 s)
 PASS  tests/integration/event.integration.test.ts (42.412 s)
 PASS  tests/unit/auth.service.test.ts
 PASS  tests/unit/event.service.test.ts
 PASS  tests/unit/auth.middleware.test.ts
 PASS  tests/unit/booking.service.test.ts

Test Suites: 7 passed, 7 total
Tests:       58 passed, 58 total
Snapshots:   0 total
Time:        147.015 s
Ran all test suites.
```

---

## Application Screenshots

1. **Member Login & Quick-Fill Access**
   ![Login Screen](docs/screenshots/Login.png)

2. **FrontRow Admin Studio (KPIs & Seat Inventory)**
   ![Admin Studio](docs/screenshots/Admin-Studio.png)

3. **Publish New Event Modal**
   ![Publish Event](docs/screenshots/CreateEvent.png)

4. **Events Discovery & Multi-Parameter Search**
   ![Events Dashboard](docs/screenshots/04-EventsDashboard.png)

5. **Atomic Ticket Reservation Modal**
   ![Booking Modal](docs/screenshots/BookTickets.png)

6. **My Bookings & Instant Cancellation**
   ![My Bookings](docs/screenshots/MyBookings.png)

---

## My AI Usage

### AI Tools Used
- **Google Gemini:** Used as an architectural pair-programmer and TDD collaborator across backend API design, unit/integration test drafting, database troubleshooting, and React + Tailwind CSS frontend implementation.

### How AI Was Used
1. **TDD Slice Planning & Test Generation (Red Phase):** Used Gemini to structure incremental Red-Green-Refactor slices and generate comprehensive Jest unit tests (mocking repository interfaces) and Supertest integration tests covering edge cases such as duplicate `eventCode` conflicts (`409`), past-event booking blocks (`400`), ownership checks (`403`), and concurrent booking race conditions.
2. **SOLID Architecture & Atomic Transactions (Green Phase):** Collaborated with Gemini to design repository interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`) and implement `prisma.$transaction` blocks with row-level seat checks (`seatsAvailable: { gte: tickets }`) and Neon PostgreSQL connection timeout tuning.
3. **Frontend Component Scaffolding & Styling:** Used Gemini to scaffold the `AuthContext`, Axios JWT interceptors, protected routes, and the Obsidian Black & Crimson Red Tailwind CSS v4 UI components (`EventsDashboard`, `BookingModal`, `MyBookingsPage`, `AdminDashboard`), followed by manual UI refinements and end-to-end verification.

### Reflection on AI Impact
Working in strict TDD cycles with an AI collaborator significantly accelerated boilerplate creation (Prisma repositories, Supertest fixtures, and TypeScript interfaces) while keeping architectural control firmly in my hands. Writing failing tests before asking for implementation code prevented AI-generated over-engineering and immediately caught subtle issues—such as Express route ordering (`/events/search` vs `/events/:id`), Neon serverless cold-start transaction timeouts (`P2028`), and Tailwind v4 Vite plugin configuration. Every commit involving AI assistance was reviewed, verified locally against the test suite, and explicitly attributed using `Co-authored-by` Git trailers.