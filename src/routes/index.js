const router = require('express').Router();

router.get('/health', (req, res) => res.json({ success: true, message: 'API is running' }));
router.use('/auth', require('./auth.routes'));
router.use('/employees', require('./employee.routes'));
router.use('/attendance', require('./attendance.routes'));
router.use('/leaves', require('./leave.routes'));

module.exports = router;
