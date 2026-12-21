const express = require('express');
const multer = require('multer');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { upload } = require('../config/pixelvault'); // memoryStorage upload instance
const {
  getCategories,
  createCategory,
  getAllEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  uploadEquipmentPhoto,
  getUnitsByEquipment,
  createUnit,
  updateUnitStatus,
} = require('../controllers/equipmentController');

// Keep image-only validation & 5MB limit on top of memoryStorage
const photoUpload = multer({
  storage: upload.storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed.'));
  },
});

const staffRoles = ['admin', 'manager', 'rental_staff'];

router.get('/categories', getCategories);
router.post('/categories', authMiddleware, roleMiddleware(...staffRoles), createCategory);

router.get('/equipment', getAllEquipment);
router.get('/equipment/:id', getEquipmentById);
router.post('/equipment', authMiddleware, roleMiddleware(...staffRoles), createEquipment);
router.put('/equipment/:id', authMiddleware, roleMiddleware(...staffRoles), updateEquipment);
router.delete('/equipment/:id', authMiddleware, roleMiddleware('admin', 'manager'), deleteEquipment);

router.post(
  '/equipment/:id/photos',
  authMiddleware,
  roleMiddleware(...staffRoles),
  photoUpload.single('photo'),
  uploadEquipmentPhoto
);

router.get('/equipment/:id/units', getUnitsByEquipment);
router.post('/equipment/:id/units', authMiddleware, roleMiddleware(...staffRoles), createUnit);
router.patch(
  '/units/:unitId/status',
  authMiddleware,
  roleMiddleware('admin', 'manager', 'rental_staff', 'technician'),
  updateUnitStatus
);

module.exports = router;
