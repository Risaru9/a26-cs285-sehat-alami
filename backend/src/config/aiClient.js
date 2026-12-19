import axios from 'axios';

const aiClient = axios.create({
  baseURL: process.env.AI_SERVICE_URL,
  timeout: Number(process.env.AI_TIMEOUT || 90000),
  headers: {
    'Content-Type': 'application/json',
  },
});

export default aiClient;