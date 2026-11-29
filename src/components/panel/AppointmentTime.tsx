import { faText } from "@/core/i18n/numbers";

export function AppointmentTime() {
  const two = (number: number) => String(number).padStart(2, "0");
  return <fieldset className="reception-time-field">
    <legend>ساعت حضور (اختیاری)</legend>
    <div>
      <label>ساعت<select name="arrivalHour"><option value="">—</option>
        {Array.from({ length: 24 }, (_, index) => two(index)).map((hour) =>
          <option key={hour} value={hour}>{faText(hour)}</option>)}
      </select></label>
      <label>دقیقه<select name="arrivalMinute">
        {Array.from({ length: 12 }, (_, index) => two(index * 5)).map((minute) =>
          <option key={minute} value={minute}>{faText(minute)}</option>)}
      </select></label>
    </div>
  </fieldset>;
}
