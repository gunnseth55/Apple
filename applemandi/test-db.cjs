const mongoose = require("mongoose");

mongoose.connect("mongodb://127.0.0.1:27017/applemandi")
    .then(async () => {
        console.log("MongoDB connected successfully!");
        await mongoose.disconnect();
    })
    .catch(err => console.error(err));