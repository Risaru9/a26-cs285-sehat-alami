import express from 'express';
import dashboardController from '../controllers/dashboardController.js';
import authentication from '../middlewares/authentication.js';
import authorization from '../middlewares/authorization.js';

const router = express.Router();

router.use(authentication);
router.use(authorization('admin', 'owner'));

router.get('/summary', dashboardController.getSummary.bind(dashboardController));

export default router;
