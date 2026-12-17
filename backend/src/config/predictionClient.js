import axios from 'axios';

const predictionClient = axios.create({
  baseURL: process.env.AI_SERVICE_URL,
  timeout: Number(process.env.PREDICTION_TIMEOUT || 30000),
  headers: {
    'Content-Type': 'application/json',
  },
});

export default predictionClient;