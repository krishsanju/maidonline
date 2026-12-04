const db = require('../db/connection');

const updateProfile = async (req, res) => {
  const { id } = req.user;
  const { name, bio } = req.body;

  if (!name && !bio) {
    return res.status(400).json({ message: 'At least one field (name, bio) must be provided.' });
  }

  try {
    await db.transaction(async (trx) => {
      if (name) {
        await trx('users').where({ id }).update({ name });
      }
      if (bio || bio === '') {
        await trx('maids_profile').where({ user_id: id }).update({ bio });
      }
    });

    const updatedUser = await db('users').where({ id }).first();
    const updatedProfile = await db('maids_profile').where({ user_id: id }).first();

    res.status(200).json({
      message: 'Profile updated successfully.',
      profile: {
        name: updatedUser.name,
        email: updatedUser.email,
        bio: updatedProfile.bio,
        availability_status: updatedProfile.availability_status,
        location: updatedProfile.location
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const updateAvailability = async (req, res) => {
  const { id } = req.user;
  const { availability_status } = req.body;

  if (!availability_status || !['available', 'unavailable'].includes(availability_status)) {
    return res.status(400).json({ message: 'Invalid availability status provided. Must be "available" or "unavailable".' });
  }

  try {
    await db('maids_profile').where({ user_id: id }).update({ availability_status });
    res.status(200).json({ message: 'Availability updated successfully.', availability_status });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

const updateLocation = async (req, res) => {
  const { id } = req.user;
  const { location } = req.body;

  if (!location) {
    return res.status(400).json({ message: 'Location is required.' });
  }
  
  // Basic validation for "lat,lon" format
  if (typeof location !== 'string' || !/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(location)) {
      return res.status(400).json({ message: 'Invalid location format. Expected "latitude,longitude".' });
  }

  try {
    await db('maids_profile').where({ user_id: id }).update({ location });
    res.status(200).json({ message: 'Location updated successfully.', location });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Helper function for distance calculation (Haversine formula)
const getDistanceInKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
};

const deg2rad = (deg) => {
  return deg * (Math.PI / 180);
};

const searchAvailableMaids = async (req, res) => {
  const { lat, lon } = req.query;

  if (!lat || !lon) {
    return res.status(400).json({ message: 'Latitude (lat) and Longitude (lon) are required.' });
  }

  const userLat = parseFloat(lat);
  const userLon = parseFloat(lon);

  if (isNaN(userLat) || isNaN(userLon)) {
    return res.status(400).json({ message: 'Invalid latitude or longitude format.' });
  }

  try {
    const availableMaids = await db('maids_profile')
      .join('users', 'maids_profile.user_id', '=', 'users.id')
      .where('maids_profile.availability_status', 'available')
      .whereNotNull('maids_profile.location')
      .select(
        'users.id',
        'users.name',
        'users.email',
        'maids_profile.bio',
        'maids_profile.location'
      );

    const maidsWithDistance = availableMaids.map(maid => {
      const [maidLat, maidLon] = maid.location.split(',').map(Number);
      if (isNaN(maidLat) || isNaN(maidLon)) {
        return null;
      }
      const distance = getDistanceInKm(userLat, userLon, maidLat, maidLon);
      return {
        id: maid.id,
        name: maid.name,
        email: maid.email,
        bio: maid.bio,
        location: maid.location,
        distance: distance, // distance in km
      };
    }).filter(maid => maid !== null);

    maidsWithDistance.sort((a, b) => a.distance - b.distance);

    res.status(200).json(maidsWithDistance);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

module.exports = {
  updateProfile,
  updateAvailability,
  updateLocation,
  searchAvailableMaids,
};