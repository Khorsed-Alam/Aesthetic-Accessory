import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { adminOrderDetailPath, adminPaymentDetailPath } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  paymentStatusBadgeVariant,
  type PaymentMethodCode,
  type PaymentStatus,
} from '@/services/checkout.service';
import {
  fetchAdminPaymentKpis,
  fetchAdminPayments,
  invokeReconcilePayments,
  mapPaymentError,
  type AdminPaymentQueryParams,
} from '@/services/payments/payment.service';

const PAGE_SIZE = 12;

/**
 * Admin Payment Management Dashboard & Transaction Log (`/admin/payments`).
 * Protected by `<AdminRoute />` + PostgreSQL RLS (`is_admin_or_staff()`).
 */
export function AdminPaymentsPage() {
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [gateway, setGateway] = useState<PaymentMethodCode | 'all'>('all');
  const [status, setStatus] = useState<PaymentStatus | 'all'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [reconciling, setReconciling] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const kpisQuery = useQuery({
    queryKey: ['admin', 'payments', 'kpis'],
    queryFn: fetchAdminPaymentKpis,
  });

  const queryParams: AdminPaymentQueryParams = {
    search: debouncedSearch || undefined,
    gateway,
    status,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    page,
    pageSize: PAGE_SIZE,
  };

  const listQuery = useQuery({
    queryKey: ['admin', 'payments', 'list', queryParams],
    queryFn: () => fetchAdminPayments(queryParams),
    placeholderData: (prev) => prev,
  });

  const hasFilters =
    Boolean(debouncedSearch) ||
    gateway !== 'all' ||
    status !== 'all' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setGateway('all');
    setStatus('all');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const handleBatchReconcile = async () => {
    setReconciling(true);
    setFeedback(null);
    try {
      const res = await invokeReconcilePayments();
      if (!res.ok) {
        setFeedback({
          kind: 'err',
          text:
            typeof res.data.message === 'string'
              ? res.data.message
              : mapPaymentError(new Error(String(res.data.error ?? ''))),
        });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
      const checked = Number(res.data.checked ?? 0);
      setFeedback({
        kind: 'ok',
        text:
          checked === 0
            ? 'No pending online payment attempts needed reconciliation.'
            : `Reconciliation checked ${checked} pending payment attempt(s).`,
      });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapPaymentError(err) });
    } finally {
      setReconciling(false);
    }
  };

  const kpis = kpisQuery.data;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">Payment Management</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Monitor gateway attempts, verify pending transactions, inspect redacted logs, and track
            refunds.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={reconciling}
          onClick={() => void handleBatchReconcile()}
        >
          {reconciling ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Reconciling…</span>
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
              <span>Reconcile Pending</span>
            </>
          )}
        </Button>
      </div>

      {feedback && (
        <div
          role={feedback.kind === 'err' ? 'alert' : 'status'}
          className={
            feedback.kind === 'ok'
              ? 'flex items-center gap-gutter-sm rounded-xl border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success'
              : 'flex items-center gap-gutter-sm rounded-xl border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container'
          }
        >
          <span>{feedback.text}</span>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-gutter-md md:grid-cols-3 xl:grid-cols-5">
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
            <CreditCard className="h-3.5 w-3.5 text-primary" />
            <span>Transactions</span>
          </div>
          <p className="mt-1 font-mono text-headline-sm text-on-surface tabular-nums">
            {kpis?.totalTransactions ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
            <CheckCircle2 className="h-3.5 w-3.5 text-success" />
            <span>Paid Volume</span>
          </div>
          <p className="mt-1 truncate font-mono text-title-lg font-semibold text-success tabular-nums">
            {kpis ? formatPrice(kpis.paidVolume) : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
            <Clock className="h-3.5 w-3.5 text-warning" />
            <span>Pending</span>
          </div>
          <p className="mt-1 font-mono text-headline-sm text-on-surface tabular-nums">
            {kpis?.pendingCount ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
            <XCircle className="h-3.5 w-3.5 text-error" />
            <span>Failed / Cancelled</span>
          </div>
          <p className="mt-1 font-mono text-headline-sm text-on-surface tabular-nums">
            {kpis?.failedCount ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
            <RotateCcw className="h-3.5 w-3.5 text-secondary" />
            <span>Refunded</span>
          </div>
          <p className="mt-1 truncate font-mono text-title-lg font-semibold text-secondary tabular-nums">
            {kpis ? formatPrice(kpis.refundedTotal) : '—'}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-md md:grid-cols-2 xl:grid-cols-6">
        <div className="relative xl:col-span-2">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
            strokeWidth={1.75}
          />
          <Input
            aria-label="Search transaction ID"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search Tran ID or Gateway TrxID…"
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter by gateway"
          value={gateway}
          onChange={(e) => {
            setGateway(e.target.value as PaymentMethodCode | 'all');
            setPage(1);
          }}
          className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface"
        >
          <option value="all">All Gateways</option>
          <option value="sslcommerz">SSLCOMMERZ</option>
          <option value="bkash">bKash</option>
          <option value="nagad">Nagad</option>
          <option value="aamarpay">aamarPay</option>
          <option value="cod">Cash on Delivery</option>
        </select>
        <select
          aria-label="Filter by payment status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as PaymentStatus | 'all');
            setPage(1);
          }}
          className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface"
        >
          <option value="all">All Statuses</option>
          {(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map((ps) => (
            <option key={ps} value={ps}>
              {PAYMENT_STATUS_LABELS[ps]}
            </option>
          ))}
        </select>
        <Input
          type="date"
          aria-label="Date from"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
        />
        <div className="flex gap-gutter-xs">
          <Input
            type="date"
            aria-label="Date to"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="flex-1"
          />
          {hasFilters && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Clear filters"
              onClick={clearFilters}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Results */}
      {listQuery.isLoading ? (
        <LoadingState label="Loading payment transactions…" />
      ) : listQuery.isError ? (
        <ErrorState
          title="Could Not Load Payments"
          description="Verify your staff permissions and try again."
          onRetry={() => void listQuery.refetch()}
        />
      ) : (listQuery.data?.items.length ?? 0) === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
          title={hasFilters ? 'No Transactions Match Filters' : 'No Payment Transactions Yet'}
          description={
            hasFilters
              ? 'Try clearing your filters or broadening the date range.'
              : 'Online payment attempts initiated at checkout will appear here automatically.'
          }
          action={
            hasFilters ? (
              <Button type="button" variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-bright">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface">
                    Transaction
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface">
                    Order
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface">
                    Gateway
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface">
                    Amount
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface">
                    Status
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {(listQuery.data?.items ?? []).map((p) => (
                  <tr key={p.id} className="hover:bg-surface-container-low/40">
                    <td className="px-gutter-md py-gutter-sm">
                      <Link
                        to={adminPaymentDetailPath(p.id)}
                        className="font-mono text-label-md text-primary hover:underline"
                      >
                        {p.transactionId}
                      </Link>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        Attempt #{p.attemptNumber} ·{' '}
                        {new Date(p.createdAt).toLocaleString('en-BD', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <Link
                        to={adminOrderDetailPath(p.orderId)}
                        className="font-mono text-label-md text-on-surface hover:text-primary hover:underline"
                      >
                        #{p.orderNumber}
                      </Link>
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <p className="font-label text-label-sm text-on-surface">
                        {PAYMENT_METHOD_LABELS[p.gateway]}
                      </p>
                      <Badge variant="outline" className="mt-0.5 uppercase">
                        {p.environment}
                      </Badge>
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-md font-medium text-primary tabular-nums">
                      {formatPrice(p.amount)}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <Badge variant={paymentStatusBadgeVariant(p.paymentStatus)}>
                        {PAYMENT_STATUS_LABELS[p.paymentStatus]}
                      </Badge>
                    </td>
                    <td className="px-gutter-md py-gutter-sm text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link to={adminPaymentDetailPath(p.id)}>
                          <span>Inspect</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(listQuery.data?.totalPages ?? 1) > 1 && (
            <Pagination
              currentPage={page}
              totalPages={listQuery.data?.totalPages ?? 1}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </div>
  );
}
