const mongoose = require('mongoose')

const ProductSchema= new mongoose.Schema({
    Title: String,
    pdf: String,
    price: Number,
    rating: Number,
},
{ collection: "Products" }
)
mongoose.model("Products" , ProductSchema)
//module.exports = MeaselesMondel

