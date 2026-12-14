const mongoose = require('mongoose');
const { Schema, model } = mongoose;
const ref = n => ({ type: Schema.Types.ObjectId, ref: n, index: true });

const Seller = model('Seller', new Schema({
  name: String, email: { type: String, unique: true, required: true, lowercase: true }, password: { type: String, required: true }
}, { timestamps: true }));

const Store = model('Store', new Schema({
  owner: { ...ref('Seller'), unique: true }, name: { type: String, default: 'ELORA' }, slug: { type: String, unique: true },
  tagline: { type: String, default: 'New season, new staples.' }, banner: String, themeColor: { type: String, default: '#2f4a3f' }
}, { timestamps: true }));

const Product = model('Product', new Schema({
  store: ref('Store'), name: { type: String, required: true }, description: String,
  price: { type: Number, required: true, min: 0 }, category: String, image: String,
  sizes: [String], stock: { type: Number, default: 0, min: 0 }
}, { timestamps: true }));

const Order = model('Order', new Schema({
  store: ref('Store'),
  items: [{ product: { type: Schema.Types.ObjectId, ref: 'Product' }, name: String, price: Number, qty: Number, size: String }],
  customer: { name: String, phone: String, address: String, city: String, pincode: String },
  total: Number,
  status: { type: String, enum: ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'], default: 'Pending' }
}, { timestamps: true }));

module.exports = { Seller, Store, Product, Order };
