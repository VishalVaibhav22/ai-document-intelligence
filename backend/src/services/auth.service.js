const bcrypt = require('bcryptjs');
const prisma = require('../db/prisma');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/jwt');

const SALT_ROUNDS = 10;

// Registration creates a new organization and its first user together.
async function registerUser({ organizationName, name, email, password }) {
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new AppError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.$transaction(async (tx) => {
    const organization = await tx.organization.create({
      data: { name: organizationName },
    });

    return tx.user.create({
      data: {
        name,
        email,
        passwordHash,
        organizationId: organization.id,
      },
      include: { organization: true },
    });
  });

  const token = signToken({ userId: user.id, organizationId: user.organizationId });

  return { user, token };
}

async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { organization: true },
  });

  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = signToken({ userId: user.id, organizationId: user.organizationId });

  return { user, token };
}

module.exports = { registerUser, loginUser };
