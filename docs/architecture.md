# Architecture Overview

This project simulates a middleware integration system between three components:

1. ERP System (Inventory Source)
2. E-commerce Platform (Order Source)
3. Warehouse Management System (WMS)

## Flow

- ERP sends inventory updates via API
- E-commerce sends order requests
- Middleware validates, processes, and logs all operations
- Inventory mismatches are detected and flagged
- Reconciliation API summarizes system health

## Key Responsibilities

- API validation and error handling
- Idempotency for duplicate orders
- Logging and traceability using request IDs
- SQL-based debugging for mismatch detection

## Debugging Flow

1. API request received
2. Validate payload
3. Check logs for errors
4. Query database for inconsistencies
5. Identify root cause