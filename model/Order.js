const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  outTradeNo: { type: String, unique: true, required: true },
  amount: { type: Number, required: true },
  customerName: String,
  status: { type: String, enum: ['created', 'pending', 'paid', 'failed' ], default: 'created' },
  telebirrTransactionId: String,
  createdAt: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', orderSchema);
module.exports = Order 
