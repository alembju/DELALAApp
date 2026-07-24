const mongoose = require("mongoose");

// const RequestSchema = new mongoose.Schema({

//     houseId: {
//       type: mongoose.Schema.Types.ObjectId,
//       required: true,
//       ref: "House_OwnerInfo",
//     },

//     userId: {
//       type: mongoose.Schema.Types.ObjectId,
//       required: true,
//       ref: "users",
//     },

//     ownerId: {
//       type: mongoose.Schema.Types.ObjectId,
//       required: true,
//       ref: "users",
//     },

//     message: {
//       type: String,
//       required: true,
//     },

//      createdAt: {
//     type: Date,
//     default: Date.now,
//   }


  
 
// },
// {
//     timestamps: true,
  

//   }
// );

// module.exports = mongoose.model("Request", RequestSchema);

const RequestSchema = new mongoose.Schema(
  {
    houseId: String,
    userId: String,
    ownerId: String,
    message: String,
    UserNmae: String,
    UserbirthDate: Date,
    Userage: String,
    usergender: String,
    usermaritalStatus: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Request", RequestSchema);

// const HouseRequest = mongoose.model("HouseRequest", RequestSchema);