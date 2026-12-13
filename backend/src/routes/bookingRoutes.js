import express from 'express';
import bookingController from '../controllers/bookingController.js';
import authentication from '../middlewares/authentication.js';
import authorization from '../middlewares/authorization.js';
import validateData from '../middlewares/validateData.js';
import {
  createBookingSchema,
  updateBookingSchema,
  updateBookingStatusSchema,
  updateAttendanceStatusSchema,
} from '../validators/bookingValidator.js';

const router = express.Router();

router.use(authentication);
router.use(authorization('admin'));

router.get('/', bookingController.getAllBookings.bind(bookingController));
router.get('/:id', bookingController.getBookingById.bind(bookingController));
router.put('/:id/reschedule', validateData(updateBookingSchema), bookingController.updateBooking.bind(bookingController));
router.post('/', validateData(createBookingSchema), bookingController.createBooking.bind(bookingController));
router.patch('/:id/status', validateData(updateBookingStatusSchema), bookingController.updateBookingStatus.bind(bookingController));
router.patch('/:id/attendance', validateData(updateAttendanceStatusSchema), bookingController.updateAttendanceStatus.bind(bookingController));

export default router;