function pad(n) {
  return n < 10 ? '0' + n : String(n);
}

function formatDateKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function getLast7Days() {
  const days = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    days.push({
      date: d,
      key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      count: 0,
    });
  }
  return days;
}

Page({
  data: {
    totalTasks: 0,
    totalCheckins: 0,
    longestStreak: 0,
    chartData: [],
    maxCount: 1,
    loading: false,
  },

  onLoad() {
    this.loadStats();
  },

  onShow() {
    this.loadStats();
  },

  loadStats() {
    this.setData({ loading: true });

    wx.cloud
      .callFunction({
        name: 'studyCheckin',
        data: { type: 'getStats' },
      })
      .then((res) => {
        const result = res.result || {};
        if (result.success) {
          const data = result.data || {};
          this.setData({
            totalTasks: data.totalTasks || 0,
            totalCheckins: data.totalCheckins || 0,
            longestStreak: data.longestStreak || 0,
          });
        }
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '获取统计失败', icon: 'none' });
      });

    this.loadChartData()
      .then((chartData) => {
        const maxCount = Math.max(1, ...chartData.map((d) => d.count));
        this.setData({ chartData, maxCount, loading: false });
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '获取趋势失败', icon: 'none' });
        this.setData({ loading: false });
      });
  },

  async loadChartData() {
    const chartDays = getLast7Days();
    const dayMap = new Map(chartDays.map((d) => [d.key, d]));

    const taskRes = await wx.cloud.callFunction({
      name: 'studyCheckin',
      data: { type: 'getTaskList' },
    });
    const taskResult = taskRes.result || {};
    const tasks = taskResult.success ? taskResult.data || [] : [];

    if (tasks.length === 0) {
      return chartDays;
    }

    const promises = tasks.map((t) =>
      wx.cloud.callFunction({
        name: 'studyCheckin',
        data: { type: 'getCheckinList', taskId: t._id },
      })
    );

    const results = await Promise.all(promises);
    results.forEach((res) => {
      const result = res.result || {};
      if (result.success) {
        const list = result.data || [];
        list.forEach((item) => {
          const key = formatDateKey(item.checkinDate);
          if (dayMap.has(key)) {
            dayMap.get(key).count += 1;
          }
        });
      }
    });

    return chartDays;
  },
});
