const router = require('express').Router();
const controller = require('../controllers/leave.controller');
const validator = require('../validators/leave.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate);

router.post('/', validator.apply, validate, controller.apply);
router.get('/', authorize('admin', 'manager'), validator.list, validate, controller.list);
router.get('/me', validator.myList, validate, controller.myLeaves);
router.get('/balance', validator.balance, validate, controller.balance);
router.get('/:id', validator.idParam, validate, controller.getById);
router.patch('/:id/cancel', validator.idParam, validate, controller.cancel);
router.patch('/:id/review', authorize('admin', 'manager'), validator.review, validate, controller.review);

module.exports = router;
