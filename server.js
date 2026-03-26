const express = require("express");
const db = require("./db");

const app = express();
const PORT = 3000;

app.use(express.json());

// Simple request logger
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// Helper for structured errors
function sendError(res, statusCode, errorCode, errorType, message, extra = {}) {
  return res.status(statusCode).json({
    errorCode,
    errorType,
    message,
    ...extra
  });
}

app.get("/", (req, res) => {
  res.json({ message: "Retail Integration Simulator is running" });
});

app.post("/inventory/sync", (req, res) => {
  const requestId = "REQ-" + Date.now();
  const { source, timestamp, items } = req.body;

  if (!source || !timestamp || !Array.isArray(items)) {
    return sendError(
      res,
      400,
      "VAL_001",
      "VALIDATION_ERROR",
      "source, timestamp, and items are required"
    );
  }

  const synced = [];
  const mismatches = [];

  const upsertInventory = db.prepare(`
    INSERT INTO inventory (sku, warehouse_id, erp_quantity, wms_quantity, last_synced_at)
    VALUES (?, ?, ?, 0, ?)
    ON CONFLICT(sku, warehouse_id) DO UPDATE SET
      erp_quantity = excluded.erp_quantity,
      last_synced_at = excluded.last_synced_at
  `);

  const getInventory = db.prepare(`
    SELECT sku, warehouse_id, erp_quantity, wms_quantity
    FROM inventory
    WHERE sku = ? AND warehouse_id = ?
  `);

  const insertLog = db.prepare(`
    INSERT INTO sync_logs (request_id, api_name, status, event_type, sku, message, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const item of items) {
    if (!item.sku || !item.warehouseId || item.quantity === undefined) {
      return sendError(
        res,
        400,
        "VAL_002",
        "VALIDATION_ERROR",
        "Each item must have sku, warehouseId, and quantity"
      );
    }

    upsertInventory.run(item.sku, item.warehouseId, item.quantity, timestamp);

    const row = getInventory.get(item.sku, item.warehouseId);

    synced.push({
      sku: row.sku,
      warehouseId: row.warehouse_id,
      erpQty: row.erp_quantity
    });

    if (row.erp_quantity !== row.wms_quantity) {
      mismatches.push({
        sku: row.sku,
        warehouseId: row.warehouse_id,
        erpQty: row.erp_quantity,
        wmsQty: row.wms_quantity,
        delta: row.erp_quantity - row.wms_quantity,
        flag: "MISMATCH_DETECTED"
      });

      insertLog.run(
        requestId,
        "INVENTORY_SYNC",
        "FAILURE",
        "MISMATCH",
        row.sku,
        `ERP qty ${row.erp_quantity} does not match WMS qty ${row.wms_quantity}`,
        new Date().toISOString()
      );
    } else {
      insertLog.run(
        requestId,
        "INVENTORY_SYNC",
        "SUCCESS",
        "SYNCED",
        row.sku,
        `Inventory synced successfully for ${row.sku}`,
        new Date().toISOString()
      );
    }
  }

  return res.status(200).json({
    status: "success",
    synced: synced.length,
    items: synced,
    mismatches
  });
});

app.post("/orders", (req, res) => {
  const requestId = "REQ-" + Date.now();
  const { orderId, sku, quantity, warehouseId } = req.body;

  if (!orderId || !sku || quantity === undefined || !warehouseId) {
    return sendError(
      res,
      400,
      "VAL_003",
      "VALIDATION_ERROR",
      "orderId, sku, quantity, and warehouseId are required"
    );
  }

  const getInventory = db.prepare(`
    SELECT sku, warehouse_id, erp_quantity, wms_quantity
    FROM inventory
    WHERE sku = ? AND warehouse_id = ?
  `);

  const insertOrder = db.prepare(`
    INSERT INTO orders (order_id, sku, quantity, warehouse_id, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertLog = db.prepare(`
    INSERT INTO sync_logs (request_id, api_name, status, event_type, sku, message, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const inventory = getInventory.get(sku, warehouseId);

  if (!inventory) {
    insertLog.run(
      requestId,
      "CREATE_ORDER",
      "FAILURE",
      "SKU_NOT_FOUND",
      sku,
      `No inventory record found for sku ${sku} in warehouse ${warehouseId}`,
      new Date().toISOString()
    );

    return sendError(
      res,
      404,
      "INV_001",
      "DATA_ERROR",
      `No inventory record found for sku ${sku} in warehouse ${warehouseId}`
    );
  }

  if (inventory.erp_quantity < quantity) {
    insertLog.run(
      requestId,
      "CREATE_ORDER",
      "FAILURE",
      "INSUFFICIENT_STOCK",
      sku,
      `Order ${orderId} failed due to insufficient stock`,
      new Date().toISOString()
    );

    return sendError(
      res,
      409,
      "ORD_001",
      "BUSINESS_ERROR",
      "Insufficient stock",
      {
        orderId,
        sku,
        requested: quantity,
        available: inventory.erp_quantity
      }
    );
  }

  try {
    insertOrder.run(
      orderId,
      sku,
      quantity,
      warehouseId,
      "CREATED",
      new Date().toISOString()
    );

    insertLog.run(
      requestId,
      "CREATE_ORDER",
      "SUCCESS",
      "ORDER_CREATED",
      sku,
      `Order ${orderId} created successfully`,
      new Date().toISOString()
    );

    return res.status(201).json({
      status: "success",
      orderId,
      sku,
      quantity,
      warehouseId,
      message: "Order created successfully"
    });
  } catch (error) {
    if (error.message.includes("UNIQUE")) {
      insertLog.run(
        requestId,
        "CREATE_ORDER",
        "FAILURE",
        "DUPLICATE_ORDER",
        sku,
        `Order ${orderId} already exists`,
        new Date().toISOString()
      );

      return sendError(
        res,
        409,
        "ORD_002",
        "BUSINESS_ERROR",
        `Order ${orderId} already exists`
      );
    }

    insertLog.run(
      requestId,
      "CREATE_ORDER",
      "FAILURE",
      "INTERNAL_SERVER_ERROR",
      sku,
      error.message,
      new Date().toISOString()
    );

    return sendError(
      res,
      500,
      "SYS_001",
      "SYSTEM_ERROR",
      error.message
    );
  }
});

app.get("/inventory/health", (req, res) => {
  const { warehouseId } = req.query;

  if (!warehouseId) {
    return sendError(
      res,
      400,
      "VAL_004",
      "VALIDATION_ERROR",
      "warehouseId query param is required"
    );
  }

  const getInventory = db.prepare(`
    SELECT sku, warehouse_id, erp_quantity, wms_quantity
    FROM inventory
    WHERE warehouse_id = ?
  `);

  const rows = getInventory.all(warehouseId);

  const items = rows.map((row) => {
    const delta = row.erp_quantity - row.wms_quantity;

    return {
      sku: row.sku,
      warehouseId: row.warehouse_id,
      erpStock: row.erp_quantity,
      wmsStock: row.wms_quantity,
      delta,
      status: delta === 0 ? "SYNCED" : "MISMATCH"
    };
  });

  const mismatches = items.filter((item) => item.status === "MISMATCH");

  return res.status(200).json({
    warehouseId,
    totalSkus: items.length,
    mismatches: mismatches.length,
    items
  });
});

app.get("/reconciliation/report", (req, res) => {
  const rows = db.prepare(`
    SELECT sku, warehouse_id, erp_quantity, wms_quantity
    FROM inventory
  `).all();

  let matched = 0;
  let mismatched = 0;
  const highRiskSkus = [];

  rows.forEach((item) => {
    if (item.erp_quantity === item.wms_quantity) {
      matched++;
    } else {
      mismatched++;

      if (Math.abs(item.erp_quantity - item.wms_quantity) > 10) {
        highRiskSkus.push({
          sku: item.sku,
          delta: item.erp_quantity - item.wms_quantity
        });
      }
    }
  });

  return res.status(200).json({
    totalSkus: rows.length,
    matched,
    mismatched,
    highRiskSkus
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});