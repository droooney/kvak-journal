import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import minMax from 'dayjs/plugin/minMax';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';

import 'dayjs/locale/en';
import 'dayjs/locale/ru';

dayjs.extend(duration);
dayjs.extend(minMax);
dayjs.extend(timezone);
dayjs.extend(utc);

export default dayjs;
