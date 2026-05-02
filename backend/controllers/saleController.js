const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const Sale = require("../models/saleModel");
const Product = require("../models/productModel");
const InventoryTransaction = require("../models/inventoryTransactionModel");

const createSale = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { productId, quantity, customerName, customerContact, remark } =
      req.body;

    if (!productId || !quantity || quantity <= 0) {
      res.status(400);
      throw new Error("Please provide valid product ID and quantity");
    }

    const product = await Product.findById(productId).session(session);

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    if (product.user.toString() !== req.user.id) {
      res.status(401);
      throw new Error("User not authorized");
    }

    const currentQuantity = product.quantity;
    if (currentQuantity < quantity) {
      res.status(400);
      throw new Error(
        `Insufficient inventory. Current stock: ${currentQuantity}, requested: ${quantity}`
      );
    }

    const unitPrice = product.price;
    const newQuantity = currentQuantity - quantity;

    const sale = new Sale({
      user: req.user.id,
      product: productId,
      productName: product.name,
      quantity: quantity,
      unitPrice: unitPrice,
      totalPrice: quantity * unitPrice,
      customerName: customerName || "",
      customerContact: customerContact || "",
      remark: remark || "",
    });

    await sale.save({ session });

    const updatedProduct = await Product.findByIdAndUpdate(
      productId,
      { quantity: newQuantity },
      { new: true, runValidators: true, session }
    );

    if (!updatedProduct) {
      throw new Error("Failed to update product inventory");
    }

    const inventoryTransaction = new InventoryTransaction({
      user: req.user.id,
      product: productId,
      productName: product.name,
      transactionType: "sale",
      quantityChange: -quantity,
      previousQuantity: currentQuantity,
      newQuantity: newQuantity,
      referenceType: "Sale",
      referenceId: sale._id,
      remark: remark || `Sold ${quantity} units`,
    });

    await inventoryTransaction.save({ session });

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      sale,
      previousQuantity: currentQuantity,
      newQuantity: newQuantity,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

const getSales = asyncHandler(async (req, res) => {
  const sales = await Sale.find({ user: req.user.id })
    .populate("product", "name sku")
    .sort("-createdAt");
  res.status(200).json(sales);
});

const getSaleById = asyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.params.id).populate(
    "product",
    "name sku"
  );

  if (!sale) {
    res.status(404);
    throw new Error("Sale not found");
  }

  if (sale.user.toString() !== req.user.id) {
    res.status(401);
    throw new Error("User not authorized");
  }

  res.status(200).json(sale);
});

const getInventoryTransactions = asyncHandler(async (req, res) => {
  const { productId, transactionType } = req.query;
  let query = { user: req.user.id };

  if (productId) {
    query.product = productId;
  }

  if (transactionType) {
    query.transactionType = transactionType;
  }

  const transactions = await InventoryTransaction.find(query)
    .populate("product", "name sku")
    .sort("-createdAt");

  res.status(200).json(transactions);
});

module.exports = {
  createSale,
  getSales,
  getSaleById,
  getInventoryTransactions,
};
