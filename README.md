# SpendWise Backend API

A beginner-friendly REST API for personal expense tracking and equal bill splitting, built with Node.js, Express and MySQL.

## Features
- Create, view, update and delete personal expenses.
- Create groups with members.
- Add shared expenses and split them equally between group members.
- View group members and shared expenses.
- Calculate each member's net balance (paid minus share).
- Basic input validation and JSON responses.

## Requirements
- Node.js and npm
- MySQL Server 8.0+
- MySQL Workbench (recommended)
- Postman (for API testing)

## Setup

1. Open this folder in VS Code.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Open `schema.sql` in MySQL Workbench and execute the complete script. It creates the `spendwise_db` database and required tables.
4. Copy `.env.example` to a new file named `.env`.
5. Add your local MySQL credentials to `.env`. Do not commit `.env` to GitHub.
6. Start the backend:
   ```bash
   npm run dev
   ```
7. Visit `http://localhost:5000/api/health`. A successful response confirms the API and database connection.

## API endpoints

Base URL: `http://localhost:5000`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | API welcome message |
| GET | `/api/health` | Check API and database |
| GET | `/api/expenses` | List personal expenses |
| GET | `/api/expenses/:id` | Get one expense |
| POST | `/api/expenses` | Add an expense |
| PUT | `/api/expenses/:id` | Update an expense |
| DELETE | `/api/expenses/:id` | Delete an expense |
| POST | `/api/groups` | Create a group and members |
| GET | `/api/groups` | List groups and members |
| GET | `/api/groups/:id` | Get one group, members and shared expenses |
| POST | `/api/groups/:id/expenses` | Add and equally split a shared expense |
| GET | `/api/groups/:id/balances` | Get member balances |

## Example requests

### Add a personal expense
`POST /api/expenses` with Body → raw → JSON:
```json
{
  "title": "Lunch",
  "amount": 250,
  "category": "Food",
  "date": "2026-12-21"
}
```

### Create a group
`POST /api/groups`:
```json
{
  "name": "Weekend Trip",
  "members": ["Harish", "Arun", "Kavi"]
}
```

Use the returned group ID and member IDs in the shared-expense request. Member IDs can be obtained from `GET /api/groups`.

### Add a shared expense
`POST /api/groups/1/expenses`:
```json
{
  "title": "Dinner",
  "amount": 900,
  "paidByMemberId": 1,
  "date": "2026-12-21"
}
```

The backend divides the amount equally among all members in that group. Any rounding remainder is assigned to the final member so the shares add up to the total.

### View balances
`GET /api/groups/1/balances`

A positive balance means the member paid more than their share and should receive money. A negative balance means they owe money.

## Important notes
- This project is a learning/demo backend. It does not yet include user authentication, authorization, payment processing or production deployment.
- The shared-expense feature splits costs equally among all group members.
- Keep `.env` private. Commit `.env.example`, never `.env`.
