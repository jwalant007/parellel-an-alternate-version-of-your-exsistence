import {
  AppNotification,
  PhoneMessage,
  ScheduledMessage,
  SocialPost,
} from '../types/game';

let phoneIdCounter = 0;

export function createNotification(
  title: string,
  body: string,
  category: AppNotification['category'],
  day: number,
  hour: number,
): AppNotification {
  phoneIdCounter += 1;
  return {
    id: `notif_${day}_${phoneIdCounter}_${Date.now().toString(36)}`,
    title,
    body,
    category,
    day,
    hour,
    read: false,
  };
}

export function createPhoneMessage(
  threadNpcId: string,
  sender: PhoneMessage['sender'],
  text: string,
  day: number,
  hour: number,
  read = sender === 'player',
  replyOptions?: PhoneMessage['replyOptions'],
): PhoneMessage {
  phoneIdCounter += 1;
  return {
    id: `msg_${day}_${phoneIdCounter}_${Date.now().toString(36)}`,
    threadNpcId,
    sender,
    text,
    day,
    hour,
    read,
    replyOptions,
  };
}

export function flushScheduledMessages(
  scheduled: ScheduledMessage[],
  currentDay: number,
  currentHour: number,
  npcNameMap: Record<string, string>,
): {
  remaining: ScheduledMessage[];
  delivered: PhoneMessage[];
  notifications: AppNotification[];
} {
  const remaining: ScheduledMessage[] = [];
  const delivered: PhoneMessage[] = [];
  const notifications: AppNotification[] = [];

  for (const item of scheduled) {
    if (item.deliverDay <= currentDay) {
      delivered.push(
        createPhoneMessage(item.senderId, 'npc', item.text, currentDay, currentHour, false),
      );
      notifications.push(
        createNotification(
          `Message from ${npcNameMap[item.senderId] ?? 'Friend'}`,
          item.text,
          'message',
          currentDay,
          currentHour,
        ),
      );
    } else {
      remaining.push(item);
    }
  }

  return { remaining, delivered, notifications };
}

export function createPlayerSocialPost(
  playerName: string,
  caption: string,
  imageMood: string,
  day: number,
): SocialPost {
  phoneIdCounter += 1;
  const handle = '@' + playerName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
  return {
    id: `post_${day}_${phoneIdCounter}`,
    authorId: 'player',
    authorName: playerName,
    handle: handle || '@player',
    caption,
    imageMood,
    day,
    likes: 4 + (day % 9),
    likedByPlayer: false,
    comments: [],
  };
}

export function getUnreadCount(
  messages: PhoneMessage[],
  notifications: AppNotification[],
): { unreadMessages: number; unreadNotifications: number; total: number } {
  const unreadMessages = messages.filter((m) => m.sender === 'npc' && !m.read).length;
  const unreadNotifications = notifications.filter((n) => !n.read).length;
  return { unreadMessages, unreadNotifications, total: unreadMessages + unreadNotifications };
}
