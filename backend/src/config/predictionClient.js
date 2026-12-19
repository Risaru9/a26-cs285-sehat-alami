import axios from 'axios';

const predictionClient = axios.create({
  baseURL: process.env.PREDICTION_SERVICE_URL || process.env.AI_SERVICE_URL,
  timeout: Number(process.env.PREDICTION_TIMEOUT || 30000),
  headers: {
    'Content-Type': 'application/json',
    ...(process.env.PREDICTION_API_KEY ? {'X-API-Key': process.env.PREDICTION_API_KEY} : {}),
  },
});

export default predictionClient;