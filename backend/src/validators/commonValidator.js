import Joi from 'joi';

const maxBigInt = '9223372036854775807';

export const isPositiveBigIntId = (value) =>
  typeof value === 'string' &&
  /^[1-9]\d*$/.test(value) &&
  value.length <= maxBigInt.length &&
  (value.length < maxBigInt.length || value <= maxBigInt);

export const positiveBigIntIdSchema = Joi.string()
  .custom((value, helpers) =>
    isPositiveBigIntId(value) ? value : helpers.error('string.invalidId')
  )
  .messages({
    'string.invalidId': 'ID harus berupa bilangan bulat positif dalam batas BIGINT',
  });

export const databaseIdSchema = Joi.any()
  .custom((value, helpers) => {
    if (
      typeof value === 'number' &&
      Number.isSafeInteger(value) &&
      value > 0
    ) {
      return value;
    }

    if (isPositiveBigIntId(value)) {
      return value;
    }

    return helpers.error('any.invalid');
  })
  .messages({
    'any.invalid': 'ID harus berupa bilangan bulat positif dalam batas BIGINT',
  });

export const dateOnlySchema = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom((value, helpers) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      value.startsWith('0000-') ||
      date.toISOString().slice(0, 10) !== value
    ) {
      return helpers.error('string.isoDate');
    }

    return value;
  })
  .messages({
    'string.pattern.base': 'Tanggal harus menggunakan format YYYY-MM-DD',
    'string.isoDate': 'Tanggal tidak valid',
  });
