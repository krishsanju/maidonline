const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) {
    return res.sendStatus(401); // Unauthorized
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.sendStatus(403); // Forbidden
    }
    req.user = user;
    next();
  });
};

const isMaid = (req, res, next) => {
  if (req.user.role !== 'maid') {
    return res.status(403).json({ message: 'Access forbidden. Maids only.' });
  }
  next();
};

const isCustomer = (req, res, next) => {
  if (req.user.role !== 'customer') {
    return res.status(403).json({ message: 'Access forbidden. Customers only.' });
  }
  next();
};

module.exports = {
  authenticateToken,
  isMaid,
  isCustomer,
};