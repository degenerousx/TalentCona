import { AssignCheckboxIcon } from "@/components/icons";
import styles from "./MentorAssign.module.css";

/** Visually hidden checkbox drawn with the design's checkbox icons. */
export function Check({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <>
      <input type="checkbox" className={styles.srOnly} checked={checked} onChange={onChange} aria-label={label} />
      <AssignCheckboxIcon checked={checked} />
    </>
  );
}
