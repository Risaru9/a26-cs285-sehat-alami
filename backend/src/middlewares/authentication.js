import jwt from 'jsonwebtoken';

const authentication = (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'failed',
        message: 'Token autentikasi diperlukan',
      });
    }

    const token = authorization.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      status: 'failed',
      message: 'Token tidak valid atau sudah kedaluwarsa',
    });
  }
};

export default authentication;