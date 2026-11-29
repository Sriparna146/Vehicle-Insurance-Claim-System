const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');
require('dotenv').config(); // Ensure env variables are loaded

// 1. Authenticate with Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// 2. Define Storage Settings
const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'VehicleInsuranceClaims', // A folder will be created in your Cloudinary account
        allowedFormats: ['jpeg', 'png', 'jpg', 'pdf'], // Restrict file types
    }
});

// 3. Initialize Multer with the Cloudinary storage
const upload = multer({ storage });

module.exports = { cloudinary, upload };