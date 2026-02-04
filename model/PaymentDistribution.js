const mongoose = require("mongoose");
const PaymentDistributionSchema = new mongoose.Schema({
    houseId: mongoose.Schema.Types.ObjectId,
    tenantId: mongoose.Schema.Types.ObjectId,

  totalAmount: Number,
  adminAmount: Number,
  ownerAmount: Number,
  brokerAmount: Number,

  transactionId: String,
  createdAt: { type: Date, default: Date.now }
});
const PaymentDistribution = mongoose.model("PaymentDistribution", PaymentDistributionSchema);
module.exports = PaymentDistribution


