require('dotenv').config();
const express = require('express');
const authRoutes = require('./routes/authRoutes');
const maidRoutes = require('./routes/maidRoutes');
const maidsRoutes = require('./routes/maidsRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({ message: 'Hello World!' });
});

app.use('/api', authRoutes);
app.use('/api/maid', maidRoutes);
app.use('/api/maids', maidsRoutes);
app.use('/api/bookings', bookingRoutes);

module.exports = app;