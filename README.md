# Healthcare Data Platform

### Database Design · Backend Dashboard · Healthcare Operations Analytics

A healthcare data platform project that models clinical operations, billing workflows, insurance claims, and payment tracking in a unified relational system. The project combines database design, SQL implementation, dashboard development, and reporting artifacts to demonstrate how healthcare operational data can support both application workflows and business reporting.

---

## 📌 Overview

This project was designed to connect healthcare clinical and financial workflows in a single normalized data model.

It supports:

- patient and provider management
- encounter and clinical order tracking
- insurance policy and claim processing
- billing charge generation
- patient and claim payment recording
- reporting and dashboard-based operational analysis

The project also includes a lightweight Node.js dashboard and Tableau reporting assets for visualizing billing, insurance, and provider workload data.

---

## 🏗 Project Structure

### `sql/`
Core database implementation scripts:

- `create_tables.sql` — database schema creation
- `insert_script.sql` — seed/sample data
- `indexes_script.sql` — indexing strategy
- `encryption_script.sql` — encryption-related setup
- `psm_script.sql` — stored procedures and database programming logic

### `docs/`
Design and reporting artifacts:

- `conceptual_ERD.png` — conceptual entity relationship diagram
- `logical_ERD.png` — logical entity relationship diagram
- `visualization_report.pdf` — reporting and dashboard summary

### `dashboard/`
A lightweight backend + frontend dashboard for interacting with HealthDB:

- `server.js` — Express server and API routes
- `db.js` — SQL Server connection setup
- `package.json` — project dependencies
- `public/` — frontend dashboard UI

### `tableau/`
Visualization assets:

- `HealthDB_Dashboard.twbx`
- supporting CSV exports for dashboard views

---

## 🧠 Data Model Highlights

The database design covers the full lifecycle of healthcare operational and financial data through entities such as:

- `Patient`
- `Encounter`
- `Provider`
- `Clinical_Order`
- `Order_Item`
- `Billing_Charge`
- `Claim`
- `Payment`
- `Insurance_Policy`
- `Insurance_Company`

Key design characteristics include:

- normalized relational schema
- junction tables for many-to-many relationships
- subtype/supertype payment modeling
- integrity constraints and validation rules
- support for future extensibility across additional healthcare modules

---

## 💡 What This Project Demonstrates

- relational database design for a real-world healthcare domain
- integration of clinical and financial workflows into one schema
- SQL-based implementation with data seeding and procedural logic
- dashboard-backed interaction with healthcare records
- reporting and visualization for business and operational insights

---

## ✨ Key Features

- Normalized healthcare data model connecting clinical and financial workflows
- SQL-based schema creation, sample data loading, indexing, and procedural logic
- Patient CRUD dashboard built with Express and a lightweight frontend
- Billing summary and payment workflow support through SQL Server views and stored procedures
- Tableau-based reporting for insurance policy tracking, billing summaries, and provider workload analysis

---

## ⚙️ Technology Stack

- SQL Server
- SQL (DDL, DML, indexing, procedural SQL)
- Node.js
- Express
- JavaScript
- Tableau

---

## ▶️ How to Run

### 1. Set up the database

Run the SQL scripts in this general order:

1. `sql/create_tables.sql`
2. `sql/insert_script.sql`
3. `sql/indexes_script.sql`
4. `sql/encryption_script.sql`
5. `sql/psm_script.sql`

This will create and populate the `HealthDB` database and add supporting database objects.

### 2. Configure the dashboard

Inside `dashboard/`, create a local `.env` file based on `.env.example`.

Expected variables:

- `DB_USER`
- `DB_PASSWORD`
- `DB_SERVER`
- `DB_NAME`
- `DB_PORT`
- `PORT`

### 3. Install dependencies

```bash
cd dashboard
npm install
```

### 4. Start the dashboard

```bash
npm start
```

By default, the dashboard runs on:

```text
http://localhost:3000
```

### 5. Use the dashboard

The dashboard currently supports:

- patient CRUD operations
- billing summary views
- patient payment recording through stored procedures
- basic healthcare operations reporting flows

---

## 📊 Reporting and Visualization

The project includes dashboard and reporting assets to support analysis such as:

- patient billing summaries
- active insurance policy tracking
- provider workload analysis
- outstanding balance visibility
- claim and payment workflow reporting

---

## 🚀 Future Extensions

This system was designed with room for expansion into modules such as:

- pharmacy workflows
- lab result tracking
- radiology result management
- appointment scheduling
- broader API-based healthcare application services

---

## 🔎 Project Focus

This project is best understood as a **healthcare operations data platform** that provides a strong foundation for backend APIs, dashboards, and reporting workflows.

It is intended as a backend/data foundation project rather than a production deployment project, with emphasis on schema design, workflow logic, and reporting.
