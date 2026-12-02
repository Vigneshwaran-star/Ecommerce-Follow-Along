const multer = require('multer');
const path = require("path");
const fs = require("fs");
const ErrorHandler = require("./utils/ErrorHandler");
// Define directories
const uploadsDir = path.join(__dirname, "uploads");
const productsDir = path.join(__dirname, "products");
// Create directories if they don't exist
[uploadsDir, productsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`✅ Created directory: ${dir}`);
  }
});

// Multer storage configuration for general uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname);
      const filename = path.basename(file.originalname, ext);
      cb(null, `${filename}-${uniqueSuffix}${ext}`);
  },
});

// Multer storage configuration for product images
const pstorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, productsDir);
  },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname);
      const filename = path.basename(file.originalname, ext);
      cb(null, `${filename}-${uniqueSuffix}${ext}`);
    },  
  });

const imageTypes = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.gif', 'image/gif'],
  ['.avif', 'image/avif'],
]);

function imageUpload(storage, files) {
  return multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files, fields: 12, fieldSize: 32 * 1024 },
    fileFilter(_req, file, callback) {
      const type = imageTypes.get(path.extname(file.originalname).toLowerCase());
      if (!type || type !== file.mimetype) {
        return callback(new ErrorHandler("Upload a supported image file", 400));
      }
      callback(null, true);
    },
  });
}

exports.upload = imageUpload(storage, 1);
exports.pupload = imageUpload(pstorage, 10);
