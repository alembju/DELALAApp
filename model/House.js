const mongoose = require("mongoose");
const HouseSchema = new mongoose.Schema({
  HPrice: Number,
  postedByType: {
    type: String,
    enum: ["owner", "broker"],
    required: true,
  },
  ownerId: mongoose.Schema.Types.ObjectId,
  brokerId: mongoose.Schema.Types.ObjectId,
});
// const House = mongoose.model("House", HouseSchema);
const House = mongoose.model("House", HouseSchema);
module.exports = House