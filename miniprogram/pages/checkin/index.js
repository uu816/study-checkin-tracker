function pad(n) {
  return n < 10 ? '0' + n : String(n);
}

function formatDateKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function getYesterdayKey() {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

Page({
  data: {
    taskId: '',
    task: null,
    checkinDates: [],
    streak: 0,
    todayChecked: false,
    loading: false,
  },

  onLoad(options) {
    const taskId = options.taskId || '';
    if (!taskId) {
      wx.showToast({ title: '缺少任务ID', icon: 'none' });
      return;
    }
    this.setData({ taskId });
    this.loadData(taskId);
  },

  loadData(taskId) {
    this.setData({ loading: true });
    Promise.all([
      wx.cloud.callFunction({
        name: 'studyCheckin',
        data: { type: 'getTaskList' },
      }),
      wx.cloud.callFunction({
        name: 'studyCheckin',
        data: { type: 'getCheckinList', taskId },
      }),
    ])
      .then(([taskRes, checkinRes]) => {
        const taskResult = taskRes.result || {};
        const checkinResult = checkinRes.result || {};

        let task = null;
        if (taskResult.success) {
          const tasks = taskResult.data || [];
          task = tasks.find((t) => t._id === taskId) || null;
        }

        let checkinDates = [];
        if (checkinResult.success) {
          const list = checkinResult.data || [];
          checkinDates = list.map((item) => formatDateKey(item.checkinDate));
        }

        const todayKey = getTodayKey();
        const todayChecked = checkinDates.includes(todayKey);
        const streak = this.calcStreak(checkinDates);

        this.setData({
          task,
          checkinDates,
          todayChecked,
          streak,
          loading: false,
        });
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '加载失败', icon: 'none' });
        this.setData({ loading: false });
      });
  },

  calcStreak(checkinDates) {
    const set = new Set(checkinDates);
    const todayKey = getTodayKey();
    let streak = 0;

    if (set.has(todayKey)) {
      streak = 1;
    }

    const now = new Date();
    for (let i = 1; i <= 365; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      if (set.has(key)) {
        streak += 1;
      } else {
        break;
      }
    }

    return streak;
  },

  onDoCheckin() {
    const { taskId, todayChecked } = this.data;
    if (todayChecked) return;

    wx.cloud
      .callFunction({
        name: 'studyCheckin',
        data: { type: 'doCheckin', taskId },
      })
      .then((res) => {
        const result = res.result || {};
        if (result.success) {
          wx.showToast({ title: '打卡成功', icon: 'success' });
          this.loadData(taskId);
        } else {
          wx.showToast({ title: result.msg || '打卡失败', icon: 'none' });
        }
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '打卡失败', icon: 'none' });
      });
  },
});
