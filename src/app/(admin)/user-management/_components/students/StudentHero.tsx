import { BanIcon, MailIcon, MapPinIcon, PhoneIcon, SendIcon, SquarePenIcon } from "@/components/icons";
import type { StudentDetail } from "../api";
import { formatDate, initials } from "../data/students";
import styles from "./StudentHero.module.css";

/** Shown on the actions the backend has no endpoint for yet. */
const NOT_AVAILABLE = "Not available yet: the backend has no endpoint for this.";

/**
 * Purple student header: avatar, name, badges, contact details and actions.
 * Assign Mentor, Notify and Suspend stay disabled until the backend adds
 * endpoints for them (the pop-ups are ready in ../shared/ActionModals).
 */
export default function StudentHero({ student, subtitle }: { student: StudentDetail; subtitle?: string }) {
  const suspended = student.status === "Suspended";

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
            <MailIcon size={16} color="#FFFFFF" strokeWidth={2} />
            <a href={`mailto:${student.email}`}>{student.email}</a>
          </li>
          {student.phone && (
            <li>
              <PhoneIcon size={16} color="#FFFFFF" strokeWidth={2} />
              <a href={`tel:${student.phone.replace(/[^+\d]/g, "")}`}>{student.phone}</a>
            </li>
          )}
          {student.location && (
            <li>
              <MapPinIcon size={16} color="#FFFFFF" strokeWidth={2} />
              <span>{student.location}</span>
            </li>
          )}
        </ul>
      </div>

      <div className={styles.actions}>
        <button type="button" className={`${styles.action} ${styles.actionAssign}`} disabled title={NOT_AVAILABLE}>
          <SquarePenIcon size={16} color="#364153" strokeWidth={2} />
          Assign Mentor
        </button>
        <button type="button" className={styles.action} disabled title={NOT_AVAILABLE}>
          <SendIcon size={16} color="#364153" strokeWidth={2} />
          Notify
        </button>
        <button type="button" className={`${styles.action} ${styles.actionDanger}`} disabled title={NOT_AVAILABLE}>
          <BanIcon size={16} color="#C10007" strokeWidth={2} />
          {suspended ? "Reactivate" : "Suspend"}
        </button>
      </div>
    </section>
  );
}
