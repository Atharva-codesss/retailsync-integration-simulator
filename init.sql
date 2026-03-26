CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT NOT NULL,
    warehouse_id TEXT NOT NULL,
    erp_quantity INTEGER NOT NULL DEFAULT 0,
    wms_quantity INTEGER NOT NULL DEFAULT 0,
    last_synced_at TEXT,
    UNIQUE(sku, warehouse_id)
);

CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id TEXT NOT NULL UNIQUE,
    sku TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    warehouse_id TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id TEXT,
    api_name TEXT,
    status TEXT,
    event_type TEXT NOT NULL,
    sku TEXT,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL
);