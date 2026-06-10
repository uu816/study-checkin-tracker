const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

function getTodayStart() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function pad(n) {
  return n < 10 ? '0' + n : String(n);
}

function formatDateKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

exports.main = async (event, context) => {
  const { type } = event;

  try {
    switch (type) {
      case 'createTask': {
        const { title, icon, color, targetDays, remindTime } = event;
        const res = await db.collection('tasks').add({
          data: {
            title,
            icon: icon || '',
            color: color || '',
            targetDays: targetDays || 0,
            remindTime: remindTime || '',
            createTime: db.serverDate(),
          },
        });
        return { success: true, data: { _id: res._id } };
      }

      case 'updateTask': {
        const { _id, title, icon, color, targetDays, remindTime } = event;
        const updateData = {};
        if (title !== undefined) updateData.title = title;
        if (icon !== undefined) updateData.icon = icon;
        if (color !== undefined) updateData.color = color;
        if (targetDays !== undefined) updateData.targetDays = targetDays;
        if (remindTime !== undefined) updateData.remindTime = remindTime;
        await db.collection('tasks').doc(_id).update({ data: updateData });
        return { success: true };
      }

      case 'deleteTask': {
        const { _id } = event;
        await db.collection('tasks').doc(_id).remove();
        await db.collection('checkins').where({ taskId: _id }).remove();
        return { success: true };
      }

      case 'getTaskList': {
        const { data } = await db.collection('tasks')
          .orderBy('createTime', 'desc')
          .get();
        return { success: true, data };
      }

      case 'doCheckin': {
        const { taskId, note } = event;
        const todayStart = getTodayStart();
        const exist = await db.collection('checkins')
          .where({
            taskId,
            checkinDate: todayStart,
          })
          .get();
        if (exist.data.length > 0) {
          return { success: false, msg: '今日已打卡' };
        }
        const addRes = await db.collection('checkins').add({
          data: {
            taskId,
            note: note || '',
            checkinDate: todayStart,
            createTime: db.serverDate(),
          },
        });
        return { success: true, data: { _id: addRes._id } };
      }

      case 'getCheckinList': {
        const { taskId, startDate, endDate } = event;
        const where = { taskId };
        if (startDate || endDate) {
          where.checkinDate = {};
          if (startDate) where.checkinDate.gte = new Date(startDate);
          if (endDate) where.checkinDate.lte = new Date(endDate);
        }
        const { data } = await db.collection('checkins')
          .where(where)
          .orderBy('checkinDate', 'desc')
          .get();
        return { success: true, data };
      }

      case 'getStats': {
        const tasksRes = await db.collection('tasks').count();
        const totalTasks = tasksRes.total;

        const checkinsRes = await db.collection('checkins').count();
        const totalCheckins = checkinsRes.total;

        const { data: allCheckins } = await db.collection('checkins').get();
        const dateSet = new Set();
        allCheckins.forEach((item) => {
          dateSet.add(formatDateKey(item.checkinDate));
        });
        const sortedDates = Array.from(dateSet).sort();

        let longestStreak = 0;
        let currentStreak = 0;
        let prev = null;
        for (const dk of sortedDates) {
          if (prev) {
            const prevParts = prev.split('-').map(Number);
            const currParts = dk.split('-').map(Number);
            const prevDate = new Date(prevParts[0], prevParts[1], prevParts[2]);
            const currDate = new Date(currParts[0], currParts[1], currParts[2]);
            const diff = (currDate - prevDate) / (1000 * 60 * 60 * 24);
            if (diff === 1) {
              currentStreak += 1;
            } else {
              currentStreak = 1;
            }
          } else {
            currentStreak = 1;
          }
          if (currentStreak > longestStreak) {
            longestStreak = currentStreak;
          }
          prev = dk;
        }
        if (sortedDates.length === 0) {
          longestStreak = 0;
        } else if (longestStreak === 0) {
          longestStreak = 1;
        }

        return {
          success: true,
          data: { totalTasks, totalCheckins, longestStreak },
        };
      }

      default:
        return { success: false, msg: '未知操作类型' };
    }
  } catch (err) {
    return { success: false, msg: err.message || '操作失败' };
  }
};
