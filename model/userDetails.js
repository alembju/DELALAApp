const mongoose = require("mongoose");

const UserDetailsScehma = new mongoose.Schema(
  {
    OwnerId: String,
    BrockerId: String,
    fname: String,
    lname: String,
    email: { type: String, unique: true },
    password: String,
    userType: String,
    birthDate: String,
    gender: String,
    occupation: String,
    maritalStatus: String,
    currentLocation: String,
    otp: String,
  otpExpires: Date,
  },
  {
    collection: "UserInfo",
  }
);

mongoose.model("UserInfo", UserDetailsScehma);