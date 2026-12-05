"use client";

import { ActivityIcon, PeopleCommunityIcon, VideoIcon } from "@/components/icons";
import { LoadingState, QueryState } from "@/components/ui/States";
import { useEngagement } from "../api";
import { formatDate, formatTime } from "../data/students";
import styles from "./EngagementPanel.module.css";

export default function EngagementPanel({ studentName, studentId, enrollmentId }: { studentName: string; studentId: string; enrollmentId: string }) {
  const engagement = useEngagement(studentId, enrollmentId);

  return (
    <QueryState query={engagement} errorTitle="Couldn't load engagement" loading={<LoadingState variant="block" />}>
      {({ sessions, communities, lastActiveAt }) => (
        <div className={styles.panel}>
          <div className={styles.stats}>
            <div className={`${styles.stat} ${styles.statBlue}`}>
              <VideoIcon size={32} className="text-blue-600" />
              <p className={styles.value}>{sessions}</p>
              <p className={styles.label}>Sessions Completed</p>
            </div>
            <div className={`${styles.stat} ${styles.statPurple}`}>
              <PeopleCommunityIcon size={32} color="#9810FA" />
              <p className={styles.value}>{communities}</p>
              <p className={styles.label}>Communities</p>
            </div>
          </div>

          <section className={styles.overview} aria-labelledby="engagement-title">
            <h3 id="engagement-title" className={styles.title}>
              Engagement Overview
            </h3>
            <p className={styles.summary}>
              {studentName} has completed {sessions} mentorship {sessions === 1 ? "session" : "sessions"} in this program and is in{" "}
              {communities} {communities === 1 ? "community" : "communities"}.
            </p>
            <p className={styles.lastActive}>
              <ActivityIcon size={16} className="text-gray-600" strokeWidth={1.67} />
              Last active: {lastActiveAt ? `${formatDate(lastActiveAt)}, ${formatTime(lastActiveAt)}` : "no activity yet"}
            </p>
          </section>
        </div>
      )}
    </QueryState>
  );
}
