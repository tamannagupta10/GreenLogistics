// backend/server.js

const express = require('express');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const RouteModel = require('./models/RouteModel');

dotenv.config();


const app = express();


app.use(express.json());


app.get('/api/test', (req, res) => {
  res.status(200).json({ message: 'Green Logistics backend is running and DB is connected!' });
});

app.post('/api/routes', async (req, res) => {
  try {
    const { startLocation, endLocation, distance } = req.body;
    
    const newRoute = await RouteModel.create({
      startLocation,
      endLocation,
      distance
    });

    res.status(201).json(newRoute);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

const PORT = process.env.PORT;

app.listen(PORT, async () => {

  await connectDB();

  console.log(`Server running on port ${PORT}`);
});