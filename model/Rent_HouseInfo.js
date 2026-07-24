const mongoose = require('mongoose')

const Rent_HouseInfoSchema= new mongoose.Schema({
 
  HCustomerN: String,
  BrockerId: String, 
  ownerId: String,
  HLocation: String,
  HDistance: String,
  HPDate: String,
  HRegion: String,
  HSubCity: String,
  HWoreda: String,
  HKebela: String,
  HNumber: String,
  HKara: String,
  HPrice: Number,              // final price
  commissionRate: Number,      // 0.07 or 0.12
  commissionAmount: Number,     // exact commission
  HType: String,
  latitude: String,
  longitude: String,
  files: [String],
     // 🔥 ADD THESE
  status: {
    type: String,
    enum: ["available", "rented"],
    default: "available",
  },

  rentedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },

},
{
  timestamps: true // This automatically adds 'createdAt' and 'updatedAt' fields
}
)
mongoose.model("Rent_HouseInfo" , Rent_HouseInfoSchema)
//module.exports = MeaselesMondel

// const mongoose = require("mongoose");

// const RentHouseSchema = new mongoose.Schema({
//   HCustomerN: String,
//   HLocation: String,
//   HDistance: String,
//   HPDate: Date,
//   HRegion: String,
//   HSubCity: String,
//   HWoreda: String,
//   HKebela: String,
//   HNumber: String,
//   HKara: String,
//   HPrice: String,
//   HType: String,
//   latitude: String,
//   longitude: String,
//   images: [
//     {
//       public_id: String,
//       imgUrl: String,
//     },
//   ],
// }
// ,
// {
//   timestamps: true // This automatically adds 'createdAt' and 'updatedAt' fields
// }
// );

// mongoose.model("Rent_HouseInfo", RentHouseSchema);
