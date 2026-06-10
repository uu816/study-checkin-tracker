const ICON_LIST = ['📚', '✏️', '🏃', '🎸', '💻', '🧠', '🔤', '📝'];

Page({
  data: {
    mode: 'create',
    taskId: '',
    title: '',
    iconIndex: 0,
    iconList: ICON_LIST,
    targetDays: 21,
    remindTime: '08:00',
    loading: false,
  },

  onLoad(options) {
    const mode = options.mode || 'create';
    const taskId = options.taskId || '';
    this.setData({ mode, taskId });

    if (mode === 'edit' && taskId) {
      this.loadTask(taskId);
    }
  },

  loadTask(taskId) {
    wx.cloud
      .callFunction({
        name: 'studyCheckin',
        data: { type: 'getTaskList' },
      })
      .then((res) => {
        const result = res.result || {};
        if (result.success) {
          const tasks = result.data || [];
          const task = tasks.find((t) => t._id === taskId);
          if (task) {
            const iconIndex = ICON_LIST.indexOf(task.icon);
            this.setData({
              title: task.title || '',
              iconIndex: iconIndex >= 0 ? iconIndex : 0,
              targetDays: task.targetDays || 21,
              remindTime: task.remindTime || '08:00',
            });
          } else {
            wx.showToast({ title: '任务不存在', icon: 'none' });
          }
        }
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '获取失败', icon: 'none' });
      });
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value });
  },

  onIconChange(e) {
    this.setData({ iconIndex: parseInt(e.detail.value, 10) });
  },

  onTargetDaysChange(e) {
    this.setData({ targetDays: parseInt(e.detail.value, 10) });
  },

  onRemindTimeChange(e) {
    this.setData({ remindTime: e.detail.value });
  },

  onSubmit() {
    const { mode, taskId, title, iconIndex, targetDays, remindTime } = this.data;
    if (!title.trim()) {
      wx.showToast({ title: '请输入任务名称', icon: 'none' });
      return;
    }

    const payload = {
      title: title.trim(),
      icon: ICON_LIST[iconIndex],
      targetDays,
      remindTime,
    };

    if (mode === 'edit') {
      payload._id = taskId;
    }

    this.setData({ loading: true });
    wx.cloud
      .callFunction({
        name: 'studyCheckin',
        data: { type: mode === 'create' ? 'createTask' : 'updateTask', ...payload },
      })
      .then((res) => {
        const result = res.result || {};
        if (result.success) {
          wx.showToast({ title: mode === 'create' ? '创建成功' : '更新成功', icon: 'success' });
          setTimeout(() => {
            wx.navigateBack();
          }, 800);
        } else {
          wx.showToast({ title: result.msg || '操作失败', icon: 'none' });
        }
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '操作失败', icon: 'none' });
      })
      .finally(() => {
        this.setData({ loading: false });
      });
  },
});
