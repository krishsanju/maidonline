const db = require('../db/connection');

const createBooking = async (req, res) => {
  const { maid_id } = req.body;
  const customer_id = req.user.id;

  if (!maid_id) {
    return res.status(400).json({ message: 'maid_id is required.' });
  }

  try {
    const maid = await db('users').where({ id: maid_id, role: 'maid' }).first();
    if (!maid) {
      return res.status(404).json({ message: 'Maid not found.' });
    }

    const [bookingId] = await db('bookings').insert({
      customer_id,
      maid_id,
      job_status: 'pending',
    }).returning('id');

    const newBooking = await db('bookings').where({ id: typeof bookingId === 'object' ? bookingId.id : bookingId }).first();

    res.status(201).json(newBooking);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const respondToBooking = async (req, res) => {
  const { id: bookingId } = req.params;
  const { status } = req.body;
  const maidId = req.user.id;

  if (!status || !['accepted', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status provided. Must be "accepted" or "rejected".' });
  }

  try {
    const booking = await db('bookings').where({ id: bookingId }).first();

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    if (booking.maid_id !== maidId) {
      return res.status(403).json({ message: 'You are not authorized to respond to this booking.' });
    }

    if (booking.job_status !== 'pending') {
      return res.status(400).json({ message: `Booking has already been ${booking.job_status}.` });
    }

    await db('bookings').where({ id: bookingId }).update({ job_status: status });

    const updatedBooking = await db('bookings').where({ id: bookingId }).first();

    res.status(200).json(updatedBooking);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const startJob = async (req, res) => {
  const { id: bookingId } = req.params;
  const userId = req.user.id;

  try {
    const booking = await db('bookings').where({ id: bookingId }).first();

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    if (booking.customer_id !== userId && booking.maid_id !== userId) {
      return res.status(403).json({ message: 'You are not authorized to start this job.' });
    }

    if (booking.job_status !== 'accepted') {
      return res.status(400).json({ message: `Job cannot be started. Current status is "${booking.job_status}".` });
    }

    await db('bookings').where({ id: bookingId }).update({
      job_status: 'active',
      start_time: new Date(),
    });

    const updatedBooking = await db('bookings').where({ id: bookingId }).first();
    res.status(200).json(updatedBooking);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const endJob = async (req, res) => {
  const { id: bookingId } = req.params;
  const userId = req.user.id;

  try {
    const booking = await db('bookings').where({ id: bookingId }).first();

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    if (booking.customer_id !== userId && booking.maid_id !== userId) {
      return res.status(403).json({ message: 'You are not authorized to end this job.' });
    }

    if (booking.job_status !== 'active') {
      return res.status(400).json({ message: `Job cannot be ended. Current status is "${booking.job_status}".` });
    }

    await db('bookings').where({ id: bookingId }).update({
      job_status: 'completed',
      end_time: new Date(),
    });

    const updatedBooking = await db('bookings').where({ id: bookingId }).first();
    res.status(200).json(updatedBooking);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const getBookingById = async (req, res) => {
  const { id: bookingId } = req.params;
  const userId = req.user.id;

  try {
    const booking = await db('bookings').where({ id: bookingId }).first();

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    if (booking.customer_id !== userId && booking.maid_id !== userId) {
      return res.status(403).json({ message: 'You are not authorized to view this booking.' });
    }

    const responseBooking = { ...booking };

    if (responseBooking.job_status === 'completed' && responseBooking.start_time && responseBooking.end_time) {
      const hourlyRate = parseFloat(process.env.HOURLY_RATE || '20');
      const startTime = new Date(responseBooking.start_time);
      const endTime = new Date(responseBooking.end_time);
      const durationMs = endTime.getTime() - startTime.getTime();
      
      if (durationMs > 0) {
        const durationHours = durationMs / (1000 * 60 * 60);
        const totalCost = durationHours * hourlyRate;
        responseBooking.total_cost = parseFloat(totalCost.toFixed(2));
      } else {
        responseBooking.total_cost = 0;
      }
    }

    res.status(200).json(responseBooking);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

module.exports = {
  createBooking,
  respondToBooking,
  startJob,
  endJob,
  getBookingById,
};