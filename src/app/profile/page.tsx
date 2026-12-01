'use client';

import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { AdminProfileSection } from '@/components/settings/admin-profile-section';

export default function ProfilePage() {
  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Admin"
          titlePart2="Profile"
          badgeText="Account & Security"
          subtitle="Manage your administrator personal information, password, and active console sessions."
        />
        <AdminProfileSection />
      </div>
    </AdminLayout>
  );
}
