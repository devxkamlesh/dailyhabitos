import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Passing Days - DailyHabit OS',
  description: 'Time awareness surface. Each dot is a day.',
};

export default function PassingDaysLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
