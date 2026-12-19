import styles from "./Breadcrumbs.module.css";

export interface Breadcrumb {
  id: string;
  title: string;
  /** Sets it apart from the others, such as a task's context from its projects. */
  emphasized?: boolean;
}

export interface BreadcrumbsProps {
  /** Outermost first. */
  breadcrumbs: Breadcrumb[];
}

export function Breadcrumbs({ breadcrumbs }: BreadcrumbsProps) {
  return (
    <div className={styles.breadcrumbs}>
      {breadcrumbs.map(({ id, title, emphasized }, index) => (
        <span key={id} className={styles.crumb}>
          {index > 0 && <span className={styles.separator}>›</span>}
          <span className={emphasized ? styles.emphasized : undefined}>{title}</span>
        </span>
      ))}
    </div>
  );
}
