const notFoundHandler = (req, res) => {
  return res.status(404).json({
    status: 'failed',
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`,
    error: {
      code: 'NOT_FOUND',
    },
  });
};

export default notFoundHandler;