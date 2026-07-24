const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const bodyParser = require('body-parser')
const multer  = require('multer')
const paypal = require('paypal-rest-sdk');
const nodemailer = require("nodemailer");
const dotenv = require("dotenv");
const bcrypt = require('bcrypt');
// require('dotenv').config()
dotenv.config();
const cloudinary = require('cloudinary').v2;
const port = process.env.PORT || 5000;
const jwt = require("jsonwebtoken");
const CryptoJS = require('crypto-js');
const crypto = require('crypto');
const Order = require('./model/Order')
const fs = require("fs");
const streamifier = require("streamifier");
const PDFDocument = require("pdfkit");
const PaymentDistribution = require("./model/PaymentDistribution");
const Receipt = require("./model/Receipt");
const House = require("./model/House");


const path= require('path')
const app = express();

app.use((req, res, next) => {
  req.setTimeout(600000); // 10 minutes
  res.setTimeout(600000);
  next();
});
app.use(cors())
const corsOptions = {
  origin: "*",
  credentials: true, //access-control-allow-credentials:true
  optionSuccessStatus: 200,
};
//app.use(logger);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(bodyParser.json())

app.use("/CustomerHouse_carta", express.static("CustomerHouse_carta"));
app.use("/HouseImage",express.static("HouseImage"));
app.use("/Images", express.static("Images"));
app.use("/Tenant_Id", express.static("Tenant_Id"));
app.use("/CustomerHouse_carta", express.static("CustomerHouse_carta"));
// app.use("/HouseImage", express.static("HouseImage"));
app.use("/receipts", express.static(path.join(__dirname, "receipts")));


const {

  TELEBIRR_APP_ID,
  TELEBIRR_APP_KEY,
  TELEBIRR_SHORT_CODE,
  TELEBIRR_PUBLIC_KEY,
  TELEBIRR_BASE_URL,
  WEBHOOK_SECRET
} = process.env;

/* ---------- Utility: RSA encrypt with public key ---------- */
function rsaEncryptWithPublicKey(publicKeyPem, plainText) {
  // publicKeyPem: string with PEM public key
  const buffer = Buffer.from(plainText, 'utf8');
  // TeleBirr may require different padding (PKCS1 or OAEP). Adjust accordingly.
  const encrypted = crypto.publicEncrypt(
    {
      key: publicKeyPem,
      padding: crypto.constants.RSA_PKCS1_PADDING
    },
    buffer
  );
  return encrypted.toString('base64');
}

const JWT_SECRET =
  "hvdvay6ert72839289()aiyg8t87qt72393293883uhefiuh78ttq3ifi78272jbkj?[]]pou89ywe";

// mongoose.connect('mongodb://127.0.0.1:27017/Delala')
console.log(process.env.MONGODB_URI);
// mongoose.connect(process.env.MONGO_URL , { useNewUrlParser: true, useUnifiedTopology: true })

// this is the online connection

mongoose.connect(process.env.MONGODB_URI) 
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err))

 //const multer = require("multer");
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});
///////////////////////////////////////////////////Paypal payment method//////////////
// paypal.configure({
//   "mode":'sandbox',
//   "client_id": "BAJRJC9A5ZKE4",
//   "client_secret": '',
// });


// app.get('/', (req, res) => {
//   res.send('Hello World!');
// })


// app.post('/payment', async (req, res) => {

//   try {

    
//       let create_payment_json = {
//           "intent": "sale",
//           "payer": {
//               "payment_method": "paypal"
//           },
//           "redirect_urls": {
//               "return_url": "http://localhost:5000/success",
//               "cancel_url": "http://localhost:5000/failed"
//           },
//           "transactions": [{
//               "item_list": {
//                   "items": [{
//                       "name": "item",
//                       "sku": "item",
//                       "price": "1.00",
//                       "currency": "USD",
//                       "quantity": 1
//                   }]
//               },
//               "amount": {
//                   "currency": "USD",
//                   "total": "1.00"
//               },
//               "description": "This is the payment description."
//           }]
//       };


//       await paypal.payment.create(create_payment_json, function (error, payment) {
//               if(error) {
//                   console.log(error);
//                   throw error;
//               } else {
//                   console.log(payment);

//                   let data = payment
//                   res.json(data);
//               }

//       })

      
//   } catch (error) {
//       console.log(error);
//   }
// })


// app.get('/success', async (req, res) => {
//   try {
//       console.log(req.query);

//       const payerId = req.query.PayerID;
//       const paymentId = req.query.paymentId;

//       const express_checkout_json = {
//           "payer_id": payerId,
//           "transactions": [{
//               "amount": {
//                   "currency": "USD",
//                   "total": "1.00"
//               },
//               "description": "This is the payment description."
//           }]
//       }

//       paypal.payment.execute(paymentId, express_checkout_json, function (error, payment){
//           if(error) {
//               console.log(error);
//               return res.redirect("http://localhost:5173/failed")
//           } else {

//               const response = JSON.stringify(payment);
//               const ParsedResponse = JSON.parse(response);

//               console.log(ParsedResponse);

//               return res.redirect("http://localhost:5173/success")
              
//           }
//       })




//   } catch (error) {
//       console.log(error);
//   }
// })


// app.get('/failed', async (req, res) => {

//   return res.redirect("http://localhost:5173/failed")
// })
// ///////////////////////////////////////////////////end of Paypal payment method//////////////


////////////////////Telebirr online payment system///////////////
/* ---------- Routes ---------- */

/**
 * POST /api/pay
 * Body: { amount, customerName }
 * Creates an order and calls TeleBirr to get payment URL (toPayUrl)
 */
app.post('/api/pay', async (req, res) => {
  try {
    const { amount, customerName } = req.body;
    if (!amount) return res.status(400).json({ error: 'amount required' });

    // create order
    const outTradeNo = `ORD-${Date.now()}`;
    const order = new Order({ outTradeNo, amount, customerName, status: 'created' });
    await order.save();

    // Build payload for TeleBirr - adjust keys to TeleBirr spec
    const payload = {
      appId: TELEBIRR_APP_ID,
      shortCode: TELEBIRR_SHORT_CODE,
      outTradeNo,
      totalAmount: amount.toString(),
      subject: `Payment for ${outTradeNo}`,
      timeoutExpress: "30m",
      notifyUrl: `${req.protocol}://${req.get('host')}/api/webhook`,
      returnUrl: `${req.protocol}://${req.get('host')}/payment-success`,
      nonce: Date.now().toString()
    };

    const jsonData = JSON.stringify(payload);

    // RSA encrypt
    const encryptData = rsaEncryptWithPublicKey(TELEBIRR_PUBLIC_KEY, jsonData);

    // HMAC sign using app key (check TeleBirr docs for exact sign method)
    const sign = CryptoJS.HmacSHA256(jsonData, TELEBIRR_APP_KEY).toString();

    // Send to TeleBirr create payment endpoint - adjust path to TeleBirr docs
    const telebirrUrl = `${TELEBIRR_BASE_URL}/pke/payment`;

    const teleRes = await axios.post(telebirrUrl, {
      appId: TELEBIRR_APP_ID,
      encryptData,
      sign
    }, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 20000
    });

    // Example response structure: { data: { toPayUrl: 'https://pay.telebirr/..' } }
    if (teleRes.data && teleRes.data.data && teleRes.data.data.toPayUrl) {
      order.status = 'pending';
      await order.save();
      return res.json({ success: true, data: teleRes.data.data, outTradeNo });
    } else {
      console.error('Invalid telebirr response:', teleRes.data);
      return res.status(500).json({ error: 'Invalid response from TeleBirr', raw: teleRes.data });
    }
  } catch (err) {
    console.error('Pay error', err?.response?.data || err.message || err);
    return res.status(500).json({ error: 'Server error' });
  }
});

/**
 * POST /api/webhook
 * TeleBirr calls this to notify you about payment events.
 * Verify signature (here example uses HMAC-SHA256 of body with TELEBIRR_APP_KEY).
 * Adjust verification to TeleBirr specification.
 */
app.post('/api/webhook', async (req, res) => {
  try {
    const body = req.body;

    // read signature from headers (adjust header key per TeleBirr docs)
    const signatureHeader = req.headers['x-telebirr-signature'] || req.headers['x-signature'] || '';

    // verification example: HMAC-SHA256(JSON, APP_KEY)
    const payloadString = JSON.stringify(body);
    const expectedSignature = crypto.createHmac('sha256', TELEBIRR_APP_KEY).update(payloadString).digest('hex');

    if (signatureHeader && signatureHeader !== expectedSignature) {
      console.warn('Invalid webhook signature', signatureHeader, expectedSignature);
      // respond 401 or 200 depending on TeleBirr retry behavior - here 401
      return res.status(401).send('invalid signature');
    }

    // Example body fields - adjust per TeleBirr real webhook
    const { outTradeNo, transactionId, tradeStatus } = body;

    const order = await Order.findOne({ outTradeNo });
    if (!order) {
      console.warn('Order not found for webhook: ', outTradeNo);
      return res.status(200).send('order not found');
    }

    if (tradeStatus === 'SUCCESS' || tradeStatus === 'PAID' || tradeStatus === 'COMPLETED') {
      order.status = 'paid';
      order.telebirrTransactionId = transactionId;
      await order.save();
    } else if (tradeStatus === 'FAILED') {
      order.status = 'failed';
      await order.save();
    } else {
      order.status = 'pending';
      await order.save();
    }

    // Acknowledge
    return res.status(200).send('success');
  } catch (err) {
    console.error('Webhook processing error:', err);
    return res.status(500).send('error');
  }
});

/* Simple route to check */
// app.get('/', (req, res) => res.send('TeleBirr single-file backend running'));

///////////////////////////telebirr online payment end///////
///////////////////////////multer attached file for email/////////////
const Emailstorage = multer.diskStorage({
  destination:function(req, file, cb){
      cb(null,('./image'));
  },
  Attachedfilename:function(req,file,cb){
      const name = Date.now()+'-'+file.originalname;
      cb(null,name);
  }
});

const attached = multer({storage: Emailstorage });
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_MAIL, // generated ethereal user
    pass: process.env.SMTP_PASSWORD, // generated ethereal password
  },
})
app.post("/Esend", attached.single("file"), async(req, res) =>{
  const { Title,email,messages} = req.body;
  //const fileName = req.file.filename;
  const file= req.file;
  console.log(Title,email, messages,file);

  const mailOptions = {
    from: process.env.SMTP_MAIL,
    to: email,
    subject: Title,
    text: messages,
    html: `<p>email:${email}</p><p>Subject:${Title}</p><p>messages: ${messages}</p>`,
    attachement: [
      {   // utf-8 string as an attachment
          fileAttachedfilenamename: file,
          content: 'hello world!'
      },]
    
  };
  await transporter.sendMail(mailOptions)
}); 


//////////////////////////contact us  email/////////////
const Emailstorages = multer.diskStorage({
  destination:function(req, file, cb){
      cb(null,('./EmailDoc'));
  },
  ContactUsfilename:function(req,file,cb){
      const name = Date.now()+'-'+file.originalname;
      cb(null,name);
  }
});

const attacheds = multer({ Emailstorage:Emailstorages });
const transporters = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_MAIL, // generated ethereal user
    pass: process.env.SMTP_PASSWORD, // generated ethereal password
  },
})
app.post("/ContactUs", attacheds.single("document"), async(req, res) =>{
  const { Title,email,messages,filePath= path.join(__dirname,'./EmailDoc')} = req.body;
  const file= req.file;
  console.log(Title,email, messages,file,filePath);

  const mailOptions = {
    from: process.env.SMTP_MAIL,
    to:  "alem845070@gmail.com",
    subject: Title,
    text: messages,
    html: `<p>email:${email}</p><p>Subject:${Title}</p><p>messages: ${messages}</p>`,
    attachement:  [
      {   
        ContactUsfilename: file,
          path: filePath
      }
  ]
  };
  await transporter.sendMail(mailOptions, function(error, info){
    if(error){
        console.log(error);
    }
    else{
        console.log('Mail sent successfully:- ', info.reponse);
    }
}); 
    
}); 

///////////////////////////////////////////////////Contact us email end/////////////////////


require("./model/Products");
const ProductsMondel = mongoose.model("Products" )

  app.get("/products_get", async (req, res) => {
    try {
      ProductsMondel.find({}).then((data) => {
        res.send({ status: "ok", data: data });
      });
    } catch (error) {
      res.json({ status: error });
    }
  });

  ///fetching from register collection---------------
app.get('/House_detail',(req, res) =>{
    
  ProductsMondel.find()
  .then(users => res.json(users))
  .catch(err => console.log(err))  
  })

 
// /////////////////////////////////cared///////////////
// const Cards = multer.diskStorage({
//   // destination: './public/uploads',
//   filename: function (req, file, cb) {
//     cb(
//       null,
//       file.fieldname + "-" + Date.now() + path.extname(file.originalname)
//     );
//   },
// });


// require("./model/Cards");
// const CardsMondel = mongoose.model("Cards");
// const Cardstorage = multer({ storage: Cards });

// app.post("/CreatCards", Cardstorage.single("file"), async (req, res) => {
//   //  console.log("This is my file ",req.file)
//   const file = req.file.path;
//   const { FrontTitle,FrontDate, Frontdescription,FrontDetail } = req.body;

//   const cloudinaryCards = await cloudinary.uploader.upload(file, {
//     folder: "Cards",
//     resource_type:'auto'
//   });
//   try{
//   const savetoDb = await CardsMondel.create({
//     FrontTitle,
//     FrontDate,
//     Frontdescription,
//     FrontDetail,
//     filename: file.originalname,
//     public_id: cloudinaryCards.public_id,
//     imgUrl: cloudinaryCards.secure_url,
//   });

//   res.send({ status: "ok" });
//   } catch (error) {
//     res.json({ status: error });
//   }
// });

  
//multer------------------------------------------------------------
//const multer = require("multer");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./Images");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now();
    cb(null, uniqueSuffix + file.originalname);
  },
});

require("./model/HouseType");

const HouseTypeMondel  = mongoose.model("HouseType" )
const upload = multer({ storage: storage });

app.post("/upload-HouseType", upload.single("file"), async (req, res) => {
  console.log(req.file);
  const HouseType = req.body.HouseType;
  try {
    await HouseTypeMondel.create({HouseType:HouseType});
    res.send({ status: "ok" });
  } catch (error) {
    res.json({ status: error });
  }
});
 ////////////// Insert House information in mongodb/////////////

 //multer------------------------------------------------------------
//const multer = require("multer");

const RegionStructur = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./Images");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now();
    cb(null, uniqueSuffix + file.originalname);
  },
});

require("./model/RegionStructur");

const RegionStructurMondel  = mongoose.model("RegionStructur" )
const Structurupload = multer({ storage: RegionStructur });

app.post("/Region_Structur", Structurupload.single("file"), async (req, res) => {
  console.log(req.file);
  const HRegion = req.body.HRegion;
  const HSubCity = req.body.HSubCity;
  const HWoreda = req.body.HWoreda;
  try {
    await RegionStructurMondel.create({HRegion:HRegion,HSubCity:HSubCity,HWoreda:HWoreda});
    res.send({ status: "ok" });
  } catch (error) {
    res.json({ status: error });
  }
});
////////////// fetching Region Structur in selection option /////////////
///fetching file from reserch----------
app.get("/get_Region", async (req, res) => {
  try {
    // You can filter by query, e.g. ?type=image
    const filter = {};
    if (req.query.HRegion) filter.HRegion = req.query.HRegion;

    // Aggregation to remove duplicates based on email
    const uniqueFiles = await RegionStructurMondel.aggregate([
      { $match: filter },
      { $sort: { createdAt: 1 } },
      {
        $group: {
          _id: "$HRegion",
          doc: { $first: "$$ROOT" }
        }
      },
      { $replaceRoot: { newRoot: "$doc" } }
    ]);

    res.json(uniqueFiles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// app.get('/get_Region',(req, res) =>{
    
//   RegionStructurMondel.find()
//   .then(users => res.json(users))
//   .catch(err => console.log(err))  
//   })

///////////////////////////User authontication login and sihnup////////////
require("./model/userDetails");
require("./model/imageDetails");
dotenv.config();

const User = mongoose.model("UserInfo");
const Images = mongoose.model("ImageDetails");
app.post("/register", async (req, res) => {
  const {OwnerId, BrockerId, fname, lname, email,password,userType,birthDate,gender,occupation , maritalStatus, currentLocation} = req.body;

  const encryptedPassword = await bcrypt.hash(password, 10);
  try {
    const oldUser = await User.findOne({ email });

    if (oldUser) {
      return res.json({ error: "User Exists" });
    }
    await User.create({
      OwnerId,
      BrockerId,
      fname,
      lname,
      email,
      password: encryptedPassword,
      userType,  
      birthDate,
      gender,
      occupation,
      maritalStatus,
      currentLocation,
    });
    res.send({ status: "ok" });
  } catch (error) {
    res.send({ status: "error" });
  }
});



app.post("/login-user", async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return res.json({ error: "User Not found" });
  }
  if (await bcrypt.compare(password, user.password)) {
    const token = jwt.sign({ email: user.email }, JWT_SECRET, {
      expiresIn: "15m",
    });

    if (res.status(201)) {
      return res.json({ status: "ok", success: true,
  user: {
    _id: user._id,
    fname: user.fname,
    lname: user.lname,
    birthDate: user.birthDate, 
    gender: user.gender, 
    maritalStatus: user.maritalStatus, 
    email: user.email,
    userType: user.userType, // "User" | "Brocker"
  },
  data: token });
    } else {
      return res.json({ error: "error" });
    }
  }
  res.json({ status: "error", error: "InvAlid Password" });
});

app.post("/userData", async (req, res) => {
  const { token } = req.body;
  try {
    const user = jwt.verify(token, JWT_SECRET, (err, res) => {
      if (err) {
        return "token expired";
      }
      return res;
    });
    console.log(user);
    if (user == "token expired") {
      return res.send({ status: "error", data: "token expired" });
    }

    const useremail = user.email;
    User.findOne({ email: useremail })
      .then((data) => {
        res.send({ status: "ok", data: data });
      })
      .catch((error) => {
        res.send({ status: "error", data: error });
      });
  } catch (error) {}
});


app.get("/getProfile/:id", async (req, res) => {
  try {
    const product = await User.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Not found" });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/get_OwnerAccount',(req, res) =>{
    
  User.find()
  .then(users => res.json(users))
  .catch(err => console.log(err))  
  })

////////////////////////brockersid and owenerid///////
// ✅ GET ALL Users brockersid and owenerid
app.get("/Id-requests", async (req, res) => {
  try {
    const house = await User.find({});
    res.json(house);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


/*****************************************************
 * STOR RENTED IMAGE IN TO CLOUDINARY 1
 *****************************************************/
 ////////////// Insert House information in mongodb/////////////
 //multer------------------------------------------------------------
////////////////////////////////////DataCollectionP///////////HouseUpload
// const Houseinfo = multer.diskStorage({
//   // destination: './public/uploads',
//   filename: function (req, file, cb) {
//     cb(
//       null,
//       file.fieldname + "-" + Date.now() + path.extname(file.originalname)
//     );
//   },
// });

// require("./model/Rent_HouseInfo");

// const HouseInfoMondel  = mongoose.model("Rent_HouseInfo" )
// const HouseUpload = multer({ storage: Houseinfo ,
//   limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit
//   });

// app.post("/Rent_HouseInfo", HouseUpload.array("files", 10), async (req, res) => {
//   try {
//     console.log("📩 Received files:", req.files?.map(f => f.originalname));
//     if (!req.files || req.files.length === 0) {
//       return res.status(400).json({ message: "No files uploaded" });
//     }
//   const { HCustomerN,HLocation,HDistance,HPDate,HRegion,HSubCity,HWoreda,HKebela,HNumber,HKara,HPrice,HType} = req.body;

//   const streamUpload = (fileBuffer) => {
//       return new Promise((resolve, reject) => {
//         const stream = await cloudinary.uploader.upload(file,
//           { resource_type: "auto", folder: "HouseImage" },
//           (error, result) => {
//             if (error) {
//               console.error("❌ Cloudinary error:", error);
//               reject(error);
//             } else {
//               resolve(result);
//             }
//           }
//         );
//         stream.end(fileBuffer);
//       });
//     };

  
//  const results = [];
//   for (let file of req.files) {
//   const uploaded = await streamUpload(file.path);
//   console.log("✅ Cloudinary uploaded:", uploaded.secure_url);
//   const savedFile = await HouseInfoMondel.create({
//     HCustomerN,
//     HLocation,
//     HDistance,
//     HPDate,
//     HRegion,
//     HSubCity,
//     HWoreda,
//     HKebela,
//     HNumber,
//     HKara,
//     HPrice,
//     HType,
//     public_id: uploaded.public_id,
//     url: uploaded.secure_url,
//     original_filename: uploaded.original_filename,
//     format: uploaded.format,
//    });
//       results.push(savedFile);
//     }

//    res.json({ message: "Uploaded & saved successfully", files: results });
//   } catch (err) {
//     console.error("❌ Upload error (server):", err);
//     res.status(500).json({ message: "Upload failed", error: err.message });
//   }
// });
// ✅ MongoDB Model
/*****************************************************
 * STOR RENTED IMAGE IN TO CLOUDINARY 2
 *****************************************************/

// ✅ Multer Storage (Disk or Memory)
// const Houseinfo = multer.diskStorage({
//   filename: (req, file, cb) => {
//     cb(null, file.fieldname + "-" + Date.now() + path.extname(file.originalname));
//   },
// });

// require("./model/Rent_HouseInfo");

//  const HouseInfoMondel  = mongoose.model("Rent_HouseInfo" )

// const HouseUpload = multer({
//   storage: Houseinfo,
//   // limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB per file
// });



// // ✅ Upload Multiple Files to Cloudinary
// app.post("/Rent_HouseInfo", HouseUpload.array("files", 10), async (req, res) => {
//   try {
//     if (!req.files || req.files.length === 0) {
//       return res.status(400).json({ message: "No files uploaded" });
//     }

//     const {HCustomerN,HLocation,HDistance,HPDate,HRegion,HSubCity,HWoreda,HKebela,HNumber,HKara,HPrice,HType,latitude,longitude} = req.body;

//     // Upload each file to Cloudinary
//     const uploadResults = await Promise.all(
//       req.files.map(async (file) => {
//         const result = await cloudinary.uploader.upload(file.path, {
//           folder: "HouseImage",
//           resource_type: "auto",
//         });

//         // Save each file info to MongoDB
//         return await HouseInfoMondel.create({
//           HCustomerN,
//           HLocation,
//           HDistance,
//           HPDate,
//           HRegion,
//           HSubCity,
//           HWoreda,
//           HKebela,
//           HNumber,
//           HKara,
//           HPrice,
//           HType,
//           latitude,
//           longitude,
//           filename: file.originalname,
//           public_id: result.public_id,
//           imgUrl: result.secure_url,
//         });
//       })
//     );

//     // res.json({
//     //   message: "✅ Files uploaded & saved successfully",
//     //   files: uploadResults,
//     // });
//     res.json({ status: "ok" });
//   } catch (error) {
//     console.error("❌ Upload error:", error);
//     res.status(500).json({ message: "Upload failed", error: error.message });
//   }
// });


// //const multer = require("multer");

// const multer = require("multer");


/*****************************************************
 * STOR RENTED IMAGE IN TO CLOUDINARY 3
 *****************************************************/
// const Houseinfo = multer({
//   storage: multer.memoryStorage(),
//   limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
// });


// const uploadToCloudinary = (buffer) => {
//   return new Promise((resolve, reject) => {
//     const stream = cloudinary.uploader.upload_stream(
//       { folder: "HouseImage" ,resource_type: "auto"},
//       (error, result) => {
//         if (error) reject(error);
//         else resolve(result);
//       }
//     );
//     stream.end(buffer);
//   });
// };


// require("./model/Rent_HouseInfo");
// const HouseInfoModel = mongoose.model("Rent_HouseInfo");

// app.post("/Rent_HouseInfo", upload.array("files", 10), async (req, res) => {
//   try {
    
//     console.log("FILES:", req.files);
//     console.log("BODY:", req.body);

//     if (!req.files || req.files.length === 0) {
//       return res.status(400).json({
//         status: "error",
//         message: "No files uploaded",
//       });
//     }

//     const {
//       HCustomerN,
//       HLocation,
//       HDistance,
//       HPDate,
//       HRegion,
//       HSubCity,
//       HWoreda,
//       HKebela,
//       HNumber,
//       HKara,
//       HPrice,
//       HType,
//       latitude,
//       longitude,
//     } = req.body;

//     // 🔹 Upload all images to Cloudinary
//     const uploadedImages = await Promise.all(
//       req.files.map(async (file) => {
//         const result = await uploadToCloudinary(file.buffer);
//         return {
//           public_id: result.public_id,
//           imgUrl: result.secure_url,
//         };
//       })
//     );

//     // 🔹 Save ONE document with multiple images
//     const saved = await HouseInfoModel.create({
//       HCustomerN,
//       HLocation,
//       HDistance,
//       HPDate,
//       HRegion,
//       HSubCity,
//       HWoreda,
//       HKebela,
//       HNumber,
//       HKara,
//       HPrice,
//       HType,
//       latitude,
//       longitude,
//       images: uploadedImages, // ✅ ARRAY
//     });

//     res.json({ status: "ok", data: saved });
//   } catch (error) {
//     console.error("❌ Upload error:", error);
//     res.status(500).json({
//       status: "error",
//       message: "Upload failed",
//       error: error.message,
//     });
//   }
// });

// app.get('/get-image/:id', (req, res) => {
//   const id = req.params.id
//   HouseInfoMondel.findById({_id: id})
//   .then(post => res.json(post))
//   .catch(err => console.log(err))
// })


/*************************************************************************************************
 * House request page that display in spacific to the owner of the house or who ias post it  only 
 **************************************************************************************************/
// const Request = require("./models/Request");
require("./model/Request");
const Request = mongoose.model("Request");
// CREATE REQUEST API
// app.post("/send-request", async (req, res) => {

//   try {

//     const {
//       houseId,
//       userId,
//       ownerId,
//       message,
//     } = req.body;


//     const newRequest = new Request({
//       houseId,
//       userId,
//       ownerId,
//       message,
//     });


//     await newRequest.save();


//     res.status(201).json({
//       success: true,
//       message: "Request Sent Successfully",
//       data: newRequest,
//     });

//   } catch (error) {

//     res.status(500).json({
//       success: false,
//       error: error.message,
//     });

//   }

// });

/* ---------------- SEND REQUEST ---------------- */

app.post("/send-house-request", async (req, res) => {

  try {

    const {
      houseId,
      userId,
      ownerId,
      message,
      UserNmae,
      UserbirthDate,
      Userage,
      usergender,
      usermaritalStatus,
    } = req.body;

    const newRequest = new Request({

      houseId,
      userId,
      ownerId,
      message,
      UserNmae,
      UserbirthDate,
      Userage,
      usergender,
      usermaritalStatus,
    });

    await newRequest.save();

    res.json({
      status: "ok",
      message: "Request Sent Successfully",
      data: newRequest,
    });

  } catch (err) {

    console.log(err);

    res.status(500).json({
      status: "error",
      message: err.message,
    });
  }
});

app.get("/my-requests/:userId", async (req, res) => {
  try {
    const requests = await Request.find({
      ownerId: req.params.userId   // ✅ ALL requests sent TO ME
    })
    .sort({ createdAt: -1 });

    res.json({ status: "ok", data: requests });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

/*****************************************************
 * RESET PASWORED AND FORGET PASWORED
 *****************************************************/
/* ================= FORGOT PASSWORD ================= */
app.post("/forgot-password", async (req, res) => {
  const { email } = req.body;

  try {
    const oldUser = await User.findOne({ email });
    if (!oldUser) {
      return res.status(404).json({
        status: "error",
        message: "User does not exist",
      });
    }

    // 🔐 Token valid for 5 minutes
    const secret = JWT_SECRET + oldUser.password;
    const token = jwt.sign(
      { email: oldUser.email, id: oldUser._id },
      secret,
      { expiresIn: "5m" }
    );

    const link = `http://localhost:5000/reset-password/${oldUser._id}/${token}`;

    /* ================= EMAIL CONFIG ================= */
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: false,
      auth: {
        user: process.env.SMTP_MAIL,
        pass: process.env.SMTP_PASSWORD,
      },
    });

    const mailOptions = {
      from: `"Support" <${process.env.SMTP_MAIL}>`,
      to: email,
      subject: "Reset Your Password",
      html: `
        <div style="font-family:Arial;padding:20px">
          <h2>Password Reset</h2>
          <p>You requested to reset your password.</p>
          <a href="${link}" 
             style="padding:10px 15px;
                    background:#007bff;
                    color:#fff;
                    text-decoration:none;
                    border-radius:5px">
             Reset Password
          </a>
          <p style="margin-top:20px;color:#666">
            Link expires in 5 minutes.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    res.json({
      status: "ok",
      message: "Password reset email sent",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
});

app.get("/reset-password/:id/:token", async (req, res) => {
  const { id, token } = req.params;
  console.log(req.params);
  const oldUser = await User.findOne({ _id: id });
  if (!oldUser) {
    return res.json({ status: "User Not Exists!!" });
  }
  const secret = JWT_SECRET + oldUser.password;
  try {
    const verify = jwt.verify(token, secret);
    res.render("index", { email: verify.email, status: "Not Verified" });
  } catch (error) {
    console.log(error);
    res.send("Not Verified");
  }
});

app.post("/reset-password/:id/:token", async (req, res) => {
  const { id, token } = req.params;
  const { password } = req.body;

  const oldUser = await User.findOne({ _id: id });
  if (!oldUser) {
    return res.json({ status: "User Not Exists!!" });
  }
  const secret = JWT_SECRET + oldUser.password;
  try {
    const verify = jwt.verify(token, secret);
    const encryptedPassword = await bcrypt.hash(password, 10);
    await User.updateOne(
      {
        _id: id,
      },
      {
        $set: {
          password: encryptedPassword,
        },
      }
    );

    res.render("index", { email: verify.email, status: "verified" });
  } catch (error) {
    console.log(error);
    res.json({ status: "Something Went Wrong" });
  }
});

/*****************************************************
 * STOR RENTED IMAGE IN TO LOCALL FOLDER HouseImage
 *****************************************************/
const Houseinfo = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./HouseImage");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  },
});

const HouseUpload = multer({ storage: Houseinfo });

require("./model/Rent_HouseInfo");
const HouseInfoModel = mongoose.model("Rent_HouseInfo");

app.post(
  "/Rent_HouseInfo",
  HouseUpload.array("files", 4),
  async (req, res) => {
    
    try {
      console.log("BODY:", req.body);
      console.log("FILES:", req.files);

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          status: "error",
          message: "No files uploaded",
        });
      }

      const fileNames = req.files.map(file => file.filename);

      await HouseInfoModel.create({
        HCustomerN: req.body.HCustomerN,
        BrockerId: req.body.BrockerId,
        ownerId: req.body.ownerId,
        HLocation: req.body.HLocation,
        HDistance: req.body.HDistance,
        HPDate: req.body.HPDate,
        HRegion: req.body.HRegion,
        HSubCity: req.body.HSubCity,
        HWoreda: req.body.HWoreda,
        HKebela: req.body.HKebela,
        HNumber: req.body.HNumber,
        HKara: req.body.HKara,
        HPrice: req.body.HPrice,
        HType: req.body.HType,
        latitude: Number(req.body.latitude),
        longitude: Number(req.body.longitude),



        // ✅ Store multiple images safely
        files: fileNames,
      });

      res.status(200).json({
        status: "ok",
        message: "Uploaded successfully",
      });

    } catch (error) {
      console.error(error);
      res.status(500).json({
        status: "error",
        message: "Internal server error",
        details: error.message,
      });
    }
  //   res.send({ status: "ok" });
  // } catch (error) {
  //   res.json({ status: error });
  // }
  }
);


// example (Node + Express)
app.get("/HouseInfo/search", async (req, res) => {
  const { HNumber, HKebela } = req.query;

  const house = await HouseInfoModel.findOne({
    HNumber: Number(HNumber),
    HKebela: Number(HKebela),
  });

  if (!house) {
    return res.json({ found: false });
  }

  res.json({
    found: true,
    house,
  });
});


///////////////////////TeleBirr payment success API//////

app.post("/rent-house", async (req, res) => {
  const { houseId, userId, transactionId } = req.body;

  try {
    const house = await House.findById(houseId);
    const user = await User.findById(userId);

    if (!house || house.status === "rented") {
      return res.status(400).json({ message: "House not available" });
    }

    const totalAmount = house.HPrice;

    let adminAmount = 0;
    let ownerAmount = 0;
    let brokerAmount = 0;

    // 🧠 DISTRIBUTION LOGIC
    if (house.postedByType === "owner") {
      adminAmount = totalAmount * 0.07;
      ownerAmount = totalAmount - adminAmount;
    }

    if (house.postedByType === "broker") {
      brokerAmount = totalAmount * 0.05;
      adminAmount = totalAmount * 0.07;
      ownerAmount = totalAmount - brokerAmount - adminAmount;
    }

    // ✅ Save distribution
    await PaymentDistribution.create({
      houseId,
      tenantId: userId,
      totalAmount,
      adminAmount,
      ownerAmount,
      brokerAmount,
      transactionId,
    });

    // ✅ Mark house as rented
    house.status = "rented";
    house.rentedBy = userId;
    await house.save();

    // ✅ Create receipt
    const receipt = await Receipt.create({
      userId,
      houseId,
      amount: totalAmount,
      paymentMethod: "TeleBirr",
      transactionId,
      receiptNumber: "REC-" + Date.now(),
    });

    // ✅ Generate PDF
    const pdfPath = generateReceiptPDF(receipt, user, house);

    res.json({
      status: "ok",
      receiptId: receipt._id,
      pdfUrl: `/receipts/${receipt.receiptNumber}.pdf`,
      distribution: {
        total: totalAmount,
        admin: adminAmount,
        broker: brokerAmount,
        owner: ownerAmount,
      }
    });
    } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


/////////////////Telebirr Recipt ////////////////
const generateReceiptPDF = (receipt, user, house) => {
  const doc = new PDFDocument();
  const filePath = path.join(__dirname, "receipts", `${receipt.receiptNumber}.pdf`);

  if (!fs.existsSync("receipts")) {
    fs.mkdirSync("receipts");
  }

  doc.pipe(fs.createWriteStream(filePath));

  doc.fontSize(20).text("HOUSE RENT RECEIPT", { align: "center" });
  doc.moveDown();

  doc.fontSize(12);
  doc.text(`Receipt No: ${receipt.receiptNumber}`);
  doc.text(`Date: ${new Date(receipt.createdAt).toLocaleString()}`);
  doc.text(`Payment Method: ${receipt.paymentMethod}`);
  doc.text(`Transaction ID: ${receipt.transactionId}`);
  doc.moveDown();

  doc.text("Customer Details:");
  doc.text(`Name: ${user.name}`);
  doc.text(`Email: ${user.email}`);
  doc.moveDown();

  doc.text("House Details:");
  doc.text(`Location: ${house.HLocation}`);
  doc.text(`Type: ${house.HType}`);
  doc.text(`Price: ${house.HPrice} Birr`);
  doc.moveDown();

  doc.fontSize(14).text(`TOTAL PAID: ${receipt.amount} Birr`, {
    underline: true,
  });

  doc.end();

  return filePath;
};

 ////////////////////////////fetchinf የሚከራዩ ቤቶች ብዛት////////////
        app.get("/get_RentHouse", async (req, res) => {
          let query = {};
          const searchData = req.query.search;
          if (searchData) {
            query = {
              $or: [
                { HCustomerN: { $regex: searchData, $options: "i" } },
                { HNumber: { $regex: searchData, $options: "i" } },
              ],
            };
          }
        
          try {
            const allUser = await HouseInfoModel.find(query);
            res.send({ status: "ok", data: allUser });
          } catch (error) {
            console.log(error);
          }
        });

///////////////get image for Rent House//////////////////////////////
// app.get("/get-image", async (req, res) => {
//   try {
//     HouseInfoModel.find({}).then((data) => {
//       res.send({ status: "ok", data: data });
//     });
//   } catch (error) {
//     res.json({ status: error });
//   }
// });
app.get("/get-image/:id", async (req, res) => {
  try {
    const house = await HouseInfoModel.findById(req.params.id);

    if (!house) {
      return res.status(404).json({ message: "Not found" });
    }

    res.json({
      files: house.files || [],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

///////////////get image for insert image/////////
app.get('/Baner', async (req, res) => {
  try {
    const posts = await HouseInfoMondel.find().sort({ _id: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: 'Could not retrieve posts' });
  }
});
///fetching file from Cards ----------
///fetching file from reserch----------
// app.get("/get_Region", async (req, res) => {
//   try {
//     // You can filter by query, e.g. ?type=image
//     const filter = {};
//     if (req.query.HLocation) filter.HLocation = req.query.HLocation;

//     // Aggregation to remove duplicates based on email
//     const uniqueFiles = await RegionStructurMondel.aggregate([
//       { $match: filter },
//       { $sort: { createdAt: 1 } },
//       {
//         $group: {
//           _id: "$HCustomerN",
//           doc: { $first: "$$ROOT" }
//         }
//       },
//       { $replaceRoot: { newRoot: "$doc" } }
//     ]);

//     res.json(uniqueFiles);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }

// });
app.get("/fetching-Cards", async (req, res) => {
  try {
    let { page = 1, limit = 10, cat = "" } = req.query;

    page = Number(page);
    limit = Number(limit);

    // ✅ Status filter (corrected)
    const filter = {
      status: "available", // hides rented houses correctly
    };

    // Optional category filter (unchanged)
    if (cat && cat !== "") {
      filter.HType = cat;
    }

    // Fetch paginated data
    const data = await HouseInfoModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    // 🔥 Detect duplicates (unchanged)
    const keyMap = {};
    data.forEach(item => {
      const key = `${item.HCustomerN}-${item.HLocation}-${item.HSubCity}-${item.HWoreda}-${item.HKebela}-${item.HNumber}-${item.HKara}-${item.HPrice}-${item.HType}`;
      keyMap[key] = (keyMap[key] || 0) + 1;
    });

    const result = data.map(item => {
      const key = `${item.HCustomerN}-${item.HLocation}-${item.HSubCity}-${item.HWoreda}-${item.HKebela}-${item.HNumber}-${item.HKara}-${item.HPrice}-${item.HType}`;
      return {
        ...item,
        duplicateCount: keyMap[key],
        isDuplicate: keyMap[key] > 1,
      };
    });

    // ✅ Count with SAME filter (important)
    const totalCount = await HouseInfoModel.countDocuments(filter);

    res.json({
      status: "ok",
      result,
      pageCount: Math.ceil(totalCount / limit),
      totalCount,
    });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});




//apis---------------get House information  for Home page-------------------------------------------------
app.get("/RentHouseInfo", async (req, res) => {
  try {
    HouseInfoModel.find({}).then((data) => {
      res.send({ status: "ok", data: data });
    });
  } catch (error) {
    res.json({ status: error });
  }
});
//////////////////////////////////////////review house request metadata////////////////////////////////////////
// app.get('/get/:id', (req, res) => {
//   const id = req.params.id
//   HouseInfoModel.findById({_id: id})
//   .then(post => res.json(post))
//   .catch(err => console.log(err))
// })

app.get("/get/:id", async (req, res) => {
  try {
    const product = await HouseInfoModel.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Not found" });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

////////////////////////Map house gps///////
// ✅ GET ALL HOUSES (FOR MAP)
app.get("/houses", async (req, res) => {
  try {
    const houses = await HouseInfoModel.find({
      latitude: { $ne: null },
      longitude: { $ne: null }
    });
    res.json(houses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ✅ GET SINGLE HOUSE (OPTIONAL)
app.get("/house/:id", async (req, res) => {
  try {
    const house = await HouseInfoModel.findById(req.params.id);
    res.json(house);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

///////////get for PDF File//////////////
app.get('/getPDF',(req, res) =>{
    
  HouseInfoModel.find()
  .then(users => res.json(users))
  .catch(err => console.log(err))  
  })

app.put('/update/:id', (req, res) => {
  const id = req.params.id;
  HouseInfoModel.findByIdAndUpdate({_id: id}, {
    HCustomerN: req.body.HCustomerN,
    HLocation: req.body.HLocation,
    HPrice: req.body.HPrice
  }).then(user => res.json(user))
  .catch(err => res.json(err))
})

////////////// fetching House type in selection option /////////////

app.get('/get_HouseType',(req, res) =>{
    
  HouseTypeMondel.find({})
  .then(users => res.json(users))
  .catch(err => console.log(err))  
  })

  app.get("/get_HouseType", async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = 10; // items per page
        const skip = (page - 1) * limit;

        const type = req.query.type; // HouseType filter

        let filter = {};
        if (type && type !== "") {
            filter.HouseType = type;
        }

        // Fetch houses
        const houses = await HouseTypeMondel.find(filter)
            .skip(skip)
            .limit(limit);

        // Count total for pagination
        const count = await HouseTypeMondel.countDocuments(filter);

        res.json({
            success: true,
            products: houses,
            count
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Server error" });
    }
});


// //multer-----------Customer information with official map-------------------------------------------------
// //const multer = require("multer");

const OwnerInfoStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./CustomerHouse_carta");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  },
});

const OwnerInfoUpload = multer({ storage: OwnerInfoStorage });

require("./model/House_OwnerInfo");
const OwnerInfoModel = mongoose.model("House_OwnerInfo");

app.post(
  "/Owner_Info",
  OwnerInfoUpload.array("files", 4),
  async (req, res) => {
    
    try {
      console.log("BODY:", req.body);
      console.log("FILES:", req.files);

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          status: "error",
          message: "No files uploaded",
        });
      }

      const fileNames = req.files.map(file => file.filename);

      await OwnerInfoModel.create({
        OwnerHPDate: req.body.OwnerHPDate,
        OwnerId: req.body.OwnerId,
        OwnerName: req.body.OwnerName,
        OwnerFName: req.body.OwnerFName,
        OwnerGName: req.body.OwnerGName,
        OwnerGender: req.body.OwnerGender,
        OwnerBDate: req.body.OwnerBDate,
        OwnerPhone: req.body.OwnerPhone,
        OwnerOccupation: req.body.OwnerOccupation,
        TOwnerOccupation: req.body.TOwnerOccupation,
        OwnerMarital: req.body.OwnerMarital,
        OwnerRegion: req.body.OwnerRegion,
        OwnerSubCity: req.body.OwnerSubCity,
        OwnerWoreda: req.body.OwnerWoreda,
        OwnerKebela: req.body.OwnerKebela,
        OwnerHNumber: req.body.OwnerHNumber,
        OwnerINumbe: req.body.OwnerINumbe,
        OwnerHType: req.body.OwnerHType,

        // ✅ Store multiple images safely
        files: fileNames,
      });

      res.status(200).json({
        status: "ok",
        message: "Uploaded successfully",
      });

    } catch (error) {
      console.error(error);
      res.status(500).json({
        status: "error",
        message: "Internal server error",
        details: error.message,
      });
    }
  //   res.send({ status: "ok" });
  // } catch (error) {
  //   res.json({ status: error });
  // }
  }
);

// //apis----------------------------------------------------------------
// app.get("/", async (req, res) => {
//   res.send("Success!!!!!!");
// });

// ✅ Multer Storage (Disk or Memory)
// const OwnerInfo = multer.diskStorage({
//   filename: (req, file, cb) => {
//     cb(null, file.fieldname + "-" + Date.now() + path.extname(file.originalname));
//   },
// });

// require("./model/House_OwnerInfo");

// const OwnerInfoMondel  = mongoose.model("House_OwnerInfo" )
// const OwnerInfoUpload = multer({
//   storage: OwnerInfo,
//   limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB per file
// });

// // ✅ Upload Multiple Files to Cloudinary
// app.post("/Owner_Info", OwnerInfoUpload.array("files", 4), async (req, res) => {
//   try {
//     if (!req.files || req.files.length === 0) {
//       return res.status(400).json({ message: "No files uploaded" });
//     }
//     const {OwnerHPDate,OwnerName,OwnerFName,OwnerGName,OwnerGender,OwnerBDate,OwnerPhone,OwnerOccupation,TOwnerOccupation,OwnerMarital,OwnerRegion,OwnerSubCity,OwnerWoreda, OwnerKebela,OwnerHNumber, OwnerINumbe,OwnerHType,} = req.body;
//     // Upload each file to Cloudinary
//     const uploadResults = await Promise.all(
//       req.files.map(async (file) => {
//         const result = await cloudinary.uploader.upload(file.path, {
//           folder: "CustomerHouse_carta",
//           resource_type: "auto",
//         });

//         // Save each file info to MongoDB
//         return await OwnerInfoMondel.create({
//           OwnerHPDate,
//           OwnerName,
//           OwnerFName,
//           OwnerGName,
//           OwnerGender,
//           OwnerBDate,
//           OwnerPhone,
//           OwnerOccupation,
//           TOwnerOccupation,
//           OwnerMarital,
//           OwnerRegion,
//           OwnerSubCity,
//           OwnerWoreda,
//           OwnerKebela,
//           OwnerHNumber,
//           OwnerINumbe,
//           OwnerHType,
//           filename: file.originalname,
//           public_id: result.public_id,
//           imgUrl: result.secure_url,
//         });
//       })
//     );

//     res.json({
//       message: "✅ Files uploaded & saved successfully",
//       files: uploadResults,
//     });
//   } catch (error) {
//     console.error("❌ Upload error:", error);
//     res.status(500).json({ message: "Upload failed", error: error.message });
//   }
// });
 ////////////// fetching Owner information in selection option /////////////

 app.get('/get_OwnerInfo',(req, res) =>{
    
  OwnerInfoModel.find()
  .then(users => res.json(users))
  .catch(err => console.log(err))  
  })
////////////////////////////fetchinf የአከራይ መረጃ////////////
        app.get("/get_Renter", async (req, res) => {
          let query = {};
          const searchData = req.query.search;
          if (searchData) {
            query = {
              $or: [
                { OwnerName: { $regex: searchData, $options: "i" } },
                { OwnerHNumber: { $regex: searchData, $options: "i" } },
              ],
            };
          }
        
          try {
            const allUser = await OwnerInfoModel.find(query);
            res.send({ status: "ok", data: allUser });
          } catch (error) {
            console.log(error);
          }
        });

       /*****************************************************
 * STOR Tenant_Infomation in to DB and file to the folder
 *****************************************************/ 
//   //multer-----------Tenant information -------------------------------------------------
// const TenantInfo = multer.diskStorage({
//   destination: function (req, file, cb) {
//     cb(null, "./Tenant");
//   },
//   filename: function (req, file, cb) {
//     const uniqueSuffix = Date.now();
//     cb(null, uniqueSuffix + file.originalname);
//   },
// });

// require("./model/Tenant_Information");

// const TenantInfoMondel  = mongoose.model("Tenant_Information" )
// const TenantInfoUpload = multer({ storage: TenantInfo });

// app.post("/Tenant_Info", TenantInfoUpload.array("files", 10), async (req, res) => {
//   console.log(req.file);
//   try {
//       console.log("BODY:", req.body);
//       console.log("FILES:", req.files);

//       if (!req.files || req.files.length === 0) {
//         return res.status(400).json({
//           status: "error",
//           message: "No files uploaded",
//         });
//       }

//       const fileNames = req.files.map(file => file.filename);

//     const TenantHPDate = req.body.TenantHPDate;
//     const TenantName = req.body.TenantName;
//     const TenantFName = req.body.TenantFName;
//     const TenantGName = req.body.TenantGName;
//     const TenantGender = req.body.TenantGender;
//     const TenantBDate = req.body.TenantBDate;
//     const TenantPhone = req.body.TenantPhone;
//     const TenantOccupation = req.body.TenantOccupation;
//     const TTenantOccupation = req.body.TTenantOccupation;
//     const TenantMarital = req.body.TenantMarital;
//     const TenantRegion = req.body.TenantRegion;
//     const TenantSubCity = req.body.TenantSubCity;
//     const TenantWoreda = req.body.TenantWoreda;
//     const TenantKebela = req.body.TenantKebela;
//     const TenantHNumber = req.body.TenantHNumber;
//     const TenantINumber = req.body.TenantINumber;
//     const TenantHType = req.body.TenantHType;
//      files = fileNames;
 
//     await TenantInfoMondel.create({TenantHPDate:TenantHPDate,TenantName:TenantName,TenantFName:TenantFName,TenantGName:TenantGName,TenantGender:TenantGender,TenantBDate:TenantBDate,TenantPhone:TenantPhone,TenantOccupation:TenantOccupation,TTenantOccupation:TTenantOccupation,TenantMarital:TenantMarital,TenantRegion:TenantRegion,TenantSubCity:TenantSubCity,TenantWoreda:TenantWoreda,TenantKebela:TenantKebela,TenantHNumber:TenantHNumber,TenantINumbe:TenantINumber,TenantINumber:TenantHType});
//      res.status(200).json({
//         status: "ok",
//         message: "Uploaded successfully",
//       });

//     } catch (error) {
//       console.error(error);
//       res.status(500).json({
//         status: "error",
//         message: "Internal server error",
//         details: error.message,
//       });
//     }
// });


/*****************************************************
* STOR Tenant_Infomation in to DB and file to the folder
 *****************************************************/
const TenantInfo = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./Tenant");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now();
    cb(null, uniqueSuffix + file.originalname);
  },
});

require("./model/Tenant_Information");

const TenantInfoMondel  = mongoose.model("Tenant_Information" )
const TenantInfoUpload = multer({ storage: TenantInfo });


app.post(
  "/Tenant_Info",
  TenantInfoUpload.array("files", 3),
  async (req, res) => {
    
    try {
      console.log("BODY:", req.body);
      console.log("FILES:", req.files);

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          status: "error",
          message: "No files uploaded",
        });
      }

      const fileNames = req.files.map(file => file.filename);

      await TenantInfoMondel.create({
       TenantHPDate : req.body.TenantHPDate,
     TenantName : req.body.TenantName,
     TenantFName : req.body.TenantFName,
     TenantGName : req.body.TenantGName,
     TenantGender : req.body.TenantGender,
     TenantBDate : req.body.TenantBDate,
     TenantPhone : req.body.TenantPhone,
     TenantOccupation : req.body.TenantOccupation,
     TTenantOccupation : req.body.TTenantOccupation,
     TenantMarital : req.body.TenantMarital,
     TenantRegion : req.body.TenantRegion,
     TenantSubCity : req.body.TenantSubCity,
     TenantWoreda : req.body.TenantWoreda,
     TenantKebela : req.body.TenantKebela,
     TenantHNumber : req.body.TenantHNumber,
    TenantINumber : req.body.TenantINumber,
     TenantHType : req.body.TenantHType,



        // ✅ Store multiple images safely
        files: fileNames,
      });

      res.status(200).json({
        status: "ok",
        message: "Uploaded successfully",
      });

    } catch (error) {
      console.error(error);
      res.status(500).json({
        status: "error",
        message: "Internal server error",
        details: error.message,
      });
    }
  //   res.send({ status: "ok" });
  // } catch (error) {
  //   res.json({ status: error });
  // }
  }
);

// example (Node + Express)
app.get("/tenant/search", async (req, res) => {
  const { name, fname } = req.query;

  const tenant = await TenantInfoMondel.findOne({
    TenantName: name,
    TenantFName: fname,
  });

  if (!tenant) {
    return res.json({ found: false });
  }

  res.json({
    found: true,
    tenant,
  });
});

// const TenantInfo = multer.diskStorage({
//   destination: function (req, file, cb) {
//     cb(null, "./Tenant");
//   },
//   filename: function (req, file, cb) {
//     const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
//     cb(null, uniqueSuffix + "-" + file.originalname);
//   },
// });

// require("./model/Tenant_Information");

// const TenantInfoMondel  = mongoose.model("Tenant_Information" )
// const TenantInfoUpload = multer({ storage: TenantInfo });

// app.post(
//   "/Tenant_Info",
//   TenantInfoUpload.array("files", 10),
//   async (req, res) => {
    
//     try {
//       console.log("BODY:", req.body);
//       console.log("FILES:", req.files);

//       if (!req.files || req.files.length === 0) {
//         return res.status(400).json({
//           status: "error",
//           message: "No files uploaded",
//         });
//       }

//       const fileNames = req.files.map(file => file.filename);

//       await TenantInfoMondel.create({
//         TenantHPDate: req.body.TenantHPDate,
//         TenantName: req.body.TenantName,
//         TenantFName: req.body.TenantFName,
//         TenantGName: req.body.TenantGName,
//         TenantGender: req.body.TenantGender,
//         TenantBDate: req.body.TenantBDate,
//         TenantPhone: req.body.TenantPhone,
//         TenantOccupation: req.body.TenantOccupation,
//         TTenantOccupation: req.body.TTenantOccupation,
//         TenantMarital: req.body.TenantMarital,
//         TenantRegion: req.body.TenantRegion,
//         TenantSubCity: req.body.TenantSubCity,
//         TenantWoreda: req.body.TenantWoreda,
//         TenantKebela: req.body.TenantKebela,
//         TenantHNumber: req.body.TenantHNumber,
//         TenantINumbe: req.body.TenantINumbe,
//         TenantHType: req.body.TenantHType,
// // ✅ Store multiple images safely
//         files: fileNames,
//       });

//       res.status(200).json({
//         status: "ok",
//         message: "Uploaded successfully",
//       });

//     } catch (error) {
//       console.error(error);
//       res.status(500).json({
//         status: "error",
//         message: "Internal server error",
//         details: error.message,
//       });
//     }
//   //   res.send({ status: "ok" });
//   // } catch (error) {
//   //   res.json({ status: error });
//   // }
//   }
// );
 ////////////// fetching Tenant_Information /////////////

 app.get('/get_TenantInfo',(req, res) =>{
    
  TenantInfoMondel.find()
  .then(users => res.json(users))
  .catch(err => console.log(err))  
  })
////////////////////////////fetchinf የተከራዩ መረጃ////////////
            app.get("/get_Tenant", async (req, res) => {
              let query = {};
              const searchData = req.query.search;
              if (searchData) {
                query = {
                  $or: [
                    { TenantName: { $regex: searchData, $options: "i" } },
                    { TenantHNumber: { $regex: searchData, $options: "i" } },
                  ],
                };
              }
            
              try {
                const allUser = await TenantInfoMondel.find(query);
                res.send({ status: "ok", data: allUser });
              } catch (error) {
                console.log(error);
              }
            });
    //////////////////////////////////////// የተከራዩ Barchart info ///////////////////////////////////

app.get("/Gete-ApartmentL", async (req, res) => {
  try {
    const singleMeasel=TenantInfoMondel.find().or([{TenantHType:"አፓርትመንት ሌግዤሪ"}]) .countDocuments().then((data) => {
      res.send({ status: "ok", data: data });
      console.log(singleMeasel)
    });
  } catch (error) {}
});

app.get("/Gete-Apartment3", async (req, res) => {
  try {
    const singleMeasel= TenantInfoMondel.find().or([{TenantHType:"አፓርትመንት 3ት መኝታ"}]) .countDocuments().then((data) => {
      res.send({ status: "ok", data: data });
      console.log(singleMeasel)
    });
  } catch (error) {}
});
app.get("/Gete-Apartment2", async (req, res) => {
  try {
    const singleMeasel= TenantInfoMondel.find().or([{TenantHType:"አፓርትመንት 2ት መኝታ"}]) .countDocuments().then((data) => {
      res.send({ status: "ok", data: data });
      console.log(singleMeasel)
    });
  } catch (error) {}
});
 
app.get("/Gete-ApartmentS", async (req, res) => {
  try {
    const singleMeasel= TenantInfoMondel.find().or([{TenantHType:"አፓርትመንት እስቱዲ"}]) .countDocuments().then((data) => {
      res.send({ status: "ok", data: data });
      console.log(singleMeasel)
    });
  } catch (error) {}
});
app.get("/Gete-Condominum3", async (req, res) => {
  try {
    const singleMeasel= TenantInfoMondel.find().or([{TenantHType:"ኮንዶሚኒየም 3ት መኝታ"}]) .countDocuments().then((data) => {
      res.send({ status: "ok", data: data });
      console.log(singleMeasel)
    });
  } catch (error) {}
});

app.get("/Gete-Condominum2", async (req, res) => {
  try {
    const singleMeasel= TenantInfoMondel.find().or([{TenantHType:"ኮንዶሚኒየም 2ት መኝታ"}]) .countDocuments().then((data) => {
      res.send({ status: "ok", data: data });
      console.log(singleMeasel)
    });
  } catch (error) {}
});
app.get("/Gete-CondominumS", async (req, res) => {
  try {
    const singleMeasel= TenantInfoMondel.find().or([{TenantHType:"ኮንዶሚኒየም እስቱዲ"}]) .countDocuments().then((data) => {
      res.send({ status: "ok", data: data });
      console.log(singleMeasel)
    });
  } catch (error) {}
});

app.get("/Gete-TowerH", async (req, res) => {
  try {
    const singleMeasel= TenantInfoMondel.find().or([{TenantHType:"የግንብ ቤት"}]) .countDocuments().then((data) => {
      res.send({ status: "ok", data: data });
      console.log(singleMeasel)
    });
  } catch (error) {}
});
app.get("/Gete-MudH", async (req, res) => {
  try {
    const singleMeasel= TenantInfoMondel.find().or([{TenantHType:"የአፈር/የጭቃ ቤት"}]) .countDocuments().then((data) => {
      res.send({ status: "ok", data: data });
      console.log(singleMeasel)
    });
  } catch (error) {}
});
app.get("/Gete-TinH", async (req, res) => {
  try {
    const singleMeasel= TenantInfoMondel.find().or([{TenantHType:"የቆርቆሮ ቤት"}]) .countDocuments().then((data) => {
      res.send({ status: "ok", data: data });
      console.log(singleMeasel)
    });
  } catch (error) {}
});
/////////////////////////////////////end of UserType///////////////////////////////

//multer------------------------------------------------------------
  //////////////////////////////////////////////////////////////
//const multer = require("multer");

const HouseImage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, "../Client/src/images");
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now();
      cb(null, uniqueSuffix + file.originalname);
    },
  });
  

  const uploadImag = multer({ storage: HouseImage });
 
  app.post("/upload-image", uploadImag.single("file"), async (req, res) => {
    console.log(req.file);
    const Title = req.body.Title;
    const price = req.body.price;
    const rating = req.body.rating;
    const HousefileName = req.file.filename;
    try {
      await ProductsMondel.create({Title:Title,price:price,rating:rating,pdf: HousefileName});
      res.send({ status: "ok" });
    } catch (error) {
      res.json({ status: error });
    }
  });

  app.get("/health-check", (req, res) => {
  res.send({ status: "ok" });
});


  // GLOBAL ERROR HANDLING (must be last)
app.use((err, req, res, next) => {
  console.error("SERVER ERROR:", err);

  res.status(500).json({
    status: "error",
    message: "Internal server error. Please try again later.",
    details: err.message,
  });
});



const PORT = process.env.PORT;
app.listen(5000, () => {
  // console.log("Cloudinary:", cloudinary.config());

    console.log("server is runing")
})