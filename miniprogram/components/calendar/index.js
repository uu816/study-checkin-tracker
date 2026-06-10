function fmt(n) {
  return n < 10 ? '0' + n : String(n);
}

Component({
  properties: {
    checkinDates: {
      type: Array,
      value: [],
    },
  },
  data: {
    year: 0,
    month: 0,
    days: [],
  },
  lifetimes: {
    attached() {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      this.setData({ year, month });
      this.generateDays(year, month);
    },
  },
  observers: {
    'checkinDates, year, month': function () {
      const { year, month } = this.data;
      if (year && month) {
        this.generateDays(year, month);
      }
    },
  },
  methods: {
    generateDays(year, month) {
      const { checkinDates } = this.data;
      const set = new Set(checkinDates || []);

      const now = new Date();
      const todayStr = `${now.getFullYear()}-${fmt(now.getMonth() + 1)}-${fmt(now.getDate())}`;

      const firstDay = new Date(year, month - 1, 1);
      const lastDay = new Date(year, month, 0);
      const prevLastDay = new Date(year, month - 1, 0);

      const daysInMonth = lastDay.getDate();
      const startWeekday = firstDay.getDay();

      const days = [];

      const prevMonthDays = prevLastDay.getDate();
      for (let i = startWeekday - 1; i >= 0; i--) {
        const d = prevMonthDays - i;
        const m = month === 1 ? 12 : month - 1;
        const y = month === 1 ? year - 1 : year;
        const dateStr = `${y}-${fmt(m)}-${fmt(d)}`;
        days.push({
          day: d,
          dateStr,
          isCurrentMonth: false,
          isToday: false,
          checked: set.has(dateStr),
        });
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${year}-${fmt(month)}-${fmt(d)}`;
        days.push({
          day: d,
          dateStr,
          isCurrentMonth: true,
          isToday: dateStr === todayStr,
          checked: set.has(dateStr),
        });
      }

      const remaining = (7 - (days.length % 7)) % 7;
      for (let i = 1; i <= remaining; i++) {
        const m = month === 12 ? 1 : month + 1;
        const y = month === 12 ? year + 1 : year;
        const dateStr = `${y}-${fmt(m)}-${fmt(i)}`;
        days.push({
          day: i,
          dateStr,
          isCurrentMonth: false,
          isToday: false,
          checked: set.has(dateStr),
        });
      }

      this.setData({ days });
    },
    prevMonth() {
      let { year, month } = this.data;
      month -= 1;
      if (month < 1) {
        month = 12;
        year -= 1;
      }
      this.setData({ year, month });
      this.generateDays(year, month);
    },
    nextMonth() {
      let { year, month } = this.data;
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
      this.setData({ year, month });
      this.generateDays(year, month);
    },
    onTapDate(e) {
      const { date } = e.currentTarget.dataset;
      this.triggerEvent('tapDate', { date });
    },
  },
});
