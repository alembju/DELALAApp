const mongoose = require("mongoose");

const UserDetailsScehma = new mongoose.Schema(
  {
    fname: String,
    lname: String,
    email: { type: String, unique: true },
    password: String,
    userType: String,
    birthDate: String,
    gender: String,
    occupation: String,
    street: String,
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