import { cookies } from 'next/headers';
import { prisma } from './prisma';

export async function getAdminSession() {
  const cookieStore = await cookies();
  const adminSession = cookieStore.get('admin_session');

  if (!adminSession?.value) {
    return null;
  }

  const admin = await prisma.admin.findUnique({
    where: { id: adminSession.value },
    select: {
      id: true,
      username: true,
    },
  });

  return admin;
}

export async function requireAdmin() {
  const admin = await getAdminSession();

  if (!admin) {
    return null;
  }

  return admin;
}
