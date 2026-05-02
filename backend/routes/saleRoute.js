const express = require("express");
const router = express.Router();
const protect = require("../middleWare/authMiddleware");
const {
  createSale,
  getSales,
  getSaleById,
  getInventoryTransactions,
} = require("../controllers/saleController");

router.post("/", protect, createSale);
router.get("/", protect, getSales);
router.get("/transactions", protect, getInventoryTransactions);
router.get("/:id", protect, getSaleById);

module.exports = router;
