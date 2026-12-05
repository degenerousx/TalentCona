"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { MailIcon, MapPinIcon, PhoneIcon, SquarePenIcon } from "@/components/icons";
import { notifyStudent, reinstateStudent, suspendStudent, type StudentDetail } from "../api";
import { formatDate, initials } from "../data/students";
import AccountActions from "../shared/AccountActions";
import { AssignMentorModal } from "../shared/ActionModals";
import styles from "./StudentHero.module.css";

const STUDENT_CALLS = { notify: notifyStudent, suspend: suspendStudent, reinstate: reinstateStudent };

/**
 * Purple student header: avatar, name, badges, contact details and the
 * Assign Mentor, Notify and Suspend / Reactivate actions. On an enrollment's
 * page, Assign Mentor opens on that enrollment.
 */
export default function StudentHero({ student, subtitle, enrollmentId }: { student: StudentDetail; subtitle?: string; enrollmentId?: string }) {
  const suspended = student.status === "Suspended";
  const [assigning, setAssigning] = useState(false);
  const closeAssign = useCallback(() => setAssigning(false), []);
  // Only current programs get a mentor; completed and closed ones are history.
  const enrollments = student.current.map((e) => ({ value: e.enrollmentId, label: e.title }));
  const initialEnrollment = enrollmentId && enrollments.some((e) => e.value === enrollmentId) ? enrollmentId : (enrollments[0]?.value ?? "");

  return (
    <section className={styles.hero} aria-label="Student">
      <div className={styles.avatar} aria-hidden="true">
        {initials(student.name)}
      </div>

      <div className={styles.identity}>
        <h1 className={styles.name}>{student.name}</h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        <div className={styles.badges}>
          <span className={suspended ? `${styles.badgeStatus} ${styles.badgeSuspended}` : styles.badgeStatus}>{student.status}</span>
          <span className={styles.badgeOutline}>Joined: {formatDate(student.joinedAt)}</span>
        </div>
        {suspended && student.suspensionReason && <p className={styles.subtitle}>Reason: {student.suspensionReason}</p>}
        <ul className={styles.contacts}>
          <li>
            <MailIcon size={16} className="text-white" strokeWidth={2} />
            <a href={`mailto:${student.email}`}>{student.email}</a>
          </li>
          {student.phone && (
            <li>
              <PhoneIcon size={16} className="text-white" strokeWidth={2} />
              <a href={`tel:${student.phone.replace(/[^+\d]/g, "")}`}>{student.phone}</a>
            </li>
          )}
          {student.location && (
            <li>
              <MapPinIcon size={16} className="text-white" strokeWidth={2} />
              <span>{student.location}</span>
            </li>
          )}
        </ul>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.action} ${styles.actionAssign}`}
          disabled={enrollments.length === 0}
          title={enrollments.length ? undefined : "The student has no current program to assign a mentor in."}
          onClick={() => setAssigning(true)}
          aria-haspopup="dialog"
        >
          <SquarePenIcon size={16} className="text-gray-700" strokeWidth={2} />
          Assign Mentor
        </button>
        <AccountActions id={student.id} name={student.name} suspended={suspended} calls={STUDENT_CALLS} />
      </div>

      {assigning && (
        <AssignMentorModal
          studentId={student.id}
          enrollments={enrollments}
          initialEnrollment={initialEnrollment}
          onClose={closeAssign}
          onSaved={(message) => {
            setAssigning(false);
            toast.success(message);
          }}
        />
      )}
    </section>
  );
}
