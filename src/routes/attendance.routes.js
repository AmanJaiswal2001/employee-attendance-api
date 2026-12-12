const router = require('express').Router();
const controller = require('../controllers/attendance.controller');
const validator = require('../validators/attendance.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate);

router.post('/check-in', validator.notes, validate, controller.checkIn);
router.post('/check-out', validator.notes, validate, controller.checkOut);
router.get('/today', controller.today);
router.get('/me', validator.myList, validate, controller.myAttendance);
router.get('/', authorize('admin', 'manager'), validator.list, validate, controller.list);

module.exports = router;
