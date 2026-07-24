const mongoose = require('mongoose')

const TenantInfoSchema= new mongoose.Schema({
    TenantHPDate: String,
    TenantName: String,
    TenantFName: String,
    TenantGName: String,
    TenantGender: String,
    TenantBDate: String,
    TenantPhone: String,
    TenantOccupation: String,
    TTenantOccupation: String,
    TenantMarital: String,
    TenantRegion: String,
    TenantSubCity: String,
    TenantWoreda: String,
    TenantKebela: String,
    TenantHNumber: String,
    TenantINumber: String,
    TenantHType: String,
     files: [String],
},
{ collection: "Tenant_Information" }
)
mongoose.model("Tenant_Information" , TenantInfoSchema)
//module.exports = MeaselesMondel

