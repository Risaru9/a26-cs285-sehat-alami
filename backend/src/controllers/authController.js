import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import authModel from '../models/authModel.js';

class authController {
  async login(req, res) {
    try {
      const { username, password } = req.body;

      const user = await authModel.getUserByUsername(username);

      if (!user || !user.is_active) {
        return res.status(401).json({
          status: 'failed',
          message: 'Username atau password salah',
        });
      }

      const passwordMatch = await bcrypt.compare(
        password,
        user.password
      );

      if (!passwordMatch) {
        return res.status(401).json({
          status: 'failed',
          message: 'Username atau password salah',
        });
      }

      const accessToken = jwt.sign(
        {
          id: user.id,
          role: user.role,
        },
        process.env.JWT_SECRET,
        {
          expiresIn: process.env.JWT_EXPIRES_IN || '1d',
        }
      );

      return res.status(200).json({
        status: 'success',
        message: 'Login berhasil',
        data: {
          accessToken,
          user: {
            id: user.id,
            name: user.name,
            username: user.username,
            role: user.role,
          },
        },
      });
    } catch (error) {
      console.error('Login error:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }
}

export default new authController();