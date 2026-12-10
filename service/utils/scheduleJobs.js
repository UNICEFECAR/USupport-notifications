import schedule from "node-schedule";

import {
  remindConsultationStartJob,
  remindAddMoreAvailabilitySlotsJob,
  generateReportJob,
  remindConsultationHasStartedJob,
  remindMoodTrackerJob,
  remindConsultation24Or48HoursBeforeJob,
  remindBaselineAssessmentFollowUpJob,
  sendDailyEmailTestJob,
  generateWeeklyMoodTrackReportsJob,
  remindCouponUsageJob,
} from "#utils/jobs";
import { getAllActiveCountries } from "#queries/countries";
import { PROGRAM_COUNTRIES } from "#utils/programCountries";

const rule = new schedule.RecurrenceRule();

rule.tz = "UTC";

const countryJobs = [
  {
    country: "KZ",
    hour: "13", // 18:00 UTC
    minutes: "00",
  },
  {
    country: "RO",
    hour: "15", // 18:00 UTC
    minutes: "00",
  },
  {
    country: "PL",
    hour: "17", // 18:00 UTC
    minutes: "00",
  },
  {
    country: "AM",
    hour: "14", // 18:00 UTC
    minutes: "00",
  },
];

export const scheduleJobs = () => {
  // Run every five minutes
  schedule.scheduleJob("*/5 * * * *", async () => {
    await remindConsultationStartJob();
  });

  schedule.scheduleJob("0 */1 * * *", async () => {
    // 24 hours before the consultations
    await remindConsultation24Or48HoursBeforeJob(true);
  });

  schedule.scheduleJob("0 */1 * * *", async () => {
    // 48 hours before the consultations
    await remindConsultation24Or48HoursBeforeJob(false);
  });

  // Run on the hour and the half hour, matching the slot grid. The job snaps
  // "now" to :00/:30 and matches consultations by exact start time, so the two
  // have to change together or :30 consultations get no notification at all.
  schedule.scheduleJob("0,30 * * * *", async () => {
    await remindConsultationHasStartedJob();
  });

  // Run once a day at 23:59 PM
  schedule.scheduleJob("59 23 * * *", async () => {
    await remindAddMoreAvailabilitySlotsJob();
  });

  // Run every Sunday at 23:59 PM
  schedule.scheduleJob("59 23 * * 0", async () => {
    await generateReportJob("week");
  });

  // Run every last day of the month at 23:59 PM
  schedule.scheduleJob("59 23 L * *", async () => {
    await generateReportJob("month");
  });

  // Schedule baseline assessment follow-up job to run daily at 13:00 AM
  schedule.scheduleJob("34 15 * * *", async () => {
    await remindBaselineAssessmentFollowUpJob("RO");
  });

  // Run every Monday at 05:00 AM UTC
  schedule.scheduleJob("0 5 * * 1", async () => {
    await generateWeeklyMoodTrackReportsJob("RO");
  });

  // Run every day at 07:00 AM UTC to send a test reminder email
  schedule.scheduleJob("0 7 * * *", async () => {
    await sendDailyEmailTestJob();
  });

  // run once a month at the 5th

  // schedule.scheduleJob("0 12 10 * *", async () => {
  //   console.log("Running coupon reminder job");
  //   await remindCouponUsageJob();
  // });

  getAllActiveCountries().then((res) => {
    const countries = res.rows;

    for (const country of countries) {
      const alpha2 = country.alpha2;
      if (PROGRAM_COUNTRIES.includes(alpha2)) continue;
      const countryTime = countryJobs.find((c) => c.country === alpha2) || {
        hour: "18",
        minutes: "00",
      };

      schedule.scheduleJob(
        `${countryTime.minutes} ${countryTime.hour} * * *`,
        async () => {
          await remindMoodTrackerJob(alpha2);
        }
      );
    }
  });
};
