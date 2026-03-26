const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const db = new Database("retailsync.db");

const initSql = fs.readFileSync(path.join(__dirname, "init.sql"), "utf-8");
db.exec(initSql);

module.exports = db;