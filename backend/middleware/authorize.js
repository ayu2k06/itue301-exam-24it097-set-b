// Role check. Must run after authGuard (needs req.user).
// Usage: router.patch('/:id', authGuard, authorize('doctor'), handler)
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied: this action requires role ${roles.join(' or ')}`,
      });
    }
    return next();
  };
}

module.exports = authorize;
