import { db } from '../config/db.ts';
import { INotification } from '../models/schemas.ts';

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  category: INotification['category'];
  link?: string;
}): Promise<INotification> {
  return db.notifications.create({
    userId: params.userId,
    title: params.title,
    message: params.message,
    category: params.category,
    read: false,
    link: params.link || '',
  });
}

export async function notifyStaff(params: {
  title: string;
  message: string;
  category: INotification['category'];
  link?: string;
}): Promise<void> {
  const admins = await db.users.find({ role: { $in: ['admin', 'organizer'] } });
  await Promise.all(
    admins.map((u) =>
      createNotification({
        userId: u._id,
        title: params.title,
        message: params.message,
        category: params.category,
        link: params.link,
      })
    )
  );
}
