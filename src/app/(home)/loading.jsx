import styles from "@/modules/shared/home/components/styles/Hero.module.css";

export default function Loading() {
  return (
    <div className="min-h-screen">
      <div
        className={`${styles.heroBg} bg-[#EDF7FF]`}
        role="status"
        aria-label="Loading"
      />
    </div>
  );
}
