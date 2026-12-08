require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const sampleDoctors = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'General Medicine',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Cardiology',
    consultationFee: 900,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Kulkarni',
    specialization: 'Dermatology',
    consultationFee: 650,
    isAvailable: true,
  },
  {
    name: 'Dr. Sneha Iyer',
    specialization: 'Orthopedics',
    consultationFee: 800,
    isAvailable: false,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    // Upsert each sample doctor by name so re-running seed stays idempotent
    for (const docData of sampleDoctors) {
      await Doctor.findOneAndUpdate(
        { name: docData.name },
        docData,
        { upsert: true, new: true, runValidators: true }
      );
    }

    // Ensure demo doctor and patient accounts exist for quick testing
    const demoUsers = [
      {
        name: 'Dr. Aarav Mehta',
        email: 'doctor@medislot.com',
        passwordRaw: 'doctor123',
        phone: '9876543210',
        role: 'doctor',
      },
      {
        name: 'Ananya Sharma',
        email: 'patient@medislot.com',
        passwordRaw: 'patient123',
        phone: '9876543219',
        role: 'patient',
      },
    ];

    for (const demo of demoUsers) {
      const existing = await User.findOne({ email: demo.email });
      if (!existing) {
        const hashedPassword = await bcrypt.hash(demo.passwordRaw, 10);
        await User.create({
          name: demo.name,
          email: demo.email,
          password: hashedPassword,
          phone: demo.phone,
          role: demo.role,
        });
      }
    }

    const totalDoctors = await Doctor.countDocuments();
    console.log(`Seed complete: ${totalDoctors} doctors ready in database.`);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();

