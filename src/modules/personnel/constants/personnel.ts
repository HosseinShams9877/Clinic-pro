export const requestTypes = ["مرخصی", "جابه‌جایی شیفت", "مساعده", "مساعدت و کمک", "اصلاح اطلاعات"] as const;
export const requestStatuses: Record<string, string> = {
  waiting: "در انتظار بررسی", confirmed: "تأییدشده", rejected: "ردشده",
};
export const shiftNames: Record<string, string> = { morning: "صبح", evening: "عصر", night: "شب", rest: "استراحت" };
export const lunchMenu = { chicken: "زرشک‌پلو با مرغ", stew: "چلو خورش قیمه", vegetable: "عدس‌پلو (بدون گوشت)" };
