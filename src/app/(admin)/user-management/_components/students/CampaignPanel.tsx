"use client";

import { HeartIcon, Share2Icon } from "@/components/icons";
import { EmptyState, LoadingState, QueryState } from "@/components/ui/States";
import { formatMoney, humanize, useStudentCampaigns } from "../api";
import { formatDate } from "../data/students";
import styles from "./CampaignPanel.module.css";

/**
 * The student's latest fundraising campaign, from the Financial Ops campaign
 * list. The design's Programs / Laptop fields and the list of contributions
 * are left out: the campaign list doesn't return them.
 */
export default function CampaignPanel({ studentId }: { studentId: string }) {
  const campaigns = useStudentCampaigns(studentId);

  return (
    <QueryState
      query={campaigns}
      errorTitle="Couldn't load campaigns"
      loading={<LoadingState variant="block" />}
      isEmpty={(d) => d.length === 0}
      empty={<EmptyState title="No fundraising campaign" description="This student hasn't started a campaign." />}
    >
      {([campaign, ...older]) => (
        <div className={styles.panel}>
          <div className={styles.main}>
            <section className={`${styles.card} ${styles.funding}`} aria-labelledby={`funding-${campaign.id}`}>
              <h3 id={`funding-${campaign.id}`} className={styles.title}>
                Funding Progress
              </h3>
              <div className={styles.fundingBody}>
                <div
                  className={styles.track}
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={campaign.percent}
                  aria-label="Funding progress"
                >
                  <div className={styles.fill} style={{ width: `${campaign.percent}%` }} />
                </div>
                <div className={styles.fundingMeta}>
                  <span>{formatMoney(campaign.raised)} raised</span>
                  <span>{formatMoney(campaign.goal)} goal</span>
                </div>
              </div>
            </section>

            {campaign.link && (
              <section className={`${styles.card} ${styles.link}`}>
                <h3 className={styles.iconTitle}>
                  <Share2Icon size={20} color="#0B1026" strokeWidth={1.67} />
                  <span>Campaign Link</span>
                </h3>
                <input className={styles.input} type="text" value={campaign.link} readOnly aria-label="Campaign link" />
              </section>
            )}

            <section className={`${styles.card} ${styles.story}`}>
              <h3 className={styles.title}>Campaign Story</h3>
              <div className={styles.storyBody}>
                <p className={styles.storyText}>{campaign.story || "No story written."}</p>
                <div className={styles.field}>
                  <p className={styles.fieldLabel}>Status:</p>
                  <span className={styles.badge}>{humanize(campaign.status)}</span>
                </div>
                <div className={styles.field}>
                  <p className={styles.fieldLabel}>Started:</p>
                  <span className={styles.badge}>{formatDate(campaign.createdAt)}</span>
                </div>
                {older.length > 0 && (
                  <p className={styles.fieldLabel}>
                    {older.length} earlier {older.length === 1 ? "campaign" : "campaigns"} not shown.
                  </p>
                )}
              </div>
            </section>
          </div>

          <aside className={`${styles.card} ${styles.contributions}`}>
            <div className={styles.contribHeader}>
              <h3 className={styles.iconTitle}>
                <HeartIcon size={20} className="text-red-500" strokeWidth={1.67} />
                <span>Contributions</span>
              </h3>
              <p className={styles.supporters}>
                {campaign.supporters} paid {campaign.supporters === 1 ? "contribution" : "contributions"}
              </p>
            </div>
            <ul className={styles.list}>
              <li className={styles.empty}>The list of contributors isn&apos;t available from the API yet.</li>
            </ul>
          </aside>
        </div>
      )}
    </QueryState>
  );
}
