const mongoose = require('mongoose')

const HouseTypeSchema= new mongoose.Schema({
    HouseType: String,
},
{ collection: "HouseType" }
)
mongoose.model("HouseType" , HouseTypeSchema)
//module.exports = MeaselesMondel

