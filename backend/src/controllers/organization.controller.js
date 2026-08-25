const prisma = require('../db/prisma');
const AppError = require('../utils/AppError');

async function getMyOrganization(req, res) {
  const organization = await prisma.organization.findUnique({
    where: { id: req.user.organizationId },
    include: { _count: { select: { users: true } } },
  });

  if (!organization) {
    throw new AppError(404, 'Organization not found');
  }

  res.json({
    organization: {
      id: organization.id,
      name: organization.name,
      createdAt: organization.createdAt,
      memberCount: organization._count.users,
    },
  });
}

module.exports = { getMyOrganization };
