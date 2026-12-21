# SpendWise – Expense Tracker Backend

SpendWise is a backend development project designed to support a personal expense tracking and expense-sharing application. It provides APIs to manage expenses, store data in a MySQL database and handle shared expense calculations.

## Project Overview

The main objective of SpendWise is to simplify personal expense management and make splitting expenses between friends easier through backend API functionality.

## Technologies Used

- Node.js
- Express.js
- MySQL
- JavaScript
- REST API
- Postman

## Features

- Add new expenses.
- Retrieve stored expenses.
- Update existing expense details.
- Delete expenses.
- Organise expenses by category.
- Manage shared expenses and groups.
- Calculate expense splits and balances.
- Validate incoming user data.

## Project Structure

- `server.js` – Express server and API routes.
- `db.js` – MySQL database connection.
- `schema.sql` – Database and table creation.
- `package.json` – Project dependencies and scripts.
- `.env.example` – Environment configuration template.
- `.gitignore` – Excludes sensitive files and dependencies.

## Installation and Setup

1. Clone this repository.
2. Install dependencies:

   `npm install`

3. Create the database using `schema.sql` in MySQL Workbench.
4. Create a `.env` file using `.env.example` as a reference.
5. Configure your MySQL database credentials.
6. Start the development server:

   `npm run dev`

## Local Server

`http://localhost:5000`

## API Testing

The backend APIs can be tested using Postman.

## Learning Outcomes

This project provides practical experience in backend development, REST API creation, database connectivity, server-side programming and data validation.

## Developer

Developed as part of a Full Stack Development internship project at DecodeLabs.
