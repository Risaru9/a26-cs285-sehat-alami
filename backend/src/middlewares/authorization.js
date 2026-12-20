const authorization = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'failed',
        message: 'Kamu tidak memiliki hak akses untuk fitur ini',
      });
    }

    next();
  };
};

export default authorization;