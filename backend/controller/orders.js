const express = require('express');
const mongoose = require('mongoose');
const Order = require('../model/order');
const catchAsyncErrors = require('../middleware/catchAsyncErrors');
const { isAuthenticatedUser } = require('../middleware/auth');

const router = express.Router();

router.post('/place-order', isAuthenticatedUser, catchAsyncErrors(async (req, res) => {
    const user = await req.user.populate('cart.productId');
    const addressId = req.body.addressId ?? req.body.shippingAddress?._id;
    const shippingAddress = user.addresses.id(addressId);
    if (!shippingAddress) {
        return res.status(400).json({ message: 'Select one of your saved shipping addresses.' });
    }

    const cart = user.cart.filter(({ productId }) => productId);
    if (cart.length === 0) {
        return res.status(400).json({ message: 'Your cart is empty.' });
    }

    const orders = await Order.insertMany(cart.map(({ productId, quantity }) => ({
        user: user._id,
        orderItems: [{
            product: productId._id,
            name: productId.name,
            price: productId.price,
            image: productId.images,
            quantity,
        }],
        shippingAddress,
        totalAmount: productId.price * quantity,
    })));
    user.cart = [];
    await user.save();

    res.status(201).json({ message: 'Orders placed and cart cleared successfully.', orders });
}));

router.get('/myorders', isAuthenticatedUser, catchAsyncErrors(async (req, res) => {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ orders });
}));

router.patch('/cancel-order/:orderId', isAuthenticatedUser, catchAsyncErrors(async (req, res) => {
    const { orderId } = req.params;
    if (!mongoose.isObjectIdOrHexString(orderId)) {
        return res.status(400).json({ message: 'Invalid order ID.' });
    }

    const order = await Order.findOneAndUpdate(
        { _id: orderId, user: req.user._id, orderStatus: { $in: ['Processing', 'Cancelled'] } },
        { orderStatus: 'Cancelled' },
        { new: true }
    );
    if (!order) {
        return res.status(404).json({ message: 'Cancellable order not found.' });
    }
    res.status(200).json({ message: 'Order cancelled successfully.', order });
}));

module.exports = router;
