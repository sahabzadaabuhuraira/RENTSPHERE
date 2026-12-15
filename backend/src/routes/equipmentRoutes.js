const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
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

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `equip-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed.'));
  },
});

const staffRoles = ['admin', 'manager', 'rental_staff'];

// Categories
router.get('/categories', getCategories);
router.post('/categories', authMiddleware, roleMiddleware(...staffRoles), createCategory);

// Equipment Catalog
router.get('/equipment', getAllEquipment);
router.get('/equipment/:id', getEquipmentById);
router.post('/equipment', authMiddleware, roleMiddleware(...staffRoles), createEquipment);
router.put('/equipment/:id', authMiddleware, roleMiddleware(...staffRoles), updateEquipment);
router.delete('/equipment/:id', authMiddleware, roleMiddleware('admin', 'manager'), deleteEquipment);

// Photos
router.post(
  '/equipment/:id/photos',
  authMiddleware,
  roleMiddleware(...staffRoles),
  upload.single('photo'),
  uploadEquipmentPhoto
);

// Individual Units
router.get('/equipment/:id/units', getUnitsByEquipment);
router.post('/equipment/:id/units', authMiddleware, roleMiddleware(...staffRoles), createUnit);
router.patch('/units/:unitId/status', authMiddleware, roleMiddleware('admin', 'manager', 'rental_staff', 'technician'), updateUnitStatus);

module.exports = router;
