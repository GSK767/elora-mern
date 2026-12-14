const r = require('express').Router();
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const { Seller, Store, Product, Order } = require('./models');
const auth = require('./auth');

const wrap = fn => (req, res) => fn(req, res).catch(e => res.status(400).json({ message: e.message }));
const sign = id => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const clean = ({ store, _id, createdAt, updatedAt, __v, ...rest }) => rest;
const storeBySlug = async slug => (await Store.findOne({ slug })) || Promise.reject(new Error('Store not found'));

// ---- Auth ----
r.post('/auth/register', wrap(async (req, res) => {
  const { name, email, password, storeName } = req.body;
  if (await Seller.findOne({ email })) throw new Error('Email already registered');
  const seller = await Seller.create({ name, email, password: await bcrypt.hash(password, 10) });
  const base = (storeName || 'elora').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  await Store.create({ owner: seller._id, name: storeName || 'ELORA', slug: `${base}-${Date.now().toString(36).slice(-4)}` });
  res.status(201).json({ token: sign(seller._id) });
}));
r.post('/auth/login', wrap(async (req, res) => {
  const s = await Seller.findOne({ email: (req.body.email || '').toLowerCase() });
  if (!s || !(await bcrypt.compare(req.body.password || '', s.password))) throw new Error('Wrong email or password');
  res.json({ token: sign(s._id) });
}));

// ---- Store (seller) ----
r.get('/store/mine', auth, (req, res) => res.json(req.store));
r.put('/store/mine', auth, wrap(async (req, res) => {
  const { name, tagline, banner, themeColor } = req.body;
  Object.assign(req.store, { name, tagline, banner, themeColor });
  res.json(await req.store.save());
}));
r.get('/store/:slug', wrap(async (req, res) => res.json(await storeBySlug(req.params.slug))));

// ---- Products (seller CRUD + inventory) ----
r.get('/products', auth, wrap(async (req, res) => res.json(await Product.find({ store: req.store._id }).sort({ createdAt: -1 }))));
r.post('/products', auth, wrap(async (req, res) => res.status(201).json(await Product.create({ ...clean(req.body), store: req.store._id }))));
r.put('/products/:id', auth, wrap(async (req, res) => {
  const p = await Product.findOneAndUpdate({ _id: req.params.id, store: req.store._id }, clean(req.body), { new: true, runValidators: true });
  if (!p) throw new Error('Product not found');
  res.json(p);
}));
r.delete('/products/:id', auth, wrap(async (req, res) => {
  await Product.deleteOne({ _id: req.params.id, store: req.store._id });
  res.json({ ok: true });
}));

// ---- Storefront (public): browse, search, filter, sort ----
r.get('/shop/:slug/products', wrap(async (req, res) => {
  const s = await storeBySlug(req.params.slug);
  const { q, category, min, max, sort } = req.query, f = { store: s._id };
  if (q) f.name = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (category) f.category = category;
  if (min || max) f.price = { ...(min && { $gte: +min }), ...(max && { $lte: +max }) };
  const order = sort === 'price_asc' ? { price: 1 } : sort === 'price_desc' ? { price: -1 } : { createdAt: -1 };
  res.json(await Product.find(f).sort(order));
}));

// ---- Orders ----
r.post('/shop/:slug/orders', wrap(async (req, res) => {
  const s = await storeBySlug(req.params.slug), { items, customer } = req.body;
  if (!items?.length) throw new Error('Your cart is empty');
  for (const k of ['name', 'phone', 'address', 'city', 'pincode']) if (!customer?.[k]) throw new Error(`Please enter your ${k}`);
  let total = 0; const lines = [];
  for (const i of items) {            // price & stock always come from the database, never the browser
    const p = await Product.findOne({ _id: i.product, store: s._id });
    const qty = Math.max(1, parseInt(i.qty) || 1);
    if (!p || p.stock < qty) throw new Error(`${p ? p.name : 'An item'} is out of stock`);
    lines.push({ product: p._id, name: p.name, price: p.price, qty, size: i.size }); total += p.price * qty;
  }
  for (const l of lines) await Product.updateOne({ _id: l.product }, { $inc: { stock: -l.qty } });
  res.status(201).json(await Order.create({ store: s._id, items: lines, customer, total }));
}));
r.get('/confirmation/:id', wrap(async (req, res) => res.json(await Order.findById(req.params.id).orFail(new Error('Order not found')))));
r.get('/orders', auth, wrap(async (req, res) => res.json(await Order.find({ store: req.store._id }).sort({ createdAt: -1 }))));
r.patch('/orders/:id/status', auth, wrap(async (req, res) => {
  const o = await Order.findOne({ _id: req.params.id, store: req.store._id });
  if (!o) throw new Error('Order not found');
  if (req.body.status === 'Cancelled' && o.status !== 'Cancelled')   // put stock back
    for (const i of o.items) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } });
  o.status = req.body.status;
  res.json(await o.save());
}));

// ---- Analytics ----
r.get('/analytics', auth, wrap(async (req, res) => {
  const orders = await Order.find({ store: req.store._id, status: { $ne: 'Cancelled' } }).sort({ createdAt: 1 });
  const products = await Product.find({ store: req.store._id });
  const top = {}, byDay = {};
  orders.forEach(o => {
    o.items.forEach(i => top[i.name] = (top[i.name] || 0) + i.qty);
    const d = o.createdAt.toISOString().slice(0, 10); byDay[d] = (byDay[d] || 0) + o.total;
  });
  res.json({
    revenue: orders.reduce((a, o) => a + o.total, 0), orders: orders.length, products: products.length,
    lowStock: products.filter(p => p.stock <= 5).length,
    topProducts: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5), byDay
  });
}));

module.exports = r;
