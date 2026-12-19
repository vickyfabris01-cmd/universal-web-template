import {
  ActivityList,
  Button,
  Card,
  CardBody,
  CardHeader,
  DataTable,
  PageHeader,
  SeoMeta,
  StatCard,
  Badge,
} from '../../ui/index.js';

const stats = [
  {
    label: 'Active users',
    value: '1,284',
    change: '+8.2%',
    trend: 'up',
    hint: 'vs last month',
    icon: 'users',
  },
  {
    label: 'Open invoices',
    value: '37',
    change: '-4',
    trend: 'down',
    hint: 'since Monday',
    icon: 'file',
  },
  {
    label: 'Revenue',
    value: 'KES 412k',
    change: '+12%',
    trend: 'up',
    hint: 'this month',
    icon: 'dashboard',
  },
  { label: 'Support requests', value: '9', hint: 'waiting for a reply', icon: 'inbox' },
];

const invoices = [
  { id: 'INV-1042', client: 'Mwangi Properties', amount: 'KES 48,000', status: 'Paid' },
  { id: 'INV-1041', client: 'Riverside School', amount: 'KES 120,500', status: 'Due soon' },
  { id: 'INV-1040', client: 'Kiplagat Stores', amount: 'KES 9,750', status: 'Overdue' },
];

const activity = [
  {
    id: 1,
    title: 'Invoice INV-1042 paid',
    description: 'M-Pesa, Mwangi Properties',
    time: '2 min ago',
    icon: 'check-circle',
  },
  {
    id: 2,
    title: 'New resident added',
    description: 'Unit 4B, Riverside Court',
    time: '1 h ago',
    icon: 'users',
  },
  { id: 3, title: 'Monthly report ready', time: 'Yesterday', icon: 'file' },
];

export function DashboardPage() {
  return (
    <>
      <SeoMeta title="Dashboard" noindex />
      <PageHeader
        title="Overview"
        description="Sample data shown by the core's dashboard layout."
        actions={<Button leftIcon={undefined}>New invoice</Button>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>
      <div className="mt-8 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div>
          <h2 className="mb-3 text-base font-semibold text-fg">Recent invoices</h2>
          <DataTable
            caption="Recent invoices"
            rowKey="id"
            rows={invoices}
            columns={[
              { key: 'id', header: 'Invoice', sortable: true },
              { key: 'client', header: 'Client', sortable: true },
              { key: 'amount', header: 'Amount', align: 'right' },
              {
                key: 'status',
                header: 'Status',
                render: (r) => (
                  <Badge
                    tone={{ Paid: 'success', 'Due soon': 'warning', Overdue: 'danger' }[r.status]}
                  >
                    {r.status}
                  </Badge>
                ),
              },
            ]}
          />
        </div>
        <Card>
          <CardHeader title="Activity" />
          <CardBody>
            <ActivityList items={activity} />
          </CardBody>
        </Card>
      </div>
    </>
  );
}
