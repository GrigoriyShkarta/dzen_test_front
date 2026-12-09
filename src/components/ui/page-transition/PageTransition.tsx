'use client';

import styles from './PageTransition.module.scss';

export function PageTransition({ children }: { children: React.ReactNode }) {
  return <div className={styles['page-transition']}>{children}</div>;
}
