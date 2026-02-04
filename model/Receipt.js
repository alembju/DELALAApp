const mongoose = require("mongoose");
const ReceiptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  houseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "House",
  },
  amount: Number,
  paymentMethod: String, // TeleBirr
  transactionId: String,
  receiptNumber: String,
  createdAt: {
    type: Date,
    default: Date.now,
 
}
},
  {
    collection: "Receipt",
  }
);
const Receipt = mongoose.model("Receipt", ReceiptSchema);
module.exports = Receipt