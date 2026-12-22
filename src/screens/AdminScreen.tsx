import { ArrowLeft, CheckCircle2, Globe, XCircle } from 'lucide-react';
import { formatINR } from '../data/seed';
import type { AdminReportItem, PropertyListing } from '../types';

interface AdminScreenProps {
  listings: PropertyListing[];
  reports: AdminReportItem[];
  isAdmin: boolean;
  onSeedData: () => Promise<void>;
  onModerateListing: (id: string, status: 'Approved' | 'Rejected') => void;
  onUpdateReport: (id: string, status: AdminReportItem['status']) => void;
  onOpenWebsite?: () => void;
  onBack: () => void;
}

export function AdminScreen({
  listings,
  reports,
  isAdmin,
  onSeedData,
  onModerateListing,
  onUpdateReport,
  onOpenWebsite,
  onBack,
}: AdminScreenProps) {
  const pendingCount = listings.filter((l) => l.moderationStatus === 'Pending Review').length;
  const approvedCount = listings.filter((l) => l.moderationStatus === 'Approved').length;
  const openReports = reports.filter((r) => r.status === 'Open').length;

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      <header className="gpu-layer sticky top-0 lg:static z-20 bg-surface border-b border-outline-variant lg:border-b-0 lg:bg-transparent px-4 lg:px-6 py-3 lg:pt-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to profile"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div>
              <h1 className="font-headline text-xl lg:text-2xl font-bold text-on-surface">
                Admin Verification Console
              </h1>
              <p className="hidden lg:block text-sm text-on-surface-variant">
                Review student listings, verify owner documents, and resolve community reports.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {onOpenWebsite && (
              <button
                type="button"
                onClick={onOpenWebsite}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-outline-variant text-on-surface font-label text-xs font-semibold hover:bg-surface-container-low whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                View Website
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => void onSeedData()}
                className="px-3.5 py-2 rounded-xl bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-95 whitespace-nowrap"
              >
                Seed Starter Data
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 lg:px-6 pt-5 flex flex-col gap-6">
        {/* Metrics Strip */}
        <section className="grid grid-cols-3 gap-3 lg:gap-5">
          <div className="bg-surface border border-outline-variant rounded-2xl p-4 lg:p-5 flex flex-col gap-1">
            <span className="font-label text-xs font-semibold text-on-surface-variant">
              Pending Verification
            </span>
            <span className="font-mono text-2xl font-medium text-warning tabular-nums">
              {pendingCount}
            </span>
          </div>
          <div className="bg-surface border border-outline-variant rounded-2xl p-4 lg:p-5 flex flex-col gap-1">
            <span className="font-label text-xs font-semibold text-on-surface-variant">
              Approved Stays
            </span>
            <span className="font-mono text-2xl font-medium text-success tabular-nums">
              {approvedCount}
            </span>
          </div>
          <div className="bg-surface border border-outline-variant rounded-2xl p-4 lg:p-5 flex flex-col gap-1">
            <span className="font-label text-xs font-semibold text-on-surface-variant">
              Open Reports
            </span>
            <span className="font-mono text-2xl font-medium text-error tabular-nums">
              {openReports}
            </span>
          </div>
        </section>

        {/* Listing Moderation Table */}
        <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant">
            <h2 className="font-title text-base font-semibold text-on-surface">
              Property Verification Queue
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container-low text-xs font-label font-semibold text-on-surface-variant">
                <tr>
                  <th className="px-5 py-3">Listing</th>
                  <th className="px-5 py-3">Locality</th>
                  <th className="px-5 py-3">Rent</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {listings.map((item) => {
                  const status = item.moderationStatus ?? 'Approved';
                  return (
                    <tr key={item.id} className="hover:bg-surface-container-low/40">
                      <td className="px-5 py-3.5 font-medium text-on-surface whitespace-nowrap">
                        {item.shortTitle}
                      </td>
                      <td className="px-5 py-3.5 text-on-surface-variant whitespace-nowrap">
                        {item.locality}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-primary tabular-nums whitespace-nowrap">
                        {formatINR(item.rent)}/mo
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-label font-semibold ${
                            status === 'Approved'
                              ? 'text-on-success-container'
                              : status === 'Rejected'
                              ? 'text-on-error-container'
                              : 'text-on-warning-container'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onModerateListing(item.id, 'Approved')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-success-container text-on-success-container text-xs font-label font-semibold hover:opacity-90"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onModerateListing(item.id, 'Rejected')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-error-container text-on-error-container text-xs font-label font-semibold hover:opacity-90"
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Reports Queue */}
        <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant">
            <h2 className="font-title text-base font-semibold text-on-surface">
              Safety &amp; Moderation Reports
            </h2>
          </div>
          <div className="divide-y divide-outline-variant/60">
            {reports.map((report) => (
              <div
                key={report.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                    <span className="font-label font-semibold text-on-surface text-sm">
                      {report.subject}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{report.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{report.submittedAt}</span>
                  </div>
                  <p className="text-xs text-on-surface-variant">{report.reason}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {report.status === 'Open' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onUpdateReport(report.id, 'Resolved')}
                        className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container text-xs font-label font-semibold"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateReport(report.id, 'Dismissed')}
                        className="px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface text-xs font-label font-semibold"
                      >
                        Dismiss
                      </button>
                    </>
                  ) : (
                    <span className="text-xs font-label font-semibold text-on-success-container">
                      {report.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
