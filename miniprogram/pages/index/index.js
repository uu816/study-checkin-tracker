Page({
  data: {
    tasks: [],
    loading: false,
  },

  onLoad() {
    this.loadTasks();
  },

  onShow() {
    this.loadTasks();
  },

  loadTasks() {
    this.setData({ loading: true });
    wx.cloud
      .callFunction({
        name: 'studyCheckin',
        data: { type: 'getTaskList' },
      })
      .then((res) => {
        const result = res.result || {};
        if (result.success) {
          this.setData({ tasks: result.data || [] });
        } else {
          wx.showToast({ title: result.msg || '获取失败', icon: 'none' });
        }
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '获取失败', icon: 'none' });
      })
      .finally(() => {
        this.setData({ loading: false });
      });
  },

  onAddTap() {
    wx.navigateTo({ url: '/pages/taskForm/index?mode=create' });
  },

  onTaskTap(e) {
    const taskId = e.detail && e.detail.taskId;
    if (taskId) {
      wx.navigateTo({ url: '/pages/checkin/index?taskId=' + taskId });
    }
  },

  onDeleteTask(e) {
    const task = e.detail && e.detail.task;
    if (!task || !task._id) return;
    wx.showModal({
      title: '确认删除',
      content: '删除后无法恢复，确定吗？',
      confirmColor: '#07c160',
      success: (res) => {
        if (res.confirm) {
          wx.cloud
            .callFunction({
              name: 'studyCheckin',
              data: { type: 'deleteTask', _id: task._id },
            })
            .then((res2) => {
              const result = res2.result || {};
              if (result.success) {
                wx.showToast({ title: '删除成功', icon: 'success' });
                this.loadTasks();
              } else {
                wx.showToast({ title: result.msg || '删除失败', icon: 'none' });
              }
            })
            .catch((err) => {
              wx.showToast({ title: err.message || '删除失败', icon: 'none' });
            });
        }
      },
    });
  },
});
