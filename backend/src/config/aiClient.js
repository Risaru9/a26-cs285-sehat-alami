import axios from 'axios';

const aiClient = axios.create({
  baseURL: process.env.AI_SERVICE_URL,
  timeout: Number(process.env.AI_TIMEOUT || 90000),
  maxRedirects: 0,
  headers: {
    'Content-Type': 'application/json',
    ...(process.env.AI_SERVICE_API_KEY ? {'X-API-Key': process.env.AI_SERVICE_API_KEY} : {}),
  },
});

export default aiClient;
