const mongoose = require('mongoose');

/**
 * Connect to MongoDB using Mongoose ODM.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error(
      'MONGO_URI environment variable is not defined. Please configure server/.env using server/.env.example.'
    );
  }

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`MongoDB connected: ${conn.connection.host} (${conn.connection.name})`);
  return conn;
};

module.exports = connectDB;
