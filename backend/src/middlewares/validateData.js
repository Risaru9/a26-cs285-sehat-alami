const validateData = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        status: 'failed',
        message: 'Data yang dikirim tidak valid',
        errors: error.details.map((detail) => detail.message),
      });
    }

    req.body = value;
    next();
  };
};

export default validateData;