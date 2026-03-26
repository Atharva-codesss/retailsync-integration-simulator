#  RetailSync – Integration & API Debugging Simulator

RetailSync is a middleware integration simulator that replicates real-world data flow between **ERP**, **Warehouse Management System (WMS)**, and **E-commerce platforms**.  
It is designed to demonstrate how integration systems handle **inventory synchronization, order processing, failure scenarios, and debugging workflows**.

---

##  Problem Statement

In real-world retail systems, multiple platforms operate independently:
- ERP manages inventory (source of truth)
- E-commerce platforms generate orders
- WMS handles fulfillment

These systems often fall out of sync, causing:
- Inventory mismatches  
- Failed orders  
- Duplicate requests  
- Data inconsistencies  

RetailSync simulates these challenges and provides tools to **detect, debug, and resolve them efficiently**.

---

##  Features

-  Inventory Sync API (ERP → Middleware)
-  Order Processing with validation and idempotency
-  Failure handling (duplicate orders, insufficient stock)
-  Inventory Health Check endpoint
-  Reconciliation Report for mismatch analysis
-  Centralized logging with request tracing
-  Postman-based API testing (happy paths + failure scenarios)
-  SQL-based debugging for real-world issue simulation

---

##  System Architecture
```
ERP System  ──▶  Inventory Sync API  ──▶  Middleware (Node.js)
                                               │
E-commerce  ──▶  Order API  ──────────────────┤
                                               │
WMS (simulated)  ◀──  Reconciliation & Health Checks
                                               │
                                         SQLite Database
```

 Detailed architecture available in:  
👉 `/docs/architecture.md`

---

##  Tech Stack

| Layer        | Technology         |
|--------------|--------------------|
| Backend      | Node.js, Express   |
| Database     | SQLite             |
| API Testing  | Postman            |
| Language     | JavaScript         |

---

##  API Endpoints

### 1. Inventory Sync
```http
POST /inventory/sync
```

- Sync inventory from ERP
- Detect mismatches with WMS

---

### 2. Order Processing
```http
POST /orders
```

- Create orders from e-commerce
- Handles:
  - Duplicate orders (idempotency)
  - Insufficient stock

---

### 3. Inventory Health
```http
GET /inventory/health?warehouseId=WH-001
```

- View SKU-level inventory status
- Detect mismatches

---

### 4. Reconciliation Report
```http
GET /reconciliation/report
```

- Summary of:
  - Matched vs mismatched SKUs
  - High-risk inventory issues

---

##  Testing (Postman)

All APIs are tested using Postman with:
- Structured collections  
- Environment variables  
- Failure scenario simulation  

 Postman collection included:  
👉 `/postman/RetailSync-Collection.json`

---

##  Debugging Workflow

This project emphasizes **real-world debugging practices**:

1. Reproduce issue using Postman  
2. Validate request payload  
3. Check API response and status code  
4. Inspect logs (request tracing)  
5. Query database using SQL  
6. Identify root cause (data/system/integration issue)  

---

##  How to Run Locally
```bash
# Install dependencies
npm install

# Start server
npm run dev
```

Server runs at:
```
http://localhost:3000
```

---

##  Example Use Cases

- Detect inventory mismatch between ERP and WMS  
- Debug failed orders due to insufficient stock  
- Identify duplicate order requests  
- Analyze system health using reconciliation reports  

---

## 🎯 Key Learning Outcomes

- API design and validation  
- Integration debugging strategies  
- Idempotency handling  
- Logging and traceability  
- SQL-based issue investigation  
- Real-world system simulation  

---

## 👨‍💻 Author

**Atharva Kulkarni**