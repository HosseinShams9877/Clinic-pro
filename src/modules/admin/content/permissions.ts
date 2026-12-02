export const permissions = {
  publishLab: "ثبت جواب آزمایش", adminUsers: "مدیریت کاربران", adminRoles: "تنظیم نقش‌ها",
  adminMessages: "ارسال پیام", adminShifts: "شیفت‌بندی پرسنل", adminLoans: "مدیریت وام‌ها",
  adminClub: "مشاهده باشگاه مشتریان", adminCampaign: "ساخت کمپین", adminCampaignPublish: "تأیید ارسال کمپین",
  cmsImage: "مدیریت عکس‌ها", cmsVideo: "مدیریت فیلم‌ها", cmsText: "مدیریت متن‌ها", cmsPublish: "انتشار محتوا",
  book: "ثبت نوبت", archiveVoice: "بایگانی ویس", voice: "ارسال ویس", deleteVoice: "حذف ویس",
  decide: "تأیید یا رد نوبت", scheduleReferral: "تعیین زمان مراجعه", share: "بررسی سهم جراحی",
  payments: "ثبت پرداخت", loanDecide: "بررسی وام", referral: "درخواست نوبت", viewLabs: "مشاهده آزمایش",
  survey: "نظرسنجی", reward: "امتیازهای من", staffRequest: "ثبت درخواست", lunch: "انتخاب غذا",
} as const;

export type Permission = keyof typeof permissions;
