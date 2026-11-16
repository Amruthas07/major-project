// PregNutri AI - Meal Reminder & Push Notification Service Worker
self.addEventListener('install', function(event) {
  self.skipWaiting();
});

self.addEventListener('activate', function(event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', function(event) {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: 'PregNutri AI Meal Reminder', body: event.data ? event.data.text() : 'Time for your pregnancy nutrition meal!' };
  }

  const options = {
    body: data.body || 'Time for your nutritious meal!',
    icon: '/assets/aistudio/image_d414d922.png',
    badge: '/assets/aistudio/image_d414d922.png',
    tag: data.tag || 'meal-reminder',
    renotify: true,
    data: {
      url: data.url || '/',
      mealId: data.mealId,
      mealType: data.mealType,
      scheduledTime: data.scheduledTime
    },
    actions: [
      { action: 'upload', title: 'Upload Meal' },
      { action: 'mark_eaten', title: 'Mark as Eaten' },
      { action: 'snooze', title: 'Remind Later (+30m)' },
      { action: 'skip', title: 'Skip Meal' }
    ]
  };

  event.waitUntil(self.registration.showNotification(data.title || 'PregNutri Meal Reminder', options));
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  const action = event.action;
  const data = event.notification.data || {};

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url && 'focus' in client) {
          client.postMessage({
            type: 'MEAL_NOTIFICATION_ACTION',
            action: action,
            mealId: data.mealId,
            mealType: data.mealType
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(data.url || '/');
      }
    })
  );
});
