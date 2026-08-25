const authService = require('../services/auth.service');
const prisma = require('../db/prisma');
const AppError = require('../utils/AppError');

function toUserResponse(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    organizationId: user.organizationId,
    organization: { id: user.organization.id, name: user.organization.name },
  };
}

async function register(req, res) {
  const { user, token } = await authService.registerUser(req.body);
  res.status(201).json({ user: toUserResponse(user), token });
}

async function login(req, res) {
  const { user, token } = await authService.loginUser(req.body);
  res.json({ user: toUserResponse(user), token });
}

async function me(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { organization: true },
  });

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  res.json({ user: toUserResponse(user) });
}

module.exports = { register, login, me };
