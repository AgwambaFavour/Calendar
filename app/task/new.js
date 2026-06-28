import { useLocalSearchParams, router } from 'expo-router';
import { Alert } from 'react-native';
import * as Crypto from 'expo-crypto';

import TaskForm from '../../components/TaskForm';
import { insertTask } from '../../utils/database';
import { scheduleReminder } from '../../utils/notifications';
import { toDateKey } from '../../utils/recurrence';

export default function NewTaskScreen() {
  const params = useLocalSearchParams();
  const date = params.date ?? toDateKey(new Date());

  async function handleSubmit(values) {
    const id = Crypto.randomUUID();

    const task = {
      id,
      date,
      ...values,
    };

    // Schedule the reminder BEFORE saving, so we can store the
    // notification id alongside the task (needed to cancel it later
    // if the task is edited or deleted).
    const notificationId = await scheduleReminder(task, date);

    await insertTask({ ...task, notificationId });

    router.back();
  }

  return (
    <TaskForm onSubmit={handleSubmit} submitLabel="Add Task" />
  );
}
