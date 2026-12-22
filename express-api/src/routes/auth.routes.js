const express = require('express');
const authController = require('../controllers/auth.controller');
const { validateRegister, validateLogin } = require('../middlewares/validate');
const { authenticateToken } = require('../middlewares/auth');

const router = express.Router();

router.post('/register', validateRegister, authController.register);
router.post('/login', validateLogin, authController.login);
router.post('/refresh', authController.refresh);
router.get('/me', authenticateToken, authController.getMe);
router.delete('/me', authenticateToken, authController.deleteMe);

module.exports = router;
