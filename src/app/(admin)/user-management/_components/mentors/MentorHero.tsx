"use client";

import Link from "next/link";
import { MailIcon, MapPinIcon, SquarePenIcon } from "@/components/icons";
import { notifyMentor, reinstateMentor, suspendMentor, type MentorDetail } from "../api";
import { formatDate, initials } from "../data/students";
import AccountActions from "../shared/AccountActions";
import hero from "../students/StudentHero.module.css";
import styles from "./MentorProfile.module.css";

const MENTOR_CALLS = { notify: notifyMentor, suspend: suspendMentor, reinstate: reinstateMentor };

/** Purple mentor header with Edit Programs, Notify and Suspend / Reactivate, shared by the mentor pages. */
export default function MentorHero({ mentor, subtitle }: { mentor: MentorDetail; subtitle?: string }) {
  const suspended = mentor.status === "Suspended";

  return (
    <section className={`${hero.hero} ${styles.hero}`} aria-label="Mentor">
      <div className={hero.avatar} aria-hidden="true">
        {initials(mentor.name)}
      </div>

      <div className={hero.identity}>
        <h1 className={hero.name}>{mentor.name}</h1>
        {subtitle && <p className={hero.subtitle}>{subtitle}</p>}
        <div className={hero.badges}>
          <span className={suspended ? `${hero.badgeStatus} ${hero.badgeSuspended}` : hero.badgeStatus}>{mentor.status}</span>
          {mentor.reviewedAt && mentor.applicationStatus === "Approved" && (
            <span className={hero.badgeOutline}>Approved: {formatDate(mentor.reviewedAt)}</span>
          )}
        </div>
        {suspended && mentor.suspensionReason && <p className={hero.subtitle}>Reason: {mentor.suspensionReason}</p>}
        <ul className={hero.contacts}>
          <li>
            <MailIcon size={16} className="text-white" strokeWidth={2} />
            <a href={`mailto:${mentor.email}`}>{mentor.email}</a>
          </li>
          {mentor.country && (
            <li>
              <MapPinIcon size={16} className="text-white" strokeWidth={2} />
              <span>{mentor.country}</span>
            </li>
          )}
        </ul>
      </div>

      <div className={hero.actions}>
        {mentor.applicationStatus === "Approved" && (
          <Link href={`/user-management/mentors/assign/${mentor.id}`} className={`${hero.action} ${hero.actionAssign}`}>
            <SquarePenIcon size={16} className="text-gray-700" strokeWidth={2} />
            Edit Programs
          </Link>
        )}
        <AccountActions id={mentor.id} name={mentor.name} suspended={suspended} calls={MENTOR_CALLS} />
      </div>
    </section>
  );
}
