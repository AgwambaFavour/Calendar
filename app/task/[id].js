import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';

import TaskForm from '../../components/TaskForm';
import { getTaskById, updateTask, deleteTask } from '../../utils/database';
import { cancelReminder, scheduleReminder } from '../../utils/notifications';
import { colors, spacing, typography } from '../../constants/theme';

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const found = await getTaskById(id);
      setTask(found);
      setLoading(false);
    }
    load();
  }, [id]);

  async function handleSubmit(values) {
    // Cancel the old scheduled reminder before creating a new one,
    // otherwise the task would end up with two competing reminders.
    await cancelReminder(task.notificationId);

    const updatedTask = { ...task, ...values };
    const notificationId = await scheduleReminder(updatedTask, task.date);

    await updateTask({ ...updatedTask, notificationId });

    router.back();
  }

  function confirmDelete() {
    Alert.alert(
      'Delete task',
      'This task and its reminder will be permanently removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await cancelReminder(task.notificationId);
            await deleteTask(task.id);
            router.back();
          },
        },
      ]
    );
  }

  if (loading || !task) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TaskForm
        initialValues={task}
        onSubmit={handleSubmit}
        submitLabel="Save Changes"
      />
      <Pressable style={styles.deleteButton} onPress={confirmDelete}>
        <Text style={styles.deleteButtonText}>Delete Task</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: typography.body.fontSize,
  },
  deleteButton: {
    margin: spacing.md,
    marginTop: 0,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: colors.danger,
    fontSize: typography.body.fontSize,
    fontWeight: '600',
  },
});
