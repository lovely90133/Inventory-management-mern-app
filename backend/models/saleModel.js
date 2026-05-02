const mongoose = require("mongoose");

const saleSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "Product",
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, "Please add sale quantity"],
      min: [1, "Sale quantity must be at least 1"],
    },
    unitPrice: {
      type: Number,
      required: [true, "Please add unit price"],
      min: [0, "Unit price cannot be negative"],
    },
    totalPrice: {
      type: Number,
      required: [true, "Please add total price"],
      min: [0, "Total price cannot be negative"],
    },
    customerName: {
      type: String,
      trim: true,
      default: "",
    },
    customerContact: {
      type: String,
      trim: true,
      default: "",
    },
    remark: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

saleSchema.pre("save", function (next) {
  this.totalPrice = this.quantity * this.unitPrice;
  next();
});

const Sale = mongoose.model("Sale", saleSchema);
module.exports = Sale;
