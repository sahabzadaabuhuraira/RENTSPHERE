const { Router } = require('express');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { photos } = require('../middleware/upload');
const c = require('../controllers/handoverBillingController');

const r = Router();

r.get('/qr/:qrCodeId', asyncHandler(c.qrLookup));
r.post('/handover', photos.array('photos', 10), asyncHandler(c.handover));
r.post('/returns', photos.array('photos', 10), asyncHandler(c.returnUnit));
r.get('/returns/:id/comparison', asyncHandler(c.comparison));
r.post('/returns/:returnId/damages', asyncHandler(c.damageAssessment));
r.post('/damages/:id/approve', asyncHandler(c.approve));
r.post('/payments', asyncHandler(c.payment));
r.get('/customers/:customerId/ledger', asyncHandler(c.ledger));
r.get('/invoices/:id', asyncHandler(c.invoice));

module.exports = r;
