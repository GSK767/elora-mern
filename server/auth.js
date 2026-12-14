const jwt = require('jsonwebtoken');
const { Store } = require('./models');
// Protects seller routes and attaches the seller's store as req.store
module.exports = async (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    req.store = await Store.findOne({ owner: id });
    if (!req.store) return res.status(401).json({ message: 'Store not found' });
    next();
  } catch { res.status(401).json({ message: 'Please log in again' }); }
};
