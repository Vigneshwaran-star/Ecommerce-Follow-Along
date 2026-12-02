const express = require("express");
const path = require("path");
const fs = require("fs");
const User = require("../model/user");
const router = express.Router();
const { upload } = require("../multer");
const ErrorHandler = require("../utils/ErrorHandler");
const catchAsyncErrors = require("../middleware/catchAsyncErrors");
const jwt = require("jsonwebtoken");
// const sendMail = require("../utils/sendMail");
const bcrypt = require("bcryptjs");
const { isAuthenticatedUser } = require('../middleware/auth');

router.post(
    "/create-user",
    upload.single("file"), // Expect file to be named "file"
    catchAsyncErrors(async (req, res, next) => {
      console.log("Creating user...");
      const { name, email, password } = req.body;
      if (typeof name !== 'string' || !name.trim() ||
          typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          typeof password !== 'string' || password.length < 4) {
        if (req.file) await fs.promises.unlink(req.file.path);
        return next(new ErrorHandler("Enter a valid name, email, and password", 400));
      }
  
      const userEmail = await User.findOne({ email });
      if (userEmail) {
        if (req.file) {
          const filepath = path.join(__dirname, "../uploads", req.file.filename);
          try {
            fs.unlinkSync(filepath); // Delete the file if user already exists
          } catch (err) {
            console.log("Error removing file:", err);
            return res.status(500).json({ message: "Error removing file" });
          }
        }
        return next(new ErrorHandler("User already exists", 400));
      }
  
      let fileUrl = "";
      if (req.file) {
        fileUrl = `uploads/${req.file.filename}`; // Store a URL path consistently on every OS
      }
  
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await User.create({
        name,
        email,
        password: hashedPassword,
        avatar: {
          public_id: req.file?.filename || "",
          url: fileUrl,
        },
      });
  
      user.password = undefined;
      res.status(201).json({ success: true, user });
    })
  );

  router.post("/login", catchAsyncErrors(async (req, res, next) => {
    console.log("Logging in user...");
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
        return next(new ErrorHandler("Please provide email and password", 400));
    }
    const user = await User.findOne({ email }).select("+password");
    if (!user) {
        return next(new ErrorHandler("Invalid Email or Password", 401));
    }
    const isPasswordMatched = await bcrypt.compare(password, user.password);
    if (!isPasswordMatched) {
        return next(new ErrorHandler("Invalid Email or Password", 401));
    }
    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
  );

  // Set token in an HttpOnly cookie
  const hosted = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';
  res.cookie("token", token, {
      httpOnly: true,
      secure: hosted,
      sameSite: hosted ? 'none' : 'lax',
      partitioned: hosted,
      maxAge: 3600000, // 1 hour
  });

  user.password = undefined; // Remove password from response
  res.status(200).json({
    success: true,
    user,
  });
  
}));

router.get("/profile", isAuthenticatedUser, (req, res) => {
  const user = req.user;
  res.status(200).json({
      success: true,
      user: {
          name: user.name,
          email: user.email,
          phoneNumber: user.phoneNumber,
          avatarUrl: user.avatar.url
      },
      addresses: user.addresses,
  });
});

router.post("/add-address", isAuthenticatedUser, catchAsyncErrors(async (req, res, next) => {
  const { country, city, address1, address2, zipCode, addressType } = req.body;
  if (![country, city, address1, addressType].every((value) => typeof value === 'string' && value.trim()) ||
      !/^\d+$/.test(String(zipCode))) {
      return next(new ErrorHandler("Enter a complete shipping address", 400));
  }
  const user = req.user;
  const newAddress = {
      country,
      city,
      address1,
      address2,
      zipCode,
      addressType,
  };
  user.addresses.push(newAddress);
  await user.save();
  res.status(201).json({
      success: true,
      addresses: user.addresses,
  });
}));

router.get("/addresses", isAuthenticatedUser, (req, res) => {
  res.status(200).json({
      success: true,
      addresses: req.user.addresses,
  });
});

module.exports = router;
