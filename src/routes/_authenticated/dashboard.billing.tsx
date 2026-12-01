import { createFileRoute, redirect } from '@tanstack/react-router';
// Billing now lives inside the merged "Plans & billing" page; keep the old URL working.
export const Route = createFileRoute('/_authenticated/dashboard/billing')({
  beforeLoad: () => { throw redirect({ to: '/dashboard/plans', statusCode: 301 }); },
});
