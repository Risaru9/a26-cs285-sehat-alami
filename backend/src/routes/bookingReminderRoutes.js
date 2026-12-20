import express from 'express';
import bookingReminderController from '../controllers/bookingReminderController.js';
import authentication from '../middlewares/authentication.js';
import authorization from '../middlewares/authorization.js';

const router = express.Router();

router.use(authentication);
router.use(authorization('admin'));

router.get('/upcoming', bookingReminderController.getUpcomingReminders.bind(bookingReminderController));

export default router;