const router = require('express').Router();
const controller = require('../controllers/employee.controller');
const validator = require('../validators/employee.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate); // every employee route needs a logged-in user

router
  .route('/')
  .post(authorize('admin'), validator.create, validate, controller.create)
  .get(authorize('admin', 'manager'), validator.list, validate, controller.list);

router
  .route('/:id')
  .get(validator.idParam, validate, controller.getById) // access checked in the service
  .put(authorize('admin'), validator.update, validate, controller.update)
  .delete(authorize('admin'), validator.idParam, validate, controller.remove);

module.exports = router;
