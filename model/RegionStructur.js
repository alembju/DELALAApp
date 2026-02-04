const mongoose = require('mongoose')

const RegionStructurSchema= new mongoose.Schema({
    HRegion: String,
    HSubCity: String,
    HWoreda: String,
},
{ collection: "RegionStructur" }
)
mongoose.model("RegionStructur" , RegionStructurSchema)
//module.exports = MeaselesMondel

