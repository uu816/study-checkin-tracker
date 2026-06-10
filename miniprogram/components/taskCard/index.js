Component({
  properties: {
    task: {
      type: Object,
      value: {},
    },
    progress: {
      type: Number,
      value: 0,
    },
  },
  data: {},
  methods: {
    onTap() {
      const taskId = this.data.task && this.data.task._id;
      if (taskId) {
        this.triggerEvent('tap', { taskId });
      }
    },
    onDelete() {
      const taskId = this.data.task && this.data.task._id;
      if (taskId) {
        this.triggerEvent('delete', { taskId });
      }
    },
  },
});
