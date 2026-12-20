const { Router } = require('express');
const { asyncHandler } = require('../middleware/errorMiddleware');
const authMiddleware = require('../middleware/authMiddleware');
const c = require('../controllers/reservationController');

const router = Router();

router.use(authMiddleware);

router.get('/', asyncHandler(c.index));
router.get('/units/:unitId/availability', asyncHandler(c.availability));
router.patch('/:id/extend', asyncHandler(c.extend));
router.get('/:id/quotation', asyncHandler(c.quotation));
router.get('/:id/contract', asyncHandler(c.contract));
router.get('/:id', asyncHandler(c.show));
router.post('/', asyncHandler(c.store));
router.patch('/:id/status', asyncHandler(c.updateStatus));

module.exports = router;
