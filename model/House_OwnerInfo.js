const mongoose = require('mongoose')

const OwnerInfoSchema= new mongoose.Schema({
    OwnerHPDate: Date,
    OwnerId: {
        type: String,
        required: true,
        },
    OwnerName: String,
    OwnerFName: String,
    OwnerGName: String,
    OwnerGender: String,
    OwnerBDate: Date,
    OwnerPhone: String,
    OwnerOccupation: String,
    TOwnerOccupation: String,
    OwnerMarital: String,
    OwnerRegion: String,
    OwnerSubCity: String,
    OwnerWoreda: String,
    OwnerKebela: String,
    OwnerHNumber: String,
    OwnerINumbe: String,
    OwnerHType: String,
    // uri: String,
    // name: String,
    // files: [{ text: String }],
    
},
{ collection: "House_OwnerInfo" }
)
mongoose.model("House_OwnerInfo" , OwnerInfoSchema)
//module.exports = MeaselesMondel

