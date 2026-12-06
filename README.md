# BillBuddy — Full-Stack Shared Expense & Debt Settlement App

BillBuddy is a full-stack Splitwise-inspired expense-splitting web application built with **Java 21 + Spring Boot** and **React + TypeScript + Vite**. It allows groups of friends, flatmates, and travelers to track shared expenses in Indian Rupees (`₹`), split bills using flexible strategies, view simplified net balances, and record one-click settlements.

---

## Key Features

* **Stateless JWT Authentication:** Secure user registration and login powered by Spring Security, BCrypt password hashing, and HMAC-SHA256 JWT tokens.
* **Group Management:** Create expense groups, add registered members by email, and view group-wide transaction histories.
* **Flexible Expense Splitting (Strategy Pattern):**
  * **Equal Split:** Automatically divides the expense evenly across selected participants with exact paise rounding handling.
  * **Exact Split:** Assigns custom rupee amounts per participant with strict sum validation.
  * **Percentage Split:** Distributes shares by percentage, ensuring totals equal `100%`.
* **Automated Net Balance & Debt Simplification:** Calculates net creditor/debtor positions per member and minimizes the number of transfers required to settle up.
* **One-Click Settlements:** Record payments between members to update balances in real time.
* **Dual Frontend Support:** Includes both the primary **BillBuddy** React/TypeScript/Tailwind UI (`frontend/`) and an earlier minimal React/JSX UI (`frontend-legacy/`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot, Spring Web, Spring Security (JWT), Spring Data JPA, Hibernate, Maven |
| **Database** | PostgreSQL (Cloud-hosted on Neon / Local via Docker) |
| **Frontend (Active)** | React, TypeScript, Vite, Tailwind CSS |
| **Frontend (Legacy)** | React, JavaScript (JSX), Vite |

---

## Repository Structure

```text
splitwise-clone/
├── backend/                  # Spring Boot REST API & business logic
│   ├── src/main/java/com/chukta/backend/
│   │   ├── controller/       # Auth, Group, Expense, and Balance/Settlement endpoints
│   │   ├── dto/              # Request/Response payloads & validation
│   │   ├── model/            # JPA entities (User, Group, Expense, ExpenseSplit, Settlement)
│   │   ├── repository/       # Spring Data JPA repositories
│   │   ├── security/         # JWT filter, token provider & Spring Security config
│   │   └── service/          # Core business logic & split strategies
│   └── src/main/resources/
│       └── application.properties
├── frontend/                 # Primary BillBuddy React + TypeScript + Tailwind UI
├── frontend-legacy/          # Earlier React + JSX UI version
├── docker-compose.yml        # Local PostgreSQL container setup
└── .gitignore
```

---

## REST API Overview

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/health` | Service health check | No |
| `POST` | `/api/auth/register` | Register a new user account | No |
| `POST` | `/api/auth/login` | Authenticate user and receive JWT | No |
| `GET` | `/api/groups` | List all groups for the authenticated user | Yes |
| `POST` | `/api/groups` | Create a new expense group | Yes |
| `POST` | `/api/groups/{groupId}/members` | Add a member to a group by email | Yes |
| `GET` | `/api/groups/{groupId}/expenses` | Fetch all expenses in a group | Yes |
| `POST` | `/api/groups/{groupId}/expenses` | Add a new expense (`EQUAL`, `EXACT`, `PERCENT`) | Yes |
| `GET` | `/api/groups/{groupId}/balances` | View net member balances and simplified debts | Yes |
| `POST` | `/api/groups/{groupId}/settlements` | Record a settlement payment between two members | Yes |

---

## Local Setup & Running the Project

### Prerequisites
* **Java 21** and **Maven** (or IntelliJ IDEA)
* **Node.js (v18+)** and **npm**
* **PostgreSQL** (either a free cloud instance on [Neon](https://neon.tech) or local Docker via `docker-compose.yml`)

### 1. Start the Backend (`http://localhost:8080`)
Configure the following environment variables in your IDE (or terminal) before running `BackendApplication`:

```bash
DATABASE_URL=jdbc:postgresql://<your-host>:5432/<your-db>?sslmode=require
DATABASE_USER=<your-db-username>
DATABASE_PASSWORD=<your-db-password>
JWT_SECRET=<your-long-random-secret-key>
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
```

Run via Maven from `backend/`:

```bash
cd backend
./mvnw spring-boot:run
```

*(Optional local database: run `docker-compose up -d` in the root folder to start a local PostgreSQL database matching the fallback credentials in `application.properties`.)*

### 2. Start the Primary Frontend (`http://localhost:3000`)

```bash
cd frontend
cp .env.example .env
npm install --legacy-peer-deps
npm run dev
```

Open **`http://localhost:3000`** in your browser.

### 3. (Optional) Run the Legacy Frontend

```bash
cd frontend-legacy
npm install
npm run dev
```